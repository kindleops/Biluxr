import "server-only";
import { normalizeWeights } from "@/lib/domain/commercial";
import type {
  AgreementInput,
  AgreementTransitionInput,
  BenefitInput,
  EvidenceInput,
  OutreachDecisionInput,
  OutreachInput,
  ProgramInput,
  SuppressionInput,
  TermsInput,
} from "@/lib/domain/schemas";
import type {
  MemberBenefit,
  MyBenefit,
  OpportunityScores,
  OpportunityWeights,
  OutreachMessage,
  OutreachSuppression,
  PartnerAgreement,
  PartnerProgram,
  PartnerTerms,
  ReferralIntroduction,
  ResearchEvidence,
  SenderIdentity,
  UUID,
} from "@/lib/domain/types";
import { ForbiddenError } from "@/lib/data/repository";
import type {
  AgreementRow,
  BenefitRow,
  CommercialDetail,
  CommercialOpsRepository,
  IntroductionRow,
  MemberBenefitsRepository,
  OutreachDesk,
  OutreachRow,
  PortfolioRow,
  TermsRow,
} from "@/lib/data/ops/commercial";
import type { Json, Tables } from "../database.types";
import * as map from "../mappers";
import { fail, ok, summary } from "../repository";
import type { BiluxrSupabase } from "../server";
import { toProspect } from "./network";

const toEvidence = (r: Tables<"research_evidence">): ResearchEvidence => ({
  id: r.id,
  prospectId: r.prospect_id,
  claim: r.claim,
  sourceUrl: r.source_url,
  basis: r.basis as ResearchEvidence["basis"],
  retrievedOn: r.retrieved_on,
  createdAt: r.created_at,
});

const toProgram = (r: Tables<"partner_programs">): PartnerProgram => ({
  prospectId: r.prospect_id,
  programName: r.program_name,
  applicationUrl: r.application_url,
  contactChannel: r.contact_channel,
  eligibility: r.eligibility,
  accreditation: r.accreditation,
  minimumProduction: r.minimum_production,
  setupCosts: r.setup_costs,
  recurringCosts: r.recurring_costs,
  commission: r.commission,
  api: r.api as PartnerProgram["api"],
  sandbox: r.sandbox as PartnerProgram["sandbox"],
  whiteLabel: r.white_label,
  brandingRestrictions: r.branding_restrictions,
  merchantOfRecord: r.merchant_of_record,
  paymentModel: r.payment_model,
  cancellationResponsibility: r.cancellation_responsibility,
  customerOwnership: r.customer_ownership,
  dataOwnership: r.data_ownership,
  restrictions: r.restrictions,
  integrationComplexity: r.integration_complexity as PartnerProgram["integrationComplexity"],
  integrationMethod: r.integration_method as PartnerProgram["integrationMethod"],
  unresolvedQuestions: r.unresolved_questions ?? [],
  verifiedOn: r.verified_on,
});

const toTerms = (r: Tables<"partner_terms">): PartnerTerms => ({
  id: r.id,
  prospectId: r.prospect_id,
  version: r.version,
  origin: r.origin as PartnerTerms["origin"],
  status: r.status as PartnerTerms["status"],
  commission: r.commission,
  memberBenefits: r.member_benefits,
  pricing: r.pricing,
  paymentTerms: r.payment_terms,
  cancellation: r.cancellation,
  exclusivity: r.exclusivity,
  marketing: r.marketing,
  dataHandling: r.data_handling,
  termLength: r.term_length,
  memberValue: r.member_value,
  memberValueNote: r.member_value_note,
  notes: r.notes,
  decidedAt: r.decided_at,
  createdAt: r.created_at,
});

