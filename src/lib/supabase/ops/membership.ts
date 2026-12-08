import "server-only";
import type {
  ApplicationTransitionInput,
  HouseholdPersonInput,
  MembershipPatchInput,
  StaffInvitationInput,
  TierPatchInput,
} from "@/lib/domain/schemas";
import type { CardFinish, CardStatus, MembershipStatus, UUID } from "@/lib/domain/types";
import { DomainError } from "@/lib/data/repository";
import type {
  ApplicationDetail,
  CardAdvance,
  FoundingView,
  MembershipOpsRepository,
  MembershipRecord,
  PricingModelRow,
} from "@/lib/data/ops/membership";
import type { TablesUpdate } from "../database.types";
import * as map from "../mappers";
import { fail, ok, summary, tiersWithPrivileges } from "../repository";
import type { BiluxrSupabase } from "../server";

/**
 * Membership operations against Supabase. Lifecycle rules, founding capacity,
 * household limits and card transitions are enforced by triggers and RPCs;
 * errors surface as DomainError with the database's own wording.
 */
export class SupabaseMembershipOps implements MembershipOpsRepository {
  constructor(
    private db: BiluxrSupabase,
    private viewerId: UUID,
  ) {}

  private async staff() {
    return ok(
      await this.db
        .from("profiles")
        .select("*")
        .in("role", ["concierge", "admin"])
        .order("full_name"),
    )
      .map(map.toProfile)
      .map(summary);
  }

  async pricingModel(): Promise<PricingModelRow[]> {
    const [tiers, memberships] = await Promise.all([
      tiersWithPrivileges(this.db, false),
      this.db.from("memberships").select("tier_id, status"),
    ]);
    const rows = ok(memberships);
    return tiers.map((tier) => ({
      tier,
      memberships: rows.filter((m) => m.tier_id === tier.id).length,
      active: rows.filter((m) => m.tier_id === tier.id && m.status === "active").length,
    }));
  }

  async updateTier(input: TierPatchInput) {
    const patch: TablesUpdate<"membership_tiers"> = {
      annual_fee_minor: input.annualFeeMinor,
      initiation_fee_minor: input.initiationFeeMinor,
      max_household_members: input.maxHouseholdMembers,
      max_delegates: input.maxDelegates,
      invitation_allowance: input.invitationAllowance,
    };
    if (input.positioning !== null) patch.positioning = input.positioning;
    const { error, count } = await this.db
      .from("membership_tiers")
      .update(patch, { count: "exact" })
      .eq("id", input.tierId);
    if (error) fail(error, "Could not update the tier");
    if (!count) throw new DomainError("Only administrators change the pricing model.");
  }

