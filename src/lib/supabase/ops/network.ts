import "server-only";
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
import type {
  CategoryRequirement,
  DraftSource,
  PartnerEngagement,
  PartnershipDraft,
  PartnershipEvent,
  PartnershipInteraction,
  PartnershipProspect,
  ProviderDocument,
  ProviderDocumentKind,
  ProviderEngagement,
  UUID,
} from "@/lib/domain/types";
import { vettingGaps } from "@/lib/domain/network";
import { DomainError } from "@/lib/data/repository";
import type {
  DraftProposal,
  NetworkOpsRepository,
  NetworkOverview,
  PartnerRepository,
  ProspectRecord,
  ProspectRow,
  ProviderRecord,
} from "@/lib/data/ops/network";
import type { Tables } from "../database.types";
import * as map from "../mappers";
import { fail, ok, summary } from "../repository";
import type { BiluxrSupabase } from "../server";

/** Postgres arrays arrive as JSON arrays from PostgREST; accept either form. */
function pgArray<T extends string>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === "string" && v.startsWith("{"))
    return v.slice(1, -1).split(",").filter(Boolean) as T[];
  return [];
}

const toDocument = (r: Tables<"provider_documents">): ProviderDocument => ({
  id: r.id,
  providerId: r.provider_id,
  kind: r.kind,
  title: r.title,
  reference: r.reference,
  issuer: r.issuer,
  issuedOn: r.issued_on,
  expiresOn: r.expires_on,
  status: r.status,
  verifiedBy: r.verified_by,
  verifiedAt: r.verified_at,
  rejectionReason: r.rejection_reason,
  uploadedBy: r.uploaded_by,
  createdAt: r.created_at,
});

const toRequirement = (r: Tables<"category_requirements">): CategoryRequirement => ({
  categorySlug: r.category_slug,
  documentKind: r.document_kind,
  note: r.note,
});