const toAgreement = (r: Tables<"partner_agreements">): PartnerAgreement => ({
  id: r.id,
  prospectId: r.prospect_id,
  kind: r.kind as PartnerAgreement["kind"],
  title: r.title,
  status: r.status as PartnerAgreement["status"],
  reference: r.reference,
  legalReviewNote: r.legal_review_note,
  effectiveOn: r.effective_on,
  expiresOn: r.expires_on,
  signedOn: r.signed_on,
  counterpartySignatory: r.counterparty_signatory,
  authorizedBy: r.authorized_by,
  authorizedAt: r.authorized_at,
  terminatedReason: r.terminated_reason,
  createdAt: r.created_at,
});

const toBenefit = (r: Tables<"member_benefits">): MemberBenefit => ({
  id: r.id,
  prospectId: r.prospect_id,
  agreementId: r.agreement_id,
  title: r.title,
  description: r.description,
  eligibility: r.eligibility ?? [],
  restrictions: r.restrictions,
  validFrom: r.valid_from,
  validUntil: r.valid_until,
  availabilityDependent: r.availability_dependent,
  confirmationRequired: r.confirmation_required,
  status: r.status as MemberBenefit["status"],
  createdAt: r.created_at,
  redemptionInstructions: r.redemption_instructions,
  evidenceRef: r.evidence_ref,
  verifiedAt: r.verified_at,
});

const toSender = (r: Tables<"sender_identities">): SenderIdentity => ({
  id: r.id,
  displayName: r.display_name,
  title: r.title,
  email: r.email,
  status: r.status as SenderIdentity["status"],
  approvedAt: r.approved_at,
  postalAddress: r.postal_address,
});

const toSuppression = (r: Tables<"outreach_suppressions">): OutreachSuppression => ({
  id: r.id,
  kind: r.kind as OutreachSuppression["kind"],
  value: r.value,
  reason: r.reason as OutreachSuppression["reason"],
  note: r.note,
  createdAt: r.created_at,
});

const toMessage = (r: Tables<"outreach_messages">): OutreachMessage => ({
  id: r.id,
  prospectId: r.prospect_id,
  draftId: r.draft_id,
  purpose: r.purpose as OutreachMessage["purpose"],
  senderId: r.sender_id,
  recipientEmail: r.recipient_email,
  recipientChannel: r.recipient_channel,
  subject: r.subject,
  body: r.body,
  status: r.status as OutreachMessage["status"],
  approvedBy: r.approved_by,
  approvedAt: r.approved_at,
  sentAt: r.sent_at,
  sentBy: r.sent_by,
  followUpDue: r.follow_up_due,
  cancelledReason: r.cancelled_reason,
  createdBy: r.created_by,
  createdAt: r.created_at,
  batchId: r.batch_id,
  followUpAuthorizedAt: r.follow_up_authorized_at,
  followUpAuthorizedBy: r.follow_up_authorized_by,
  approvalPath: r.approval_path as OutreachMessage["approvalPath"],
  founderVersion: r.founder_version,
  founderAuthorizationNote: r.founder_authorization_note,
  sentEvidence: r.sent_evidence,
});

const toIntroduction = (r: Tables<"referral_introductions">): ReferralIntroduction => ({
  id: r.id,
  prospectId: r.prospect_id,
  applicationId: r.application_id,
  note: r.note,
  status: r.status as ReferralIntroduction["status"],
  introducedOn: r.introduced_on,
  compensationDue: r.compensation_due,
  createdAt: r.created_at,
});

const programRow = (p: ProgramInput) => ({
  prospect_id: p.prospectId,
  program_name: p.programName,
  application_url: p.applicationUrl,
  contact_channel: p.contactChannel,
  eligibility: p.eligibility,
  accreditation: p.accreditation,
  minimum_production: p.minimumProduction,
  setup_costs: p.setupCosts,
  recurring_costs: p.recurringCosts,
  commission: p.commission,
  api: p.api,
  sandbox: p.sandbox,
  white_label: p.whiteLabel,
  branding_restrictions: p.brandingRestrictions,
  merchant_of_record: p.merchantOfRecord,
  payment_model: p.paymentModel,
  cancellation_responsibility: p.cancellationResponsibility,
  customer_ownership: p.customerOwnership,
  data_ownership: p.dataOwnership,
  restrictions: p.restrictions,
  integration_complexity: p.integrationComplexity,
  integration_method: p.integrationMethod,
  unresolved_questions: p.unresolvedQuestions,
  verified_on: p.verifiedOn,
});