  async membershipRecord(memberId: UUID): Promise<MembershipRecord> {
    const [profile, membershipRes, tiers, cards, setting] = await Promise.all([
      this.db.from("profiles").select("*").eq("id", memberId).single(),
      this.db.from("memberships").select("*").eq("member_id", memberId).single(),
      this.db.from("membership_tiers").select("*").order("sort_order"),
      this.db
        .from("member_cards")
        .select("*")
        .eq("member_id", memberId)
        .order("created_at", { ascending: false }),
      this.db.rpc("founding_capacity"),
    ]);
    const membership = map.toMembership(ok(membershipRes, "Membership not found"));
    const allTiers = ok(tiers).map(map.toTier);
    const cardRows = ok(cards).map(map.toCard);
    const [events, people, cardEvents, taken, owner] = await Promise.all([
      this.db
        .from("membership_events")
        .select("*")
        .eq("membership_id", membership.id)
        .order("created_at", { ascending: false }),
      this.db.from("membership_people").select("*").eq("membership_id", membership.id),
      cardRows.length
        ? this.db
            .from("card_events")
            .select("*")
            .in(
              "card_id",
              cardRows.map((c) => c.id),
            )
            .order("created_at", { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      this.db
        .from("memberships")
        .select("id", { count: "exact", head: true })
        .not("founding_number", "is", null),
      membership.relationshipOwnerId
        ? this.db
            .from("profiles")
            .select("*")
            .eq("id", membership.relationshipOwnerId)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);
    return {
      profile: map.toProfile(ok(profile, "Member not found")),
      membership,
      tier: allTiers.find((t) => t.id === membership.tierId)!,
      tiers: allTiers,
      owner: owner.data ? summary(map.toProfile(owner.data)) : null,
      events: ok(events).map(map.toMembershipEvent),
      people: ok(people).map(map.toMembershipPerson),
      cards: cardRows,
      cardEvents: (ok(cardEvents) as Parameters<typeof map.toCardEvent>[0][]).map(map.toCardEvent),
      foundingCapacity: Number(setting.data ?? 0),
      foundingTaken: taken.count ?? 0,
    };
  }

  async updateMembership(memberId: UUID, input: MembershipPatchInput) {
    const { error } = await this.db
      .from("memberships")
      .update({
        tier_id: input.tierId,
        kind: input.kind,
        annual_fee_minor: input.annualFeeMinor,
        initiation_fee_minor: input.initiationFeeMinor,
        pricing_note: input.pricingNote,
        invitation_allowance: input.invitationAllowance,
        auto_renew: input.autoRenew,
      })
      .eq("member_id", memberId);
    if (error) fail(error, "Could not update the membership");
  }

  async transitionMembership(memberId: UUID, to: MembershipStatus, reason: string | null) {
    const patch: TablesUpdate<"memberships"> = { status: to };
    if (to === "paused") patch.suspension_reason = reason;
    if (to === "cancelled") patch.termination_reason = reason;
    const { error } = await this.db.from("memberships").update(patch).eq("member_id", memberId);
    if (error) fail(error, "Could not change the membership");
  }

  async renewMembership(memberId: UUID) {
    const m = ok(
      await this.db
        .from("memberships")
        .select("status, renews_at")
        .eq("member_id", memberId)
        .single(),
    );
    if (m.status !== "active") throw new DomainError("Only an active membership can be renewed.");
    const base = m.renews_at ? new Date(m.renews_at) : new Date();
    base.setFullYear(base.getFullYear() + 1);
    const { error } = await this.db
      .from("memberships")
      .update({ renews_at: base.toISOString() })
      .eq("member_id", memberId);
    if (error) fail(error, "Could not renew the membership");
  }

  async designateFounding(memberId: UUID) {
    const m = ok(await this.db.from("memberships").select("id").eq("member_id", memberId).single());
    const res = await this.db.rpc("staff_designate_founding", { target: m.id });
    if (res.error) fail(res.error, "Could not designate a founding membership");
    return Number(res.data);
  }

  async addPerson(memberId: UUID, input: HouseholdPersonInput) {
    const m = ok(await this.db.from("memberships").select("id").eq("member_id", memberId).single());
    const { error } = await this.db.from("membership_people").insert({
      membership_id: m.id,
      full_name: input.fullName,
      email: input.email,
      relationship: input.relationship,
      role: input.role,
      can_request: input.canRequest,
      can_view_requests: input.canViewRequests,
      can_view_journeys: input.canViewJourneys,
      can_approve: input.canApprove,
      approval_limit_minor: input.approvalLimitMinor,
      created_by: this.viewerId,
    });
    if (error) fail(error, "Could not add this person");
  }

  async revokePerson(personId: UUID) {
    const { error } = await this.db
      .from("membership_people")
      .update({ status: "revoked" })
      .eq("id", personId);
    if (error) fail(error, "Could not revoke access");
  }

  async issueCard(memberId: UUID, finish: CardFinish, replaces: UUID | null) {
    const res = await this.db.rpc("staff_issue_card", {
      member: memberId,
      card_finish: finish,
      ...(replaces ? { replaces } : {}),
    });
    if (res.error) fail(res.error, "Could not issue the card");
  }

  async advanceCard(cardId: UUID, to: CardStatus, detail: CardAdvance) {
    const patch: TablesUpdate<"member_cards"> = { status: to };
    if (to === "shipped") {
      if (detail.carrier) patch.shipping_carrier = detail.carrier;
      if (detail.tracking) patch.tracking_reference = detail.tracking;
    }
    if (to === "revoked" || to === "suspended") patch.revocation_reason = detail.reason ?? null;
    const { error } = await this.db.from("member_cards").update(patch).eq("id", cardId);
    if (error) fail(error, "Could not update the card");
  }

  async founding(): Promise<FoundingView> {
    const [programme, members, invitations] = await Promise.all([
      this.db.rpc("public_founding_programme"),
      this.db
        .from("memberships")
        .select("*")
        .not("founding_number", "is", null)
        .order("founding_number"),
      this.db
        .from("invitations")
        .select("*")
        .neq("kind", "member")
        .order("created_at", { ascending: false }),
    ]);
    const p = ok(programme)[0];
    const ms = ok(members).map(map.toMembership);
    const profiles = ms.length
      ? ok(
          await this.db
            .from("profiles")
            .select("*")
            .in(
              "id",
              ms.map((m) => m.memberId),
            ),
        ).map(map.toProfile)
      : [];
    return {
      capacity: p?.capacity ?? 0,
      taken: ms.length,
      marketName: p?.market_name ?? null,
      members: ms.map((membership) => ({
        membership,
        profile: profiles.find((x) => x.id === membership.memberId)!,
      })),
      invitations: ok(invitations).map(map.toInvitation),
    };
  }

  async listInvitations() {
    return ok(
      await this.db.from("invitations").select("*").order("created_at", { ascending: false }),
    ).map(map.toInvitation);
  }

  async issueInvitation(input: StaffInvitationInput) {
    const res = await this.db.rpc("staff_issue_invitation", {
      invitee_email: input.email,
      invitee_name: input.name,
      personal_message: input.message ?? undefined,
      invitation_kind: input.kind,
      valid_days: input.validDays,
    });
    if (res.error) fail(res.error, "Could not issue the invitation");
    const row = ok(res)[0];
    if (!row) throw new Error("The invitation was not created");
    return { code: row.code };
  }

  async revokeInvitation(id: UUID) {
    const { error } = await this.db
      .from("invitations")
      .update({ status: "revoked", revoked_at: new Date().toISOString() })
      .eq("id", id)
      .eq("status", "issued");
    if (error) fail(error, "Could not revoke the invitation");
  }

  async applicationDetail(id: UUID): Promise<ApplicationDetail> {
    const [app, notes, events, invitation, staff] = await Promise.all([
      this.db.from("applications").select("*").eq("id", id).single(),
      this.db.from("application_notes").select("*").eq("application_id", id).order("created_at"),
      this.db.from("application_events").select("*").eq("application_id", id).order("created_at"),
      this.db.from("invitations").select("*").eq("application_id", id).maybeSingle(),
      this.staff(),
    ]);
    const application = map.toApplication(ok(app, "Application not found"));
    return {
      application,
      notes: ok(notes)
        .map(map.toApplicationNote)
        .map((n) => ({ ...n, author: staff.find((s) => s.id === n.authorId) ?? null })),
      events: ok(events).map(map.toApplicationEvent),
      owner: staff.find((s) => s.id === application.ownerId) ?? null,
      invitation: invitation.data ? map.toInvitation(invitation.data) : null,
      staff,
    };
  }

  async transitionApplication(input: ApplicationTransitionInput) {
    const patch: TablesUpdate<"applications"> = {
      status: input.to,
      reviewer_id: this.viewerId,
    };
    if (input.note) patch.decision_note = input.note;
    if (input.infoRequest) patch.info_request = input.infoRequest;
    if (input.introductionAt) patch.introduction_at = input.introductionAt;
    const { error } = await this.db
      .from("applications")
      .update(patch)
      .eq("id", input.applicationId);
    if (error) fail(error, "Could not update the application");
  }

  async assignApplicationOwner(id: UUID, ownerId: UUID | null) {
    const { error } = await this.db.from("applications").update({ owner_id: ownerId }).eq("id", id);
    if (error) fail(error, "Could not assign the application");
  }

  async addApplicationNote(id: UUID, body: string) {
    const { error } = await this.db
      .from("application_notes")
      .insert({ application_id: id, author_id: this.viewerId, body });
    if (error) fail(error, "Could not add the note");
  }
}
