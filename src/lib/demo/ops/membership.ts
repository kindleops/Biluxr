import "server-only";
import {
  canTransitionApplication,
  canTransitionCard,
  canTransitionMembership,
} from "@/lib/domain/membership";
import type {
  ApplicationTransitionInput,
  HouseholdPersonInput,
  MembershipPatchInput,
  StaffInvitationInput,
  TierPatchInput,
} from "@/lib/domain/schemas";
import type {
  CardFinish,
  CardStatus,
  Invitation,
  MemberCard,
  Membership,
  MembershipEventKind,
  MembershipStatus,
  UUID,
} from "@/lib/domain/types";
import { STAFF_ROLES } from "@/lib/domain/types";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import type {
  ApplicationDetail,
  CardAdvance,
  FoundingView,
  MembershipOpsRepository,
  MembershipRecord,
  PricingModelRow,
} from "@/lib/data/ops/membership";
import { demoStore, summary, tierWithPrivileges } from "../repository";

const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

export function demoInvitationCode(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

/** Mirrors the membership, application and card triggers of the database. */
export class DemoMembershipOps implements MembershipOpsRepository {
  private s = demoStore();
  private isAdmin: boolean;

  constructor(private viewerId: UUID) {
    const me = this.s.profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
    this.isAdmin = me.role === "admin";
  }

  private person(id: UUID | null) {
    const p = id ? this.s.profiles.find((x) => x.id === id) : null;
    return p ? summary(p) : null;
  }

  private membershipOf(memberId: UUID): Membership {
    const m = this.s.memberships.find((x) => x.memberId === memberId);
    if (!m) throw new NotFoundError("Membership not found");
    return m;
  }

  private log(
    m: Membership,
    kind: MembershipEventKind,
    detail: Record<string, unknown> = {},
    note: string | null = null,
  ) {
    this.s.membershipEvents.push({
      id: newId(),
      membershipId: m.id,
      kind,
      detail,
      note,
      actorId: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async pricingModel(): Promise<PricingModelRow[]> {
    return this.s.tiers
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((t) => ({
        tier: tierWithPrivileges(this.s, t.id)!,
        memberships: this.s.memberships.filter((m) => m.tierId === t.id).length,
        active: this.s.memberships.filter((m) => m.tierId === t.id && m.status === "active").length,
      }));
  }

  async updateTier(input: TierPatchInput) {
    if (!this.isAdmin) throw new ForbiddenError("Only administrators change the pricing model.");
    const t = this.s.tiers.find((x) => x.id === input.tierId);
    if (!t) throw new NotFoundError("Tier not found");
    t.annualFee =
      input.annualFeeMinor === null ? null : { amountMinor: input.annualFeeMinor, currency: "USD" };
    t.initiationFee =
      input.initiationFeeMinor === null
        ? null
        : { amountMinor: input.initiationFeeMinor, currency: "USD" };
    if (input.positioning !== null) t.positioning = input.positioning;
    t.maxHouseholdMembers = input.maxHouseholdMembers;
    t.maxDelegates = input.maxDelegates;
    t.invitationAllowance = input.invitationAllowance;
  }

  async membershipRecord(memberId: UUID): Promise<MembershipRecord> {
    const profile = this.s.profiles.find((p) => p.id === memberId);
    if (!profile) throw new NotFoundError("Member not found");
    const membership = this.membershipOf(memberId);
    const tier = this.s.tiers.find((t) => t.id === membership.tierId)!;
    const cards = this.s.cards
      .filter((c) => c.memberId === memberId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      profile,
      membership,
      tier,
      tiers: [...this.s.tiers].sort((a, b) => a.sortOrder - b.sortOrder),
      owner: this.person(membership.relationshipOwnerId),
      events: this.s.membershipEvents
        .filter((e) => e.membershipId === membership.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      people: this.s.membershipPeople.filter((p) => p.membershipId === membership.id),
      cards,
      cardEvents: this.s.cardEvents
        .filter((e) => cards.some((c) => c.id === e.cardId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      foundingCapacity: this.s.founding.capacity,
      foundingTaken: this.s.memberships.filter((m) => m.foundingNumber !== null).length,
    };
  }

  async updateMembership(memberId: UUID, input: MembershipPatchInput) {
    const m = this.membershipOf(memberId);
    const tier = this.s.tiers.find((t) => t.id === input.tierId);
    if (!tier) throw new DomainError("Choose a tier.");
    if (input.tierId !== m.tierId) {
      this.log(m, "tier_changed", { from: m.tierId, to: input.tierId });
      m.tierId = input.tierId;
    }
    if (input.kind !== m.kind) {
      this.log(m, "kind_changed", { from: m.kind, to: input.kind });
      m.kind = input.kind;
    }
    const annual = input.annualFeeMinor;
    const initiation = input.initiationFeeMinor;
    if (
      (m.annualFee?.amountMinor ?? null) !== annual ||
      (m.initiationFee?.amountMinor ?? null) !== initiation
    ) {
      this.log(
        m,
        "pricing_changed",
        {
          annual_from: m.annualFee?.amountMinor ?? null,
          annual_to: annual,
          initiation_to: initiation,
        },
        input.pricingNote,
      );
      m.annualFee = annual === null ? null : { amountMinor: annual, currency: "USD" };
      m.initiationFee = initiation === null ? null : { amountMinor: initiation, currency: "USD" };
    }
    m.pricingNote = input.pricingNote;
    m.invitationAllowance = input.invitationAllowance;
    m.autoRenew = input.autoRenew;
  }

  async transitionMembership(memberId: UUID, to: MembershipStatus, reason: string | null) {
    const m = this.membershipOf(memberId);
    if (!canTransitionMembership(m.status, to))
      throw new DomainError(`A membership cannot move from ${m.status} to ${to}.`);
    const from = m.status;
    m.status = to;
    if (to === "active") {
      m.startedAt ??= nowIso();
      m.renewsAt ??= new Date(Date.now() + 365 * 86_400_000).toISOString();
      m.suspendedAt = null;
      m.suspensionReason = null;
      this.log(m, from === "pending_activation" ? "activated" : "reinstated", { from, to });
    } else if (to === "paused") {
      m.suspendedAt = nowIso();
      m.suspensionReason = reason;
      this.log(m, "suspended", { from, to }, reason);
    } else if (to === "cancelled") {
      m.terminatedAt = nowIso();
      m.terminationReason = reason;
      this.log(m, "terminated", { from, to }, reason);
      for (const c of this.s.cards) {
        if (c.memberId === memberId && !["replaced", "revoked", "expired"].includes(c.status)) {
          this.setCardStatus(c, "revoked", "Membership ended");
        }
      }
    } else {
      this.log(m, "note", { from, to }, reason);
    }
  }

  async renewMembership(memberId: UUID) {
    const m = this.membershipOf(memberId);
    if (m.status !== "active") throw new DomainError("Only an active membership can be renewed.");
    const from = m.renewsAt;
    const base = m.renewsAt ? new Date(m.renewsAt) : new Date();
    base.setFullYear(base.getFullYear() + 1);
    m.renewsAt = base.toISOString();
    this.log(m, "renewed", { from, to: m.renewsAt });
  }

  async designateFounding(memberId: UUID) {
    const m = this.membershipOf(memberId);
    if (m.foundingNumber) return m.foundingNumber;
    const taken = this.s.memberships.filter((x) => x.foundingNumber !== null);
    if (taken.length >= this.s.founding.capacity)
      throw new DomainError(
        `The founding membership is complete (${taken.length} of ${this.s.founding.capacity}).`,
      );
    const next = Math.max(0, ...taken.map((x) => x.foundingNumber ?? 0)) + 1;
    m.foundingNumber = next;
    m.isFounding = true;
    this.log(m, "founding_assigned", { number: next });
    return next;
  }

  async addPerson(memberId: UUID, input: HouseholdPersonInput) {
    const m = this.membershipOf(memberId);
    demoAddPerson(this.s, m, input);
  }

  async revokePerson(personId: UUID) {
    const p = this.s.membershipPeople.find((x) => x.id === personId);
    if (!p) throw new NotFoundError("Person not found");
    p.status = "revoked";
    p.revokedAt = nowIso();
  }

  private setCardStatus(c: MemberCard, to: CardStatus, note: string | null = null) {
    if (!canTransitionCard(c.status, to))
      throw new DomainError(`A card cannot move from ${c.status} to ${to}.`);
    const from = c.status;
    c.status = to;
    const now = nowIso();
    if (to === "shipped") c.shippedAt ??= now;
    if (to === "delivered") c.deliveredAt ??= now;
    if (to === "active") c.activatedAt ??= now;
    if (to === "revoked") {
      c.revokedAt ??= now;
      c.revocationReason = note;
    }
    this.s.cardEvents.push({
      id: newId(),
      cardId: c.id,
      fromStatus: from,
      toStatus: to,
      note,
      actorId: this.viewerId,
      createdAt: now,
    });
  }

  async issueCard(memberId: UUID, finish: CardFinish, replaces: UUID | null) {
    const m = this.membershipOf(memberId);
    if (m.status !== "active")
      throw new DomainError("Cards are issued only to active memberships.");
    const program = this.s.cardPrograms[0];
    if (!program) throw new DomainError("No card programme is configured.");
    if (replaces) {
      const old = this.s.cards.find((c) => c.id === replaces && c.memberId === memberId);
      if (old) this.setCardStatus(old, "replaced", "Replaced");
    }
    const live = this.s.cards.find(
      (c) => c.memberId === memberId && !["replaced", "revoked", "expired"].includes(c.status),
    );
    if (live)
      throw new DomainError("This member already holds a live card. Replace or revoke it first.");
    let serial = "";
    do {
      serial = `BX-${m.memberNumber}-${demoInvitationCode().slice(0, 4)}`;
    } while (this.s.cards.some((c) => c.serial === serial));
    const card: MemberCard = {
      id: newId(),
      memberId,
      programId: program.id,
      status: "in_production",
      lastFour: null,
      requestedAt: nowIso(),
      issuedAt: null,
      serial,
      finish,
      activatedAt: null,
      shippingCarrier: null,
      trackingReference: null,
      shippedAt: null,
      deliveredAt: null,
      expiresAt: new Date(Date.now() + 5 * 365 * 86_400_000).toISOString(),
      revokedAt: null,
      revocationReason: null,
      replacesCardId: replaces,
      createdAt: nowIso(),
    };
    this.s.cards.push(card);
    this.s.cardEvents.push({
      id: newId(),
      cardId: card.id,
      fromStatus: null,
      toStatus: "in_production",
      note: null,
      actorId: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async advanceCard(cardId: UUID, to: CardStatus, detail: CardAdvance) {
    const c = this.s.cards.find((x) => x.id === cardId);
    if (!c) throw new NotFoundError("Card not found");
    if (to === "shipped") {
      c.shippingCarrier = detail.carrier ?? c.shippingCarrier;
      c.trackingReference = detail.tracking ?? c.trackingReference;
    }
    this.setCardStatus(c, to, detail.reason ?? null);
  }

  async founding(): Promise<FoundingView> {
    const market = this.s.markets.find((m) => m.slug === this.s.founding.marketSlug);
    const members = this.s.memberships
      .filter((m) => m.foundingNumber !== null)
      .sort((a, b) => (a.foundingNumber ?? 0) - (b.foundingNumber ?? 0))
      .map((membership) => ({
        membership,
        profile: this.s.profiles.find((p) => p.id === membership.memberId)!,
      }));
    return {
      capacity: this.s.founding.capacity,
      taken: members.length,
      marketName: market?.name ?? null,
      members,
      invitations: this.s.invitations.filter((i) => i.kind !== "member"),
    };
  }

  async listInvitations() {
    return [...this.s.invitations].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async issueInvitation(input: StaffInvitationInput) {
    const me = this.s.profiles.find((p) => p.id === this.viewerId)!;
    const code = demoInvitationCode();
    const inv: Invitation = {
      id: newId(),
      inviterId: this.viewerId,
      email: input.email,
      inviteeName: input.name,
      code: `••••${code.slice(-4)}`,
      status: "issued",
      applicationId: null,
      expiresAt: new Date(Date.now() + input.validDays * 86_400_000).toISOString(),
      createdAt: nowIso(),
      kind: input.kind,
      personalMessage: input.message,
      senderDisplay: me.fullName,
      openedAt: null,
      acceptedAt: null,
    };
    this.s.invitations.unshift(inv);
    this.s.invitationCodes[inv.id] = code;
    return { code };
  }

  async revokeInvitation(id: UUID) {
    const inv = this.s.invitations.find((i) => i.id === id);
    if (!inv) throw new NotFoundError("Invitation not found");
    if (inv.status !== "issued") throw new DomainError("Only an open invitation can be revoked.");
    inv.status = "revoked";
  }

  async applicationDetail(id: UUID): Promise<ApplicationDetail> {
    const application = this.s.applications.find((a) => a.id === id);
    if (!application) throw new NotFoundError("Application not found");
    return {
      application,
      notes: this.s.applicationNotes
        .filter((n) => n.applicationId === id)
        .map((n) => ({ ...n, author: this.person(n.authorId) })),
      events: this.s.applicationEvents
        .filter((e) => e.applicationId === id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      owner: this.person(application.ownerId),
      invitation: this.s.invitations.find((i) => i.applicationId === id) ?? null,
      staff: this.s.profiles.filter((p) => STAFF_ROLES.includes(p.role)).map(summary),
    };
  }

  async transitionApplication(input: ApplicationTransitionInput) {
    const a = this.s.applications.find((x) => x.id === input.applicationId);
    if (!a) throw new NotFoundError("Application not found");
    if (!canTransitionApplication(a.status, input.to))
      throw new DomainError(`An application cannot move from ${a.status} to ${input.to}.`);
    if (input.to === "info_requested" && !input.infoRequest)
      throw new DomainError("Say what information is needed.");
    if (input.to === "introduction_scheduled" && !input.introductionAt)
      throw new DomainError("An introduction needs a date and time.");
    const from = a.status;
    a.status = input.to;
    a.reviewerId = this.viewerId;
    if (input.note) a.decisionNote = input.note;
    if (input.infoRequest) a.infoRequest = input.infoRequest;
    if (input.introductionAt) a.introductionAt = input.introductionAt;
    if (["approved", "waitlisted", "declined"].includes(input.to)) a.decidedAt = nowIso();
    this.s.applicationEvents.push({
      id: newId(),
      applicationId: a.id,
      kind:
        input.to === "info_requested"
          ? "info_requested"
          : input.to === "introduction_scheduled"
            ? "introduction_scheduled"
            : "status_changed",
      fromStatus: from,
      toStatus: input.to,
      note: input.infoRequest ?? input.introductionAt ?? input.note,
      actorId: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async assignApplicationOwner(id: UUID, ownerId: UUID | null) {
    const a = this.s.applications.find((x) => x.id === id);
    if (!a) throw new NotFoundError("Application not found");
    a.ownerId = ownerId;
    this.s.applicationEvents.push({
      id: newId(),
      applicationId: id,
      kind: "owner_assigned",
      fromStatus: null,
      toStatus: null,
      note: ownerId,
      actorId: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async addApplicationNote(id: UUID, body: string) {
    if (!this.s.applications.some((a) => a.id === id))
      throw new NotFoundError("Application not found");
    this.s.applicationNotes.push({
      id: newId(),
      applicationId: id,
      authorId: this.viewerId,
      body,
      createdAt: nowIso(),
    });
  }
}

/** Shared by staff and the principal: the household limits of the tier apply to both. */
export function demoAddPerson(
  s: ReturnType<typeof demoStore>,
  m: Membership,
  input: HouseholdPersonInput,
) {
  const tier = s.tiers.find((t) => t.id === m.tierId)!;
  const live = s.membershipPeople.filter((p) => p.membershipId === m.id && p.status !== "revoked");
  const household = live.filter((p) => p.role === "household").length;
  const delegates = live.filter((p) => p.role !== "household").length;
  if (input.role === "household" && household + 1 > tier.maxHouseholdMembers)
    throw new DomainError(
      `This membership includes ${tier.maxHouseholdMembers} household member(s).`,
    );
  if (input.role !== "household" && delegates + 1 > tier.maxDelegates)
    throw new DomainError(`This membership includes ${tier.maxDelegates} delegate(s).`);
  s.membershipPeople.push({
    id: crypto.randomUUID(),
    membershipId: m.id,
    profileId: null,
    fullName: input.fullName,
    email: input.email,
    relationship: input.relationship,
    role: input.role,
    status: "invited",
    canRequest: input.canRequest,
    canViewRequests: input.canViewRequests,
    canViewJourneys: input.canViewJourneys,
    canApprove: input.canApprove,
    approvalLimitMinor: input.canApprove ? input.approvalLimitMinor : 0,
    createdAt: new Date().toISOString(),
    revokedAt: null,
  });
}
