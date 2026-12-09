import "server-only";
import {
  REASON_STAGES,
  STAGE_LABEL,
  type StageContext,
  PARTNER_RESPONSES,
  canTransitionEngagement,
  canTransitionPartnership,
  canTransitionProvider,
  stageBlocker,
  vettingGaps,
} from "@/lib/domain/network";
import type {
  DocumentReviewInput,
  EngagementInput,
  InteractionInput,
  PartnerDocumentInput,
  PartnerResponseInput,
  ProspectInput,
  ProspectPatchInput,
  ProviderDocumentInput,
  ProviderPatchInput,
  ProviderTransitionInput,
  StageTransitionInput,
} from "@/lib/domain/schemas";
import type { PartnerEngagement, ProviderEngagement, UUID } from "@/lib/domain/types";
import { STAFF_ROLES } from "@/lib/domain/types";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import type {
  DraftProposal,
  NetworkOpsRepository,
  NetworkOverview,
  PartnerRepository,
  ProspectRecord,
  ProspectRow,
  ProviderRecord,
} from "@/lib/data/ops/network";
import { demoStore, summary } from "../repository";

const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const today = () => nowIso().slice(0, 10);
const engagementReference = () =>
  `EN-${Array.from(crypto.getRandomValues(new Uint8Array(3)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;

/** Mirrors the network triggers of the database (vetting, evidence, isolation). */
export class DemoNetworkOps implements NetworkOpsRepository {
  private s = demoStore();

  constructor(private viewerId: UUID) {
    const me = this.s.profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
  }

  private person(id: UUID | null) {
    const p = id ? this.s.profiles.find((x) => x.id === id) : null;
    return p ? summary(p) : null;
  }

  private provider(id: UUID) {
    const p = this.s.providers.find((x) => x.id === id);
    if (!p) throw new NotFoundError("Provider not found");
    return p;
  }

  private prospect(id: UUID) {
    const p = this.s.prospects.find((x) => x.id === id);
    if (!p) throw new NotFoundError("Prospect not found");
    return p;
  }

  private gaps(providerId: UUID) {
    const p = this.provider(providerId);
    return vettingGaps(
      p.categorySlug,
      this.s.categoryRequirements,
      this.s.providerDocuments.filter((d) => d.providerId === providerId),
      today(),
    );
  }

  async overview(): Promise<NetworkOverview> {
    const soon = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
    return {
      providers: [...this.s.providers]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map((p) => ({ ...p, gaps: this.gaps(p.id) })),
      expiring: this.s.providerDocuments
        .filter((d) => d.status === "verified" && d.expiresOn && d.expiresOn <= soon)
        .sort((a, b) => a.expiresOn!.localeCompare(b.expiresOn!))
        .map((d) => ({ ...d, providerName: this.provider(d.providerId).name })),
      pendingDocuments: this.s.providerDocuments.filter((d) => d.status === "pending").length,
      openEngagements: this.s.engagements.filter((e) =>
        ["requested", "accepted", "quoted"].includes(e.status),
      ).length,
    };
  }

  async requirements() {
    return [...this.s.categoryRequirements];
  }

  async providerRecord(id: UUID): Promise<ProviderRecord> {
    const provider = this.provider(id);
    const prospect = this.s.prospects.find((p) => p.providerId === id);
    return {
      provider,
      documents: this.s.providerDocuments
        .filter((d) => d.providerId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      requirements: this.s.categoryRequirements.filter(
        (r) => r.categorySlug === provider.categorySlug,
      ),
      gaps: this.gaps(id),
      engagements: this.s.engagements
        .filter((e) => e.providerId === id)
        .sort((a, b) => (b.serviceDate ?? "").localeCompare(a.serviceDate ?? "")),
      portalUsers: this.s.providerUsers
        .filter((u) => u.providerId === id)
        .map((u) => ({
          ...u,
          person: this.person(u.userId),
          email: this.s.profiles.find((p) => p.id === u.userId)?.email ?? null,
        })),
      prospect: prospect ? { id: prospect.id, stage: prospect.stage } : null,
    };
  }

  async updateProvider(input: ProviderPatchInput) {
    const p = this.provider(input.providerId);
    if (input.contracted && !p.contracted && !input.agreementReference)
      throw new DomainError("a contracted provider needs an agreement reference");
    Object.assign(p, {
      legalName: input.legalName,
      serviceAreas: input.serviceAreas,
      capabilities: input.capabilities,
      testRequestStatus: input.testRequestStatus,
      contracted: input.contracted,
      agreementReference: input.agreementReference,
      termsSummary: input.termsSummary,
      notes: input.notes,
    });
  }

  async transitionProvider({ providerId, to, reason }: ProviderTransitionInput) {
    const p = this.provider(providerId);
    if (!canTransitionProvider(p.status, to))
      throw new DomainError(`provider cannot move from ${p.status} to ${to}`);
    if (
      (to === "approved" || to === "preferred") &&
      !["approved", "preferred"].includes(p.status)
    ) {
      const gaps = this.gaps(providerId);
      if (gaps.length) throw new DomainError(`vetting incomplete: ${gaps.join(", ")}`);
      p.vettedAt = nowIso();
    }
    if (to === "preferred" && p.testRequestStatus !== "passed")
      throw new DomainError("a preferred provider needs a passed test request");
    if (to === "paused") {
      if (!reason) throw new DomainError("pausing a provider needs a reason");
      p.pausedReason = reason;
    }
    p.status = to;
  }

  async addDocument(input: ProviderDocumentInput) {
    this.provider(input.providerId);
    this.s.providerDocuments.push({
      id: newId(),
      providerId: input.providerId,
      kind: input.kind,
      title: input.title,
      reference: input.reference,
      issuer: input.issuer,
      issuedOn: input.issuedOn,
      expiresOn: input.expiresOn,
      status: "pending",
      verifiedBy: null,
      verifiedAt: null,
      rejectionReason: null,
      uploadedBy: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async reviewDocument({ documentId, decision, reason }: DocumentReviewInput) {
    const d = this.s.providerDocuments.find((x) => x.id === documentId);
    if (!d) throw new NotFoundError("Document not found");
    d.status = decision;
    d.verifiedBy = decision === "verified" ? this.viewerId : null;
    d.verifiedAt = decision === "verified" ? nowIso() : null;
    d.rejectionReason = decision === "rejected" ? reason : null;
  }

  async grantPortalAccess(providerId: UUID, email: string, role: "owner" | "staff") {
    this.provider(providerId);
    const profile = this.s.profiles.find((p) => p.email.toLowerCase() === email.toLowerCase());
    if (!profile)
      throw new DomainError(
        "No account uses that email yet. Ask them to sign in once, then grant access.",
      );
    if (!["applicant", "provider"].includes(profile.role))
      throw new DomainError("this account already holds another role");
    profile.role = "provider";
    const existing = this.s.providerUsers.find(
      (u) => u.providerId === providerId && u.userId === profile.id,
    );
    if (existing) {
      existing.revokedAt = null;
      existing.role = role;
    } else
      this.s.providerUsers.push({
        providerId,
        userId: profile.id,
        role,
        createdAt: nowIso(),
        revokedAt: null,
      });
  }

  async revokePortalAccess(providerId: UUID, userId: UUID) {
    const u = this.s.providerUsers.find((x) => x.providerId === providerId && x.userId === userId);
    if (!u) throw new NotFoundError();
    u.revokedAt = nowIso();
  }

  async pipeline(): Promise<ProspectRow[]> {
    return this.s.prospects
      .map((p) => ({
        ...p,
        owner: this.person(p.ownerId),
        lastInteractionAt:
          this.s.interactions
            .filter((i) => i.prospectId === p.id)
            .map((i) => i.occurredAt)
            .sort()
            .at(-1) ?? null,
      }))
      .sort((a, b) => a.priority - b.priority || b.updatedAt.localeCompare(a.updatedAt));
  }

  async prospectRecord(id: UUID): Promise<ProspectRecord> {
    const prospect = this.prospect(id);
    return {
      prospect,
      owner: this.person(prospect.ownerId),
      interactions: this.s.interactions
        .filter((i) => i.prospectId === id)
        .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
        .map((i) => ({ ...i, actor: this.person(i.actorId) })),
      events: this.s.partnershipEvents.filter((e) => e.prospectId === id),
      drafts: this.s.drafts
        .filter((d) => d.prospectId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      provider: prospect.providerId
        ? (this.s.providers.find((p) => p.id === prospect.providerId) ?? null)
        : null,
      staff: this.s.profiles.filter((p) => STAFF_ROLES.includes(p.role)).map(summary),
    };
  }

  async createProspect(input: ProspectInput) {
    const id = newId();
    this.s.prospects.push({
      id,
      ...input,
      priority: input.priority as 1 | 2 | 3,
      stage: "discovered",
      ownerId: this.viewerId,
      providerId: null,
      agreementReference: null,
      signedAt: null,
      activatedAt: null,
      declinedReason: null,
      pausedReason: null,
      scores: {},
      inactiveReason: null,
      terminatedReason: null,
      researchRef: null,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    });
    this.event(id, null, "discovered");
    return id;
  }

  private event(prospectId: UUID, from: ProspectRow["stage"] | null, to: ProspectRow["stage"]) {
    this.s.partnershipEvents.push({
      id: this.s.partnershipEvents.length + 1,
      prospectId,
      fromStage: from,
      toStage: to,
      actorId: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async updateProspect({ prospectId, ...input }: ProspectPatchInput) {
    const p = this.prospect(prospectId);
    Object.assign(p, input, { priority: input.priority as 1 | 2 | 3, updatedAt: nowIso() });
  }

  async logInteraction(input: InteractionInput) {
    this.prospect(input.prospectId);
    this.s.interactions.push({
      id: newId(),
      prospectId: input.prospectId,
      kind: input.kind,
      summary: input.summary,
      occurredAt: input.occurredAt ?? nowIso(),
      actorId: this.viewerId,
    });
  }

  /** The facts the lifecycle rules consult, gathered from the store. */
  stageContext(p: ProspectRow | ReturnType<DemoNetworkOps["prospect"]>): StageContext {
    const today = nowIso().slice(0, 10);
    return {
      kind: p.kind,
      tier: p.tier,
      division: p.division,
      recommendedPathway: p.recommendedPathway,
      scoreCount: Object.keys(p.scores).length,
      evidenceCount: this.s.evidence.filter((e) => e.prospectId === p.id).length,
      interactions: this.s.interactions.filter((i) => i.prospectId === p.id),
      hasApprovedMessage: this.s.outreach.some(
        (m) => m.prospectId === p.id && m.status === "approved",
      ),
      hasProposedTerms: this.s.terms.some((t) => t.prospectId === p.id && t.status !== "draft"),
      hasSignedAgreement: this.s.agreements.some(
        (a) =>
          a.prospectId === p.id && a.status === "signed" && (!a.expiresOn || a.expiresOn >= today),
      ),
      providerId: p.providerId,
      provider: p.providerId ? (this.s.providers.find((x) => x.id === p.providerId) ?? null) : null,
    };
  }

  async transitionProspect({ prospectId, to, reason }: StageTransitionInput) {
    const p = this.prospect(prospectId);
    if (!canTransitionPartnership(p.stage, to))
      throw new DomainError(`relationship cannot move from ${p.stage} to ${to}`);
    const blocker = stageBlocker(to, this.stageContext(p));
    if (blocker) throw new DomainError(blocker);
    if (to in REASON_STAGES) {
      if (!reason) throw new DomainError(`${STAGE_LABEL[to]} needs a reason`);
      p[REASON_STAGES[to as keyof typeof REASON_STAGES]] = reason;
    }
    if (to === "agreement") p.signedAt ??= nowIso();
    if (to === "active") p.activatedAt ??= nowIso();
    this.event(p.id, p.stage, to);
    p.stage = to;
    p.updatedAt = nowIso();
  }

  async convertProspect(id: UUID) {
    const p = this.prospect(id);
    if (p.providerId) return p.providerId;
    if (p.kind !== "supplier")
      throw new DomainError("only a supplier relationship has a provider record");
    if (!["negotiation", "vetting", "agreement"].includes(p.stage))
      throw new DomainError("create the provider record once terms are in negotiation");
    const providerId = newId();
    this.s.providers.push({
      id: providerId,
      name: p.organization,
      categorySlug: p.categorySlug,
      marketId: p.marketId,
      status: "vetting",
      isFounding: false,
      website: p.website,
      contactName: p.contactName,
      contactEmail: p.contactEmail,
      contactPhone: p.contactPhone,
      termsSummary: null,
      notes: null,
      testRequestStatus: "not_started",
      performanceScore: null,
      createdAt: nowIso(),
      legalName: null,
      serviceAreas: [],
      capabilities: [],
      contracted: false,
      agreementReference: p.agreementReference,
      vettedAt: null,
      pausedReason: null,
    });
    p.providerId = providerId;
    return providerId;
  }

  async saveDraft(prospectId: UUID, draft: DraftProposal) {
    this.prospect(prospectId);
    this.s.drafts.push({
      id: newId(),
      prospectId,
      ...draft,
      status: "draft",
      createdBy: this.viewerId,
      approvedBy: null,
      approvedAt: null,
      createdAt: nowIso(),
    });
  }

  async decideDraft(id: UUID, decision: "approved" | "discarded", body: string | null) {
    const d = this.s.drafts.find((x) => x.id === id);
    if (!d) throw new NotFoundError("Draft not found");
    if (d.status !== "draft") throw new DomainError("This draft has already been decided.");
    if (body) d.body = body;
    d.status = decision;
    if (decision === "approved") {
      d.approvedBy = this.viewerId;
      d.approvedAt = nowIso();
    }
  }

  async createEngagement(input: EngagementInput) {
    const p = this.provider(input.providerId);
    if (!["approved", "preferred"].includes(p.status))
      throw new DomainError("Engage approved providers only.");
    const reference = engagementReference();
    this.s.engagements.push({
      id: newId(),
      providerId: input.providerId,
      requestId: input.requestId,
      reference,
      brief: input.brief,
      serviceDate: input.serviceDate,
      serviceWindow: input.serviceWindow,
      partySize: input.partySize,
      guestDisplay: input.guestDisplay ?? "A Biluxr member",
      status: "requested",
      quote: null,
      partnerNote: null,
      confirmationReference: null,
      respondedAt: null,
      createdBy: this.viewerId,
      createdAt: nowIso(),
    });
    return reference;
  }

  async cancelEngagement(id: UUID) {
    const e = this.s.engagements.find((x) => x.id === id);
    if (!e) throw new NotFoundError();
    if (!canTransitionEngagement(e.status, "cancelled"))
      throw new DomainError(`engagement cannot move from ${e.status} to cancelled`);
    e.status = "cancelled";
  }
}

/** Strips everything a partner must not see from an engagement. */
function forPartner(e: ProviderEngagement): PartnerEngagement {
  return {
    id: e.id,
    reference: e.reference,
    brief: e.brief,
    serviceDate: e.serviceDate,
    serviceWindow: e.serviceWindow,
    partySize: e.partySize,
    guestDisplay: e.guestDisplay,
    status: e.status,
    quote: e.quote,
    partnerNote: e.partnerNote,
    confirmationReference: e.confirmationReference,
    respondedAt: e.respondedAt,
    createdAt: e.createdAt,
  };
}

/** The partner portal in demo mode: the same doors as the SQL functions. */
export class DemoPartnerRepository implements PartnerRepository {
  private s = demoStore();
  private providerId: UUID | null;

  constructor(private viewerId: UUID) {
    const me = this.s.profiles.find((p) => p.id === viewerId);
    const link = this.s.providerUsers.find((u) => u.userId === viewerId && !u.revokedAt);
    const provider = link ? this.s.providers.find((p) => p.id === link.providerId) : null;
    this.providerId =
      me?.role === "provider" && provider && provider.status !== "removed" ? provider.id : null;
  }

  async profile() {
    if (!this.providerId) return null;
    const p = this.s.providers.find((x) => x.id === this.providerId)!;
    return {
      providerId: p.id,
      name: p.name,
      categorySlug: p.categorySlug,
      marketName: this.s.markets.find((m) => m.id === p.marketId)?.name ?? null,
      status: p.status,
      contracted: p.contracted,
      vettingGaps: vettingGaps(
        p.categorySlug,
        this.s.categoryRequirements,
        this.s.providerDocuments.filter((d) => d.providerId === p.id),
        today(),
      ),
    };
  }

  async engagements() {
    if (!this.providerId) return [];
    return this.s.engagements
      .filter((e) => e.providerId === this.providerId)
      .sort(
        (a, b) =>
          (a.serviceDate ?? "9999").localeCompare(b.serviceDate ?? "9999") ||
          b.createdAt.localeCompare(a.createdAt),
      )
      .map(forPartner);
  }

  async respond(input: PartnerResponseInput) {
    if (!this.providerId) throw new ForbiddenError("not permitted");
    const e = this.s.engagements.find(
      (x) => x.id === input.engagementId && x.providerId === this.providerId,
    );
    if (!e) throw new NotFoundError("not found");
    if (!PARTNER_RESPONSES.includes(input.status)) throw new ForbiddenError("not permitted");
    if (!canTransitionEngagement(e.status, input.status))
      throw new DomainError(`engagement cannot move from ${e.status} to ${input.status}`);
    const quote = input.quote ?? e.quote?.amountMinor ?? null;
    if (input.status === "quoted" && quote === null)
      throw new DomainError("a quote needs an amount");
    const confirmation = input.confirmation ?? e.confirmationReference;
    if (input.status === "confirmed" && !confirmation)
      throw new DomainError("a confirmation needs the partner's reference");
    e.status = input.status;
    e.quote = quote === null ? null : { amountMinor: quote, currency: e.quote?.currency ?? "USD" };
    e.partnerNote = input.note ?? e.partnerNote;
    e.confirmationReference = confirmation;
    e.respondedAt = nowIso();
  }

  async documents() {
    if (!this.providerId) return [];
    return this.s.providerDocuments
      .filter((d) => d.providerId === this.providerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(
        ({ id, kind, title, issuer, issuedOn, expiresOn, status, rejectionReason, createdAt }) => ({
          id,
          kind,
          title,
          issuer,
          issuedOn,
          expiresOn,
          status,
          rejectionReason,
          createdAt,
        }),
      );
  }

  async submitDocument(input: PartnerDocumentInput) {
    if (!this.providerId) throw new ForbiddenError("not permitted");
    this.s.providerDocuments.push({
      id: newId(),
      providerId: this.providerId,
      ...input,
      status: "pending",
      verifiedBy: null,
      verifiedAt: null,
      rejectionReason: null,
      uploadedBy: this.viewerId,
      createdAt: nowIso(),
    });
  }
}