export class SupabaseCommercialOps implements CommercialOpsRepository {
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

  private async organizations(ids: string[]) {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Map<string, Tables<"partnership_prospects">>();
    const rows = ok(await this.db.from("partnership_prospects").select("*").in("id", unique));
    return new Map(rows.map((r) => [r.id, r]));
  }

  private async setting(key: string, value: Json) {
    const rows = ok(
      await this.db.from("app_settings").update({ value }).eq("key", key).select("key"),
    );
    if (!rows.length) throw new ForbiddenError("Only an administrator can change this setting.");
  }

  private async outreachRows(rows: Tables<"outreach_messages">[]): Promise<OutreachRow[]> {
    const [orgs, people, senders] = await Promise.all([
      this.organizations(rows.map((r) => r.prospect_id)),
      this.people(rows.flatMap((r) => [r.created_by, r.approved_by])),
      this.db.from("sender_identities").select("*"),
    ]);
    const senderMap = new Map(ok(senders).map((s) => [s.id, toSender(s)]));
    return rows.map((r) => ({
      ...toMessage(r),
      organization: orgs.get(r.prospect_id)?.organization ?? "",
      sender: r.sender_id ? (senderMap.get(r.sender_id) ?? null) : null,
      author: r.created_by ? (people.get(r.created_by) ?? null) : null,
      approver: r.approved_by ? (people.get(r.approved_by) ?? null) : null,
    }));
  }

  private async agreementRows(rows: Tables<"partner_agreements">[]): Promise<AgreementRow[]> {
    const [orgs, people] = await Promise.all([
      this.organizations(rows.map((r) => r.prospect_id)),
      this.people(rows.map((r) => r.authorized_by)),
    ]);
    return rows.map((r) => ({
      ...toAgreement(r),
      organization: orgs.get(r.prospect_id)?.organization ?? "",
      authorizer: r.authorized_by ? (people.get(r.authorized_by) ?? null) : null,
    }));
  }

  async portfolio(): Promise<PortfolioRow[]> {
    const today = new Date().toISOString().slice(0, 10);
    const [prospects, evidence, programs, interactions, messages, agreements, benefits] =
      await Promise.all([
        this.db.from("partnership_prospects").select("*"),
        this.db.from("research_evidence").select("prospect_id"),
        this.db.from("partner_programs").select("*"),
        this.db.from("partnership_interactions").select("prospect_id, occurred_at"),
        this.db
          .from("outreach_messages")
          .select("id, prospect_id, status, purpose")
          .in("status", ["draft", "approved"]),
        this.db.from("partner_agreements").select("prospect_id, status, expires_on"),
        this.db.from("member_benefits").select("prospect_id, status").eq("status", "active"),
      ]);
    const rows = ok(prospects);
    const owners = await this.people(rows.map((r) => r.owner_id));
    const evidenceCount = new Map<string, number>();
    for (const e of ok(evidence))
      evidenceCount.set(e.prospect_id, (evidenceCount.get(e.prospect_id) ?? 0) + 1);
    const programMap = new Map(ok(programs).map((p) => [p.prospect_id, toProgram(p)]));
    const last = new Map<string, string>();
    for (const i of ok(interactions))
      if ((last.get(i.prospect_id) ?? "") < i.occurred_at) last.set(i.prospect_id, i.occurred_at);
    const open = new Map(ok(messages).map((m) => [m.prospect_id, m]));
    const signed = new Set(
      ok(agreements)
        .filter((a) => a.status === "signed" && (!a.expires_on || a.expires_on >= today))
        .map((a) => a.prospect_id),
    );
    const benefitCount = new Map<string, number>();
    for (const b of ok(benefits))
      benefitCount.set(b.prospect_id, (benefitCount.get(b.prospect_id) ?? 0) + 1);
    return rows.map((r) => {
      const m = open.get(r.id);
      return {
        ...toProspect(r),
        evidenceCount: evidenceCount.get(r.id) ?? 0,
        program: programMap.get(r.id) ?? null,
        owner: r.owner_id ? (owners.get(r.owner_id) ?? null) : null,
        lastInteractionAt: last.get(r.id) ?? null,
        openMessage: m
          ? {
              id: m.id,
              status: m.status as OutreachMessage["status"],
              purpose: m.purpose as OutreachMessage["purpose"],
            }
          : null,
        signedAgreement: signed.has(r.id),
        activeBenefits: benefitCount.get(r.id) ?? 0,
      };
    });
  }