export const toProspect = (r: Tables<"partnership_prospects">): PartnershipProspect => ({
  id: r.id,
  organization: r.organization,
  categorySlug: r.category_slug,
  marketId: r.market_id,
  stage: r.stage,
  ownerId: r.owner_id,
  priority: r.priority as 1 | 2 | 3,
  source: r.source,
  website: r.website,
  contactName: r.contact_name,
  contactRole: r.contact_role,
  contactEmail: r.contact_email,
  contactPhone: r.contact_phone,
  valueHypothesis: r.value_hypothesis,
  nextStep: r.next_step,
  nextStepDue: r.next_step_due,
  providerId: r.provider_id,
  agreementReference: r.agreement_reference,
  signedAt: r.signed_at,
  activatedAt: r.activated_at,
  declinedReason: r.declined_reason,
  pausedReason: r.paused_reason,
  kind: r.kind as PartnershipProspect["kind"],
  tier: r.tier as PartnershipProspect["tier"],
  division: r.division as PartnershipProspect["division"],
  coverage: r.coverage,
  recommendedPathway: r.recommended_pathway,
  pursueAt: r.pursue_at as PartnershipProspect["pursueAt"],
  scores: (r.scores ?? {}) as PartnershipProspect["scores"],
  inactiveReason: r.inactive_reason,
  terminatedReason: r.terminated_reason,
  researchRef: r.research_ref,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

const toInteraction = (r: Tables<"partnership_interactions">): PartnershipInteraction => ({
  id: r.id,
  prospectId: r.prospect_id,
  kind: r.kind,
  summary: r.summary,
  occurredAt: r.occurred_at,
  actorId: r.actor_id,
});

const toEvent = (r: Tables<"partnership_events">): PartnershipEvent => ({
  id: r.id,
  prospectId: r.prospect_id,
  fromStage: r.from_stage,
  toStage: r.to_stage,
  actorId: r.actor_id,
  createdAt: r.created_at,
});

const toDraft = (r: Tables<"partnership_drafts">): PartnershipDraft => ({
  id: r.id,
  prospectId: r.prospect_id,
  kind: r.kind as PartnershipDraft["kind"],
  body: r.body,
  sources: (Array.isArray(r.sources) ? r.sources : []) as unknown as DraftSource[],
  generator: r.generator,
  status: r.status,
  createdBy: r.created_by,
  approvedBy: r.approved_by,
  approvedAt: r.approved_at,
  createdAt: r.created_at,
});

const toEngagement = (r: Tables<"provider_engagements">): ProviderEngagement => ({
  id: r.id,
  providerId: r.provider_id,
  requestId: r.request_id,
  reference: r.reference,
  brief: r.brief,
  serviceDate: r.service_date,
  serviceWindow: r.service_window,
  partySize: r.party_size,
  guestDisplay: r.guest_display,
  status: r.status,
  quote: r.quote_minor === null ? null : { amountMinor: r.quote_minor, currency: r.currency },
  partnerNote: r.partner_note,
  confirmationReference: r.confirmation_reference,
  respondedAt: r.responded_at,
  createdBy: r.created_by,
  createdAt: r.created_at,
});

/**
 * Network operations against Supabase. Vetting, evidence rules and engagement
 * transitions are enforced by triggers; this layer reads and records.
 */
export class SupabaseNetworkOps implements NetworkOpsRepository {
  constructor(
    private db: BiluxrSupabase,
    private viewerId: UUID,
  ) {}

  private async people(ids: (string | null)[]) {
    const unique = [...new Set(ids.filter((x): x is string => Boolean(x)))];
    if (!unique.length) return new Map<string, ReturnType<typeof summary>>();
    const rows = ok(await this.db.from("profiles").select("*").in("id", unique));
    return new Map(rows.map((r) => [r.id, summary(map.toProfile(r))]));
  }

  async overview(): Promise<NetworkOverview> {
    const soon = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
    const [providers, documents, requirements, pending, open] = await Promise.all([
      this.db.from("providers").select("*").order("name"),
      this.db.from("provider_documents").select("*"),
      this.requirements(),
      this.db
        .from("provider_documents")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      this.db
        .from("provider_engagements")
        .select("id", { count: "exact", head: true })
        .in("status", ["requested", "accepted", "quoted"]),
    ]);
    const docs = ok(documents).map(toDocument);
    const list = ok(providers).map(map.toProvider);
    const names = new Map(list.map((p) => [p.id, p.name]));
    return {
      providers: list.map((p) => ({
        ...p,
        gaps: vettingGaps(
          p.categorySlug,
          requirements,
          docs.filter((d) => d.providerId === p.id),
        ),
      })),
      expiring: docs
        .filter((d) => d.status === "verified" && d.expiresOn && d.expiresOn <= soon)
        .sort((a, b) => a.expiresOn!.localeCompare(b.expiresOn!))
        .map((d) => ({ ...d, providerName: names.get(d.providerId) ?? "—" })),
      pendingDocuments: pending.count ?? 0,
      openEngagements: open.count ?? 0,
    };
  }

  async requirements() {
    return ok(await this.db.from("category_requirements").select("*")).map(toRequirement);
  }

  async providerRecord(id: UUID): Promise<ProviderRecord> {
    const provider = map.toProvider(
      ok(await this.db.from("providers").select("*").eq("id", id).single()),
    );
    const [documents, requirements, engagements, users, prospect, gaps] = await Promise.all([
      this.db
        .from("provider_documents")
        .select("*")
        .eq("provider_id", id)
        .order("created_at", { ascending: false }),
      this.db
        .from("category_requirements")
        .select("*")
        .eq("category_slug", provider.categorySlug ?? ""),
      this.db
        .from("provider_engagements")
        .select("*")
        .eq("provider_id", id)
        .order("service_date", { ascending: false }),
      this.db.from("provider_users").select("*").eq("provider_id", id),
      this.db.from("partnership_prospects").select("id, stage").eq("provider_id", id).maybeSingle(),
      this.db.rpc("provider_vetting_gaps", { p_provider: id }),
    ]);
    const userRows = ok(users);
    const profiles = userRows.length
      ? ok(
          await this.db
            .from("profiles")
            .select("*")
            .in(
              "id",
              userRows.map((u) => u.user_id),
            ),
        ).map(map.toProfile)
      : [];
    return {
      provider,
      documents: ok(documents).map(toDocument),
      requirements: ok(requirements).map(toRequirement),
      gaps: pgArray<ProviderDocumentKind>(ok(gaps)),
      engagements: ok(engagements).map(toEngagement),
      portalUsers: userRows.map((u) => {
        const p = profiles.find((x) => x.id === u.user_id);
        return {
          providerId: u.provider_id,
          userId: u.user_id,
          role: u.role as "owner" | "staff",
          createdAt: u.created_at,
          revokedAt: u.revoked_at,
          person: p ? summary(p) : null,
          email: p?.email ?? null,
        };
      }),
      prospect: prospect.data ? { id: prospect.data.id, stage: prospect.data.stage } : null,
    };
  }

  async updateProvider(input: ProviderPatchInput) {
    const { error } = await this.db
      .from("providers")
      .update({
        legal_name: input.legalName,
        service_areas: input.serviceAreas,
        capabilities: input.capabilities,
        test_request_status: input.testRequestStatus,
        contracted: input.contracted,
        agreement_reference: input.agreementReference,
        terms_summary: input.termsSummary,
        notes: input.notes,
      })
      .eq("id", input.providerId);
    if (error) fail(error);
  }

  async transitionProvider({ providerId, to, reason }: ProviderTransitionInput) {
    const { error } = await this.db
      .from("providers")
      .update({ status: to, ...(to === "paused" ? { paused_reason: reason } : {}) })
      .eq("id", providerId);
    if (error) fail(error);
  }

  async addDocument(input: ProviderDocumentInput) {
    const { error } = await this.db.from("provider_documents").insert({
      provider_id: input.providerId,
      kind: input.kind,
      title: input.title,
      issuer: input.issuer,
      issued_on: input.issuedOn,
      expires_on: input.expiresOn,
      reference: input.reference,
      uploaded_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async reviewDocument({ documentId, decision, reason }: DocumentReviewInput) {
    const { error } = await this.db
      .from("provider_documents")
      .update({
        status: decision,
        rejection_reason: decision === "rejected" ? reason : null,
        verified_at: decision === "verified" ? new Date().toISOString() : null,
      })
      .eq("id", documentId);
    if (error) fail(error);
  }

  async grantPortalAccess(providerId: UUID, email: string, role: "owner" | "staff") {
    const { data: profile } = await this.db
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();
    if (!profile)
      throw new DomainError(
        "No account uses that email yet. Ask them to sign in once, then grant access.",
      );
    const { error } = await this.db.rpc("staff_grant_provider_access", {
      p_provider: providerId,
      p_user: profile.id,
      p_role: role,
    });
    if (error) fail(error);
  }

  async revokePortalAccess(providerId: UUID, userId: UUID) {
    const { error } = await this.db
      .from("provider_users")
      .update({ revoked_at: new Date().toISOString() })
      .eq("provider_id", providerId)
      .eq("user_id", userId);
    if (error) fail(error);
  }

  async pipeline(): Promise<ProspectRow[]> {
    const [prospects, interactions] = await Promise.all([
      this.db
        .from("partnership_prospects")
        .select("*")
        .order("priority")
        .order("updated_at", { ascending: false }),
      this.db.from("partnership_interactions").select("prospect_id, occurred_at"),
    ]);
    const rows = ok(prospects).map(toProspect);
    const owners = await this.people(rows.map((r) => r.ownerId));
    const last = new Map<string, string>();
    for (const i of ok(interactions))
      if ((last.get(i.prospect_id) ?? "") < i.occurred_at) last.set(i.prospect_id, i.occurred_at);
    return rows.map((r) => ({
      ...r,
      owner: r.ownerId ? (owners.get(r.ownerId) ?? null) : null,
      lastInteractionAt: last.get(r.id) ?? null,
    }));
  }

  async prospectRecord(id: UUID): Promise<ProspectRecord> {
    const prospect = toProspect(
      ok(await this.db.from("partnership_prospects").select("*").eq("id", id).single()),
    );
    const [interactions, events, drafts, provider, staff] = await Promise.all([
      this.db
        .from("partnership_interactions")
        .select("*")
        .eq("prospect_id", id)
        .order("occurred_at", { ascending: false }),
      this.db.from("partnership_events").select("*").eq("prospect_id", id).order("id"),
      this.db
        .from("partnership_drafts")
        .select("*")
        .eq("prospect_id", id)
        .order("created_at", { ascending: false }),
      prospect.providerId
        ? this.db.from("providers").select("*").eq("id", prospect.providerId).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      this.db.from("profiles").select("*").in("role", ["concierge", "admin"]).order("full_name"),
    ]);
    const list = ok(interactions).map(toInteraction);
    const people = await this.people([prospect.ownerId, ...list.map((i) => i.actorId)]);
    return {
      prospect,
      owner: prospect.ownerId ? (people.get(prospect.ownerId) ?? null) : null,
      interactions: list.map((i) => ({
        ...i,
        actor: i.actorId ? (people.get(i.actorId) ?? null) : null,
      })),
      events: ok(events).map(toEvent),
      drafts: ok(drafts).map(toDraft),
      provider: provider.data ? map.toProvider(provider.data) : null,
      staff: ok(staff).map(map.toProfile).map(summary),
    };
  }

  private prospectRow(input: ProspectInput) {
    return {
      organization: input.organization,
      category_slug: input.categorySlug,
      market_id: input.marketId,
      priority: input.priority,
      source: input.source,
      website: input.website,
      contact_name: input.contactName,
      contact_role: input.contactRole,
      contact_email: input.contactEmail,
      contact_phone: input.contactPhone,
      value_hypothesis: input.valueHypothesis,
      next_step: input.nextStep,
      next_step_due: input.nextStepDue,
      kind: input.kind,
      tier: input.tier,
      division: input.division,
      coverage: input.coverage,
      recommended_pathway: input.recommendedPathway,
      pursue_at: input.pursueAt,
    };
  }

  async createProspect(input: ProspectInput) {
    return ok(
      await this.db
        .from("partnership_prospects")
        .insert({ ...this.prospectRow(input), owner_id: this.viewerId })
        .select("id")
        .single(),
    ).id;
  }

  async updateProspect({ prospectId, ownerId, agreementReference, ...input }: ProspectPatchInput) {
    const { error } = await this.db
      .from("partnership_prospects")
      .update({
        ...this.prospectRow(input),
        owner_id: ownerId,
        agreement_reference: agreementReference,
      })
      .eq("id", prospectId);
    if (error) fail(error);
  }

  async logInteraction(input: InteractionInput) {
    const { error } = await this.db.from("partnership_interactions").insert({
      prospect_id: input.prospectId,
      kind: input.kind,
      summary: input.summary,
      occurred_at: input.occurredAt ?? new Date().toISOString(),
      actor_id: this.viewerId,
    });
    if (error) fail(error);
  }

  async transitionProspect({ prospectId, to, reason }: StageTransitionInput) {
    const { error } = await this.db
      .from("partnership_prospects")
      .update({
        stage: to,
        ...(to === "declined" ? { declined_reason: reason } : {}),
        ...(to === "paused" ? { paused_reason: reason } : {}),
        ...(to === "inactive" ? { inactive_reason: reason } : {}),
        ...(to === "terminated" ? { terminated_reason: reason } : {}),
      })
      .eq("id", prospectId);
    if (error) fail(error);
  }

  async convertProspect(id: UUID) {
    return ok(await this.db.rpc("staff_convert_prospect", { p_prospect: id }));
  }

  async saveDraft(prospectId: UUID, draft: DraftProposal) {
    const { error } = await this.db.from("partnership_drafts").insert({
      prospect_id: prospectId,
      kind: draft.kind,
      body: draft.body,
      sources: draft.sources as unknown as Tables<"partnership_drafts">["sources"],
      generator: draft.generator,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async decideDraft(id: UUID, decision: "approved" | "discarded", body: string | null) {
    const { data, error } = await this.db
      .from("partnership_drafts")
      .update({
        status: decision,
        ...(body ? { body } : {}),
        ...(decision === "approved"
          ? { approved_by: this.viewerId, approved_at: new Date().toISOString() }
          : {}),
      })
      .eq("id", id)
      .eq("status", "draft")
      .select("id");
    if (error) fail(error);
    if (!data?.length) throw new DomainError("This draft has already been decided.");
  }

  async createEngagement(input: EngagementInput) {
    const provider = ok(
      await this.db.from("providers").select("status").eq("id", input.providerId).single(),
    );
    if (!["approved", "preferred"].includes(provider.status))
      throw new DomainError("Engage approved providers only.");
    return ok(
      await this.db
        .from("provider_engagements")
        .insert({
          provider_id: input.providerId,
          request_id: input.requestId,
          brief: input.brief,
          service_date: input.serviceDate,
          service_window: input.serviceWindow,
          party_size: input.partySize,
          ...(input.guestDisplay ? { guest_display: input.guestDisplay } : {}),
          created_by: this.viewerId,
        })
        .select("reference")
        .single(),
    ).reference;
  }

  async cancelEngagement(id: UUID) {
    const { error } = await this.db
      .from("provider_engagements")
      .update({ status: "cancelled" })
      .eq("id", id);
    if (error) fail(error);
  }
}

/** The partner portal: SECURITY DEFINER functions only, no table access. */
export class SupabasePartnerRepository implements PartnerRepository {
  constructor(private db: BiluxrSupabase) {}

  async profile() {
    const rows = ok(await this.db.rpc("partner_profile"));
    const r = rows[0];
    if (!r) return null;
    return {
      providerId: r.provider_id,
      name: r.name,
      categorySlug: r.category_slug,
      marketName: r.market_name,
      status: r.status,
      contracted: r.contracted,
      vettingGaps: pgArray<ProviderDocumentKind>(r.vetting_gaps),
    };
  }

  async engagements(): Promise<PartnerEngagement[]> {
    return ok(await this.db.rpc("partner_engagements")).map((r) => ({
      id: r.id,
      reference: r.reference,
      brief: r.brief,
      serviceDate: r.service_date,
      serviceWindow: r.service_window,
      partySize: r.party_size,
      guestDisplay: r.guest_display,
      status: r.status,
      quote: r.quote_minor === null ? null : { amountMinor: r.quote_minor, currency: r.currency },
      partnerNote: r.partner_note,
      confirmationReference: r.confirmation_reference,
      respondedAt: r.responded_at,
      createdAt: r.created_at,
    }));
  }

  async respond(input: PartnerResponseInput) {
    const { error } = await this.db.rpc("partner_respond", {
      p_engagement: input.engagementId,
      p_status: input.status,
      ...(input.quote !== null ? { p_quote_minor: input.quote } : {}),
      ...(input.note ? { p_note: input.note } : {}),
      ...(input.confirmation ? { p_confirmation: input.confirmation } : {}),
    });
    if (error) fail(error);
  }

  async documents() {
    return ok(await this.db.rpc("partner_documents")).map((r) => ({
      id: r.id,
      kind: r.kind,
      title: r.title,
      issuer: r.issuer,
      issuedOn: r.issued_on,
      expiresOn: r.expires_on,
      status: r.status,
      rejectionReason: r.rejection_reason,
      createdAt: r.created_at,
    }));
  }

  async submitDocument(input: PartnerDocumentInput) {
    const { error } = await this.db.rpc("partner_submit_document", {
      p_kind: input.kind,
      p_title: input.title,
      ...(input.issuer ? { p_issuer: input.issuer } : {}),
      ...(input.issuedOn ? { p_issued_on: input.issuedOn } : {}),
      ...(input.expiresOn ? { p_expires_on: input.expiresOn } : {}),
      ...(input.reference ? { p_reference: input.reference } : {}),
    });
    if (error) fail(error);
  }
}