  async detail(prospectId: UUID): Promise<CommercialDetail> {
    const [evidence, program, terms, agreements, benefits, messages, intros, senders, prospect] =
      await Promise.all([
        this.db
          .from("research_evidence")
          .select("*")
          .eq("prospect_id", prospectId)
          .order("created_at", { ascending: false }),
        this.db.from("partner_programs").select("*").eq("prospect_id", prospectId).maybeSingle(),
        this.db
          .from("partner_terms")
          .select("*")
          .eq("prospect_id", prospectId)
          .order("version", { ascending: false }),
        this.db.from("partner_agreements").select("*").eq("prospect_id", prospectId),
        this.db.from("member_benefits").select("*").eq("prospect_id", prospectId),
        this.db
          .from("outreach_messages")
          .select("*")
          .eq("prospect_id", prospectId)
          .order("created_at", { ascending: false }),
        this.db.from("referral_introductions").select("*").eq("prospect_id", prospectId),
        this.db.from("sender_identities").select("*").order("created_at"),
        this.db.from("partnership_prospects").select("*").eq("id", prospectId).single(),
      ]);
    if (program.error) fail(program.error);
    const p = ok(prospect);
    const suppressed = ok(
      await this.db
        .from("outreach_suppressions")
        .select("*")
        .or(
          [
            `and(kind.eq.organization,value.ilike.${JSON.stringify(p.organization)})`,
            ...(p.contact_email
              ? [
                  `and(kind.eq.email,value.ilike.${JSON.stringify(p.contact_email)})`,
                  `and(kind.eq.domain,value.ilike.${JSON.stringify(p.contact_email.split("@")[1] ?? "")})`,
                ]
              : []),
          ].join(","),
        ),
    );
    return {
      evidence: ok(evidence).map(toEvidence),
      program: program.data ? toProgram(program.data) : null,
      terms: ok(terms).map(toTerms),
      agreements: await this.agreementRows(ok(agreements)),
      benefits: ok(benefits).map(toBenefit),
      messages: await this.outreachRows(ok(messages)),
      introductions: ok(intros).map(toIntroduction),
      senders: ok(senders).map(toSender),
      suppressedReason: suppressed[0]?.reason ?? null,
    };
  }

  async weights() {
    const { data, error } = await this.db
      .from("app_settings")
      .select("value")
      .eq("key", "opportunity_weights")
      .maybeSingle();
    if (error) fail(error);
    return normalizeWeights((data?.value ?? {}) as Partial<OpportunityWeights>);
  }

  async setWeights(weights: OpportunityWeights) {
    await this.setting("opportunity_weights", normalizeWeights(weights) as unknown as Json);
  }

  async addEvidence(input: EvidenceInput) {
    const { error } = await this.db.from("research_evidence").insert({
      prospect_id: input.prospectId,
      claim: input.claim,
      source_url: input.sourceUrl,
      basis: input.basis,
      retrieved_on: input.retrievedOn,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async removeEvidence(id: UUID) {
    const { error } = await this.db.from("research_evidence").delete().eq("id", id);
    if (error) fail(error);
  }

  async saveProgram(input: ProgramInput) {
    const { error } = await this.db.from("partner_programs").upsert(programRow(input));
    if (error) fail(error);
  }

  async setScores(prospectId: UUID, scores: OpportunityScores) {
    const { error } = await this.db
      .from("partnership_prospects")
      .update({ scores: scores as unknown as Json })
      .eq("id", prospectId);
    if (error) fail(error);
  }

  async outreachDesk(): Promise<OutreachDesk> {
    const [authorized, days, messages, senders, suppressions, decisions] = await Promise.all([
      this.db.rpc("outreach_authorized"),
      this.db
        .from("app_settings")
        .select("value")
        .eq("key", "outreach_follow_up_days")
        .maybeSingle(),
      this.db.from("outreach_messages").select("*").order("created_at", { ascending: false }),
      this.db.from("sender_identities").select("*").order("created_at"),
      this.db.from("outreach_suppressions").select("*").order("created_at", { ascending: false }),
      this.db
        .from("outreach_policy_decisions")
        .select("*")
        .order("decided_at", { ascending: false }),
    ]);
    const policyRows = ok(decisions);
    const followUpDays = Number(days.data?.value ?? 5) || 5;
    const rows = ok(messages);
    const cutoff = new Date(Date.now() - followUpDays * 86_400_000).toISOString();
    const lastSent = new Map<string, string>();
    for (const m of rows)
      if (m.status === "sent" && m.sent_at && (lastSent.get(m.prospect_id) ?? "") < m.sent_at)
        lastSent.set(m.prospect_id, m.sent_at);
    const open = new Set(
      rows.filter((m) => m.status === "draft" || m.status === "approved").map((m) => m.prospect_id),
    );
    const orgs = await this.organizations([...lastSent.keys()]);
    return {
      authorized: Boolean(authorized.data),
      policy: {
        founderLedActive: policyRows[0]?.decision === "adopted",
        decisions: policyRows.map((d) => ({
          decision: d.decision as "adopted" | "withdrawn",
          note: d.note,
          decidedAt: d.decided_at,
          decidedBy: d.decided_by,
        })),
      },
      followUpDays,
      messages: await this.outreachRows(rows),
      senders: ok(senders).map(toSender),
      suppressions: ok(suppressions).map(toSuppression),
      followUpsDue: [...lastSent]
        .filter(([id, at]) => {
          const p = orgs.get(id);
          return (
            at < cutoff &&
            !open.has(id) &&
            p &&
            ["contacted", "outreach_prepared"].includes(p.stage)
          );
        })
        .map(([id, at]) => ({
          prospectId: id,
          organization: orgs.get(id)!.organization,
          lastSentAt: at,
        })),
    };
  }

  async createSender(input: {
    displayName: string;
    title: string | null;
    email: string;
    postalAddress?: string | null;
  }) {
    const { error } = await this.db.from("sender_identities").insert({
      display_name: input.displayName,
      title: input.title,
      email: input.email,
      postal_address: input.postalAddress ?? null,
    });
    if (error) fail(error);
  }

  async decideSender(id: UUID, status: "approved" | "revoked") {
    const { error } = await this.db.from("sender_identities").update({ status }).eq("id", id);
    if (error) fail(error);
  }

  async addSuppression(input: SuppressionInput) {
    const { error } = await this.db
      .from("outreach_suppressions")
      .insert({ ...input, created_by: this.viewerId });
    if (error) fail(error);
  }

  async removeSuppression(id: UUID) {
    const { error } = await this.db.from("outreach_suppressions").delete().eq("id", id);
    if (error) fail(error);
  }

  async createMessage(input: OutreachInput) {
    const { error } = await this.db.from("outreach_messages").insert({
      prospect_id: input.prospectId,
      purpose: input.purpose,
      sender_id: input.senderId,
      recipient_email: input.recipientEmail,
      recipient_channel: input.recipientChannel,
      subject: input.subject,
      body: input.body,
      follow_up_due: input.followUpDue,
      draft_id: input.draftId,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async decideMessage({ messageId, decision, reason, evidence }: OutreachDecisionInput) {
    const { error } = await this.db
      .from("outreach_messages")
      .update({
        status: decision,
        ...(decision === "cancelled" ? { cancelled_reason: reason } : {}),
        ...(decision === "sent" && evidence ? { sent_evidence: evidence } : {}),
      })
      .eq("id", messageId);
    if (error) fail(error);
  }

  async authorizeFollowUp(messageId: UUID, note: string) {
    const { error } = await this.db.rpc("authorize_follow_up", {
      p_message: messageId,
      p_note: note,
    });
    if (error) fail(error);
  }

  async decideOutreachPolicy(decision: "adopted" | "withdrawn", note: string) {
    const { error } = await this.db.rpc("decide_outreach_policy", {
      p_decision: decision,
      p_note: note,
    });
    if (error) fail(error);
  }

  async founderAuthorizeMessage(messageId: UUID, version: string, note: string) {
    const { error } = await this.db.rpc("founder_authorize_message", {
      p_message: messageId,
      p_version: version,
      p_note: note,
    });
    if (error) fail(error);
  }

  async recordOptOut(prospectId: UUID, email: string, note: string | null) {
    const { error } = await this.db.rpc("staff_record_opt_out", {
      p_prospect: prospectId,
      p_email: email,
      p_note: note ?? "",
    });
    if (error) fail(error);
  }

  async setOutreachAuthorized(authorized: boolean) {
    await this.setting("outreach_authorized", authorized);
  }

  async terms(): Promise<TermsRow[]> {
    const rows = ok(
      await this.db.from("partner_terms").select("*").order("created_at", { ascending: false }),
    );
    const orgs = await this.organizations(rows.map((r) => r.prospect_id));
    return rows.map((r) => {
      const p = orgs.get(r.prospect_id);
      return {
        ...toTerms(r),
        organization: p?.organization ?? "",
        division: (p?.division ?? null) as TermsRow["division"],
        tier: (p?.tier ?? null) as TermsRow["tier"],
      };
    });
  }

  async proposeTerms(input: TermsInput) {
    const { error } = await this.db.from("partner_terms").insert({
      prospect_id: input.prospectId,
      version: 0, // assigned by the trigger
      origin: input.origin,
      status: input.status,
      commission: input.commission,
      member_benefits: input.memberBenefits,
      pricing: input.pricing,
      payment_terms: input.paymentTerms,
      cancellation: input.cancellation,
      exclusivity: input.exclusivity,
      marketing: input.marketing,
      data_handling: input.dataHandling,
      term_length: input.termLength,
      member_value: input.memberValue,
      member_value_note: input.memberValueNote,
      notes: input.notes,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async decideTerms(id: UUID, decision: "proposed" | "accepted" | "rejected") {
    const { error } = await this.db.from("partner_terms").update({ status: decision }).eq("id", id);
    if (error) fail(error);
  }

  async agreements(): Promise<AgreementRow[]> {
    return this.agreementRows(
      ok(
        await this.db
          .from("partner_agreements")
          .select("*")
          .order("created_at", { ascending: false }),
      ),
    );
  }

  async createAgreement(input: AgreementInput) {
    const { error } = await this.db.from("partner_agreements").insert({
      prospect_id: input.prospectId,
      kind: input.kind,
      title: input.title,
      effective_on: input.effectiveOn,
      expires_on: input.expiresOn,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async transitionAgreement(input: AgreementTransitionInput) {
    const { error } = await this.db
      .from("partner_agreements")
      .update({
        status: input.to,
        ...(input.legalReviewNote ? { legal_review_note: input.legalReviewNote } : {}),
        ...(input.to === "signed"
          ? {
              reference: input.reference,
              signed_on: input.signedOn,
              counterparty_signatory: input.counterpartySignatory,
            }
          : {}),
        ...(input.to === "terminated" ? { terminated_reason: input.terminatedReason } : {}),
      })
      .eq("id", input.agreementId);
    if (error) fail(error);
  }

  async benefits(): Promise<BenefitRow[]> {
    const [rows, agreements] = await Promise.all([
      this.db.from("member_benefits").select("*").order("created_at", { ascending: false }),
      this.db.from("partner_agreements").select("id, status"),
    ]);
    const list = ok(rows);
    const orgs = await this.organizations(list.map((r) => r.prospect_id));
    const status = new Map(ok(agreements).map((a) => [a.id, a.status]));
    return list.map((r) => {
      const p = orgs.get(r.prospect_id);
      return {
        ...toBenefit(r),
        organization: p?.organization ?? "",
        division: (p?.division ?? null) as BenefitRow["division"],
        agreementStatus: r.agreement_id
          ? ((status.get(r.agreement_id) ?? null) as BenefitRow["agreementStatus"])
          : null,
      };
    });
  }

  async createBenefit(input: BenefitInput) {
    const { error } = await this.db.from("member_benefits").insert({
      prospect_id: input.prospectId,
      title: input.title,
      description: input.description,
      eligibility: input.eligibility,
      restrictions: input.restrictions,
      valid_from: input.validFrom,
      valid_until: input.validUntil,
      availability_dependent: input.availabilityDependent,
      confirmation_required: input.confirmationRequired,
      redemption_instructions: input.redemptionInstructions,
      evidence_ref: input.evidenceRef,
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async setBenefitStatus(id: UUID, status: MemberBenefit["status"], agreementId: UUID | null) {
    const { error } = await this.db
      .from("member_benefits")
      .update({ status, ...(agreementId ? { agreement_id: agreementId } : {}) })
      .eq("id", id);
    if (error) fail(error);
  }

  async introductions(): Promise<IntroductionRow[]> {
    const rows = ok(
      await this.db
        .from("referral_introductions")
        .select("*")
        .order("introduced_on", { ascending: false }),
    );
    const orgs = await this.organizations(rows.map((r) => r.prospect_id));
    return rows.map((r) => ({
      ...toIntroduction(r),
      organization: orgs.get(r.prospect_id)?.organization ?? "",
    }));
  }

  async recordIntroduction(prospectId: UUID, note: string | null, applicationId: UUID | null) {
    const { error } = await this.db.from("referral_introductions").insert({
      prospect_id: prospectId,
      note,
      application_id: applicationId,
      status: applicationId ? "applied" : "introduced",
      created_by: this.viewerId,
    });
    if (error) fail(error);
  }

  async setIntroductionStatus(id: UUID, status: ReferralIntroduction["status"]) {
    const row = ok(await this.db.from("referral_introductions").select("*").eq("id", id).single());
    const { data: signed } = await this.db
      .from("partner_agreements")
      .select("id, expires_on")
      .eq("prospect_id", row.prospect_id)
      .eq("kind", "referral")
      .eq("status", "signed");
    const today = new Date().toISOString().slice(0, 10);
    const current = (signed ?? []).some((a) => !a.expires_on || a.expires_on >= today);
    const { error } = await this.db
      .from("referral_introductions")
      .update({ status, compensation_due: status === "member" && current })
      .eq("id", id);
    if (error) fail(error);
  }
}

export class SupabaseMemberBenefits implements MemberBenefitsRepository {
  constructor(private db: BiluxrSupabase) {}

  async mine(): Promise<MyBenefit[]> {
    return ok(await this.db.rpc("my_benefits")).map((r) => ({
      id: r.id,
      partner: r.partner,
      division: r.division as MyBenefit["division"],
      title: r.title,
      description: r.description,
      restrictions: r.restrictions,
      validUntil: r.valid_until,
      availabilityDependent: r.availability_dependent,
      confirmationRequired: r.confirmation_required,
      redemptionInstructions: r.redemption_instructions,
      verifiedAt: r.verified_at,
    }));
  }
}
