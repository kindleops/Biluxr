import "server-only";
import { canTransitionAgreement, normalizeWeights } from "@/lib/domain/commercial";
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
  OpportunityScores,
  OpportunityWeights,
  ReferralIntroduction,
  UUID,
} from "@/lib/domain/types";
import { SCORE_CRITERIA, STAFF_ROLES } from "@/lib/domain/types";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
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
import { demoStore, summary } from "../repository";
import { messageVersion } from "@/lib/outreach/founder-led";
import { checkBatchRules } from "./launch";

const newId = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const today = () => nowIso().slice(0, 10);

/** Mirrors the Phase III triggers: evidence, approvals, authorization, signature. */
export class DemoCommercialOps implements CommercialOpsRepository {
  private s = demoStore();
  private role: string;

  constructor(private viewerId: UUID) {
    const me = this.s.profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
    this.role = me.role;
  }

  private get isAdmin() {
    return this.role === "admin";
  }

  private get founderLedActive() {
    return this.s.commercialSettings.policyDecisions?.at(-1)?.decision === "adopted";
  }

  private person(id: UUID | null) {
    const p = id ? this.s.profiles.find((x) => x.id === id) : null;
    return p ? summary(p) : null;
  }

  private prospect(id: UUID) {
    const p = this.s.prospects.find((x) => x.id === id);
    if (!p) throw new NotFoundError("Relationship not found");
    return p;
  }

  private signedAgreement(prospectId: UUID, kind?: string) {
    return this.s.agreements.some(
      (a) =>
        a.prospectId === prospectId &&
        a.status === "signed" &&
        (!kind || a.kind === kind) &&
        (!a.expiresOn || a.expiresOn >= today()),
    );
  }

  private outreachRow(m: (typeof this.s.outreach)[number]): OutreachRow {
    return {
      ...m,
      organization: this.prospect(m.prospectId).organization,
      sender: this.s.senders.find((x) => x.id === m.senderId) ?? null,
      author: this.person(m.createdBy),
      approver: this.person(m.approvedBy),
    };
  }

  private agreementRow(a: (typeof this.s.agreements)[number]): AgreementRow {
    return {
      ...a,
      organization: this.prospect(a.prospectId).organization,
      authorizer: this.person(a.authorizedBy),
    };
  }

  private suppressed(prospectId: UUID, email: string | null): string | null {
    const org = this.prospect(prospectId).organization.toLowerCase();
    const e = email?.toLowerCase() ?? null;
    const hit = this.s.suppressions.find(
      (x) =>
        (x.kind === "email" && e && x.value.toLowerCase() === e) ||
        (x.kind === "domain" && e && x.value.toLowerCase() === e.split("@")[1]) ||
        (x.kind === "organization" && x.value.toLowerCase() === org),
    );
    return hit?.reason ?? null;
  }

  async portfolio(): Promise<PortfolioRow[]> {
    return this.s.prospects.map((p) => {
      const open = this.s.outreach.find(
        (m) => m.prospectId === p.id && (m.status === "draft" || m.status === "approved"),
      );
      return {
        ...p,
        evidenceCount: this.s.evidence.filter((e) => e.prospectId === p.id).length,
        program: this.s.programs.find((x) => x.prospectId === p.id) ?? null,
        owner: this.person(p.ownerId),
        lastInteractionAt:
          this.s.interactions
            .filter((i) => i.prospectId === p.id)
            .map((i) => i.occurredAt)
            .sort()
            .at(-1) ?? null,
        openMessage: open ? { id: open.id, status: open.status, purpose: open.purpose } : null,
        signedAgreement: this.signedAgreement(p.id),
        activeBenefits: this.s.benefits.filter(
          (b) => b.prospectId === p.id && b.status === "active",
        ).length,
      };
    });
  }

  async detail(prospectId: UUID): Promise<CommercialDetail> {
    const p = this.prospect(prospectId);
    return {
      evidence: this.s.evidence
        .filter((e) => e.prospectId === p.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      program: this.s.programs.find((x) => x.prospectId === p.id) ?? null,
      terms: this.s.terms
        .filter((t) => t.prospectId === p.id)
        .sort((a, b) => b.version - a.version),
      agreements: this.s.agreements
        .filter((a) => a.prospectId === p.id)
        .map((a) => this.agreementRow(a)),
      benefits: this.s.benefits.filter((b) => b.prospectId === p.id),
      messages: this.s.outreach
        .filter((m) => m.prospectId === p.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((m) => this.outreachRow(m)),
      introductions: this.s.introductions.filter((i) => i.prospectId === p.id),
      senders: this.s.senders,
      suppressedReason: this.suppressed(p.id, p.contactEmail),
    };
  }

  async weights() {
    return { ...this.s.commercialSettings.weights };
  }

  async setWeights(weights: OpportunityWeights) {
    if (!this.isAdmin) throw new ForbiddenError("Only an administrator can change the weights.");
    this.s.commercialSettings.weights = normalizeWeights(weights);
  }

  async addEvidence(input: EvidenceInput) {
    this.prospect(input.prospectId);
    this.s.evidence.push({ id: newId(), ...input, createdAt: nowIso() });
  }

  async removeEvidence(id: UUID) {
    this.s.evidence = this.s.evidence.filter((e) => e.id !== id);
  }

  async saveProgram(input: ProgramInput) {
    this.prospect(input.prospectId);
    const i = this.s.programs.findIndex((x) => x.prospectId === input.prospectId);
    if (i >= 0) this.s.programs[i] = input;
    else this.s.programs.push(input);
  }

  async setScores(prospectId: UUID, scores: OpportunityScores) {
    const p = this.prospect(prospectId);
    for (const [k, v] of Object.entries(scores))
      if (!SCORE_CRITERIA.includes(k as never) || !v || v.value < 0 || v.value > 5)
        throw new DomainError("Scores must be 0 to 5 for the seven criteria.");
    p.scores = scores;
    p.updatedAt = nowIso();
  }

  async outreachDesk(): Promise<OutreachDesk> {
    const days = this.s.commercialSettings.followUpDays;
    const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
    const lastSent = new Map<UUID, string>();
    for (const m of this.s.outreach)
      if (m.status === "sent" && m.sentAt && (lastSent.get(m.prospectId) ?? "") < m.sentAt)
        lastSent.set(m.prospectId, m.sentAt);
    const open = new Set(
      this.s.outreach
        .filter((m) => m.status === "draft" || m.status === "approved")
        .map((m) => m.prospectId),
    );
    const live = new Set(["contacted", "outreach_prepared"]);
    return {
      authorized: this.s.commercialSettings.outreachAuthorized,
      policy: {
        founderLedActive: this.founderLedActive,
        decisions: [...(this.s.commercialSettings.policyDecisions ?? [])].reverse(),
      },
      followUpDays: days,
      messages: [...this.s.outreach]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((m) => this.outreachRow(m)),
      senders: this.s.senders,
      suppressions: this.s.suppressions,
      followUpsDue: [...lastSent]
        .filter(([id, at]) => {
          const p = this.prospect(id);
          return at < cutoff && !open.has(id) && live.has(p.stage) && !this.suppressed(id, null);
        })
        .map(([id, at]) => ({
          prospectId: id,
          organization: this.prospect(id).organization,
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
    if (this.s.senders.some((x) => x.email.toLowerCase() === input.email.toLowerCase()))
      throw new DomainError("That address is already a sender identity.");
    this.s.senders.push({
      id: newId(),
      ...input,
      postalAddress: input.postalAddress ?? null,
      status: "pending",
      approvedAt: null,
    });
  }

  async decideSender(id: UUID, status: "approved" | "revoked") {
    const x = this.s.senders.find((s) => s.id === id);
    if (!x) throw new NotFoundError("Sender not found");
    if (status === "approved" && !this.isAdmin)
      throw new ForbiddenError("Only an administrator can approve a sender identity.");
    x.status = status;
    if (status === "approved") x.approvedAt = nowIso();
  }

  async addSuppression(input: SuppressionInput) {
    if (
      this.s.suppressions.some(
        (x) => x.kind === input.kind && x.value.toLowerCase() === input.value.toLowerCase(),
      )
    )
      throw new DomainError("Already suppressed.");
    this.s.suppressions.push({ id: newId(), ...input, createdAt: nowIso() });
  }

  async removeSuppression(id: UUID) {
    this.s.suppressions = this.s.suppressions.filter((x) => x.id !== id);
  }

  async createMessage(input: OutreachInput) {
    this.prospect(input.prospectId);
    if (
      this.s.outreach.some(
        (m) =>
          m.prospectId === input.prospectId && (m.status === "draft" || m.status === "approved"),
      )
    )
      throw new DomainError("This relationship already has an open message.");
    this.s.outreach.push({
      id: newId(),
      ...input,
      status: "draft",
      approvedBy: null,
      approvedAt: null,
      sentAt: null,
      sentBy: null,
      cancelledReason: null,
      createdBy: this.viewerId,
      createdAt: nowIso(),
    });
  }

  async decideMessage({ messageId, decision, reason, evidence }: OutreachDecisionInput) {
    const m = this.s.outreach.find((x) => x.id === messageId);
    if (!m) throw new NotFoundError("Message not found");
    if (m.status === "sent" || m.status === "cancelled")
      throw new DomainError("This message is closed.");
    if (decision === "sent" && m.approvalPath === "founder_led") {
      // Mirrors the Phase VII trigger: the founder records it, with evidence.
      if (m.status !== "approved") throw new DomainError("Only an approved message can be sent.");
      if (!this.founderLedActive)
        throw new DomainError(
          "The founder-led policy was withdrawn; this message needs a second person.",
        );
      if (m.approvedBy !== this.viewerId)
        throw new ForbiddenError("The founder who authorized it records it as sent.");
      if (!evidence || evidence.trim().length < 3)
        throw new DomainError("Record evidence of the send (for example the sent-mail reference).");
      const sup = this.suppressed(m.prospectId, m.recipientEmail);
      if (sup) throw new DomainError(`This recipient is suppressed (${sup}).`);
      m.status = "sent";
      m.sentAt = nowIso();
      m.sentBy = this.viewerId;
      m.sentEvidence = evidence.trim();
      this.s.interactions.push({
        id: newId(),
        prospectId: m.prospectId,
        kind: "email_logged",
        summary: `Sent: ${m.subject}`,
        occurredAt: m.sentAt,
        actorId: this.viewerId,
      });
      return;
    }
    if (decision === "approved") {
      if (m.status !== "draft") throw new DomainError("Only a draft can be approved.");
      checkBatchRules(m, "approved", this.s.commercialSettings.outreachAuthorized);
      const sender = this.s.senders.find((x) => x.id === m.senderId);
      if (!sender || sender.status !== "approved")
        throw new DomainError("Choose an approved sender identity.");
      const sup = this.suppressed(m.prospectId, m.recipientEmail);
      if (sup) throw new DomainError(`This recipient is suppressed (${sup}).`);
      // No administrator exemption: the drafter never approves their own message.
      if (m.createdBy === this.viewerId)
        throw new ForbiddenError("A second person approves outreach.");
      if (
        m.purpose === "introduction" &&
        this.s.outreach.some(
          (x) =>
            x.id !== m.id &&
            x.prospectId === m.prospectId &&
            x.purpose === "introduction" &&
            (x.status === "approved" || x.status === "sent"),
        )
      )
        throw new DomainError("This relationship has already received an introduction.");
      if (m.purpose === "follow_up") {
        const last = this.s.outreach
          .filter((x) => x.prospectId === m.prospectId && x.status === "sent" && x.sentAt)
          .map((x) => x.sentAt!)
          .sort()
          .at(-1);
        if (!last) throw new DomainError("A follow-up needs an earlier message.");
        const days = this.s.commercialSettings.followUpDays;
        if (Date.parse(last) > Date.now() - days * 86_400_000)
          throw new DomainError(`A follow-up waits ${days} days after the last message.`);
      }
      m.status = "approved";
      m.approvedBy = this.viewerId;
      m.approvedAt = nowIso();
    } else if (decision === "sent") {
      if (m.status !== "approved") throw new DomainError("Only an approved message can be sent.");
      if (m.purpose === "follow_up") {
        if (!m.followUpAuthorizedAt)
          throw new DomainError("The founder has not authorized this follow-up.");
      } else checkBatchRules(m, "sent", this.s.commercialSettings.outreachAuthorized);
      const sup = this.suppressed(m.prospectId, m.recipientEmail);
      if (sup) throw new DomainError(`This recipient is suppressed (${sup}).`);
      m.status = "sent";
      m.sentAt = nowIso();
      m.sentBy = this.viewerId;
      m.sentEvidence = evidence ?? null;
      this.s.interactions.push({
        id: newId(),
        prospectId: m.prospectId,
        kind: "email_logged",
        summary: `Sent: ${m.subject}`,
        occurredAt: m.sentAt,
        actorId: this.viewerId,
      });
    } else {
      if (!reason) throw new DomainError("Cancelling needs a reason.");
      m.status = "cancelled";
      m.cancelledReason = reason;
    }
  }

  async authorizeFollowUp(messageId: UUID, note: string) {
    if (!this.isAdmin)
      throw new ForbiddenError("Only the founder (an administrator) authorizes a follow-up.");
    if (!note.trim()) throw new DomainError("Authorizing a follow-up needs a note.");
    const m = this.s.outreach.find((x) => x.id === messageId);
    if (!m) throw new NotFoundError("Message not found");
    if (m.purpose !== "follow_up")
      throw new DomainError("Only a follow-up is authorized this way.");
    if (m.status !== "approved")
      throw new DomainError("A second person approves the follow-up first.");
    if (m.followUpAuthorizedAt) throw new DomainError("This follow-up is already authorized.");
    m.followUpAuthorizedAt = nowIso();
    m.followUpAuthorizedBy = this.viewerId;
  }

  async decideOutreachPolicy(decision: "adopted" | "withdrawn", note: string) {
    if (!this.isAdmin)
      throw new ForbiddenError("Only the founder (an administrator) decides the outreach policy.");
    if (note.trim().length < 10) throw new DomainError("Record what you decide, in a sentence.");
    if ((decision === "adopted") === this.founderLedActive)
      throw new DomainError(`The policy is already ${decision}.`);
    // Demo mode has no sign-in timestamps; the database also requires a sign-in within 15 minutes.
    const list = (this.s.commercialSettings.policyDecisions ??= []);
    list.push({ decision, note: note.trim(), decidedAt: nowIso(), decidedBy: this.viewerId });
  }

  async founderAuthorizeMessage(messageId: UUID, version: string, note: string) {
    if (!this.isAdmin)
      throw new ForbiddenError("Only the founder (an administrator) uses the founder-led route.");
    if (!this.founderLedActive)
      throw new ForbiddenError(
        "The founder-led policy has not been adopted; a second person approves outreach.",
      );
    const m = this.s.outreach.find((x) => x.id === messageId);
    if (!m) throw new NotFoundError("Message not found");
    if (m.status !== "draft") throw new DomainError("Only a draft can be authorized.");
    if (m.createdBy !== this.viewerId)
      throw new ForbiddenError(
        "The founder-led route covers only messages the founder drafted or imported.",
      );
    if (m.purpose !== "introduction" && m.purpose !== "meeting_request")
      throw new DomainError(
        "The founder-led route covers introductions and meeting requests only.",
      );
    if (!note.trim() || note.trim().length < 3) throw new DomainError("Say what you authorize.");
    if (version !== messageVersion(m.subject, m.body))
      throw new DomainError("The message changed since you read it; read the current version.");
    const sender = this.s.senders.find((x) => x.id === m.senderId);
    if (!sender || sender.status !== "approved")
      throw new DomainError("Choose an approved sender identity.");
    if (/\{\{/.test(m.subject) || /\{\{/.test(m.body))
      throw new DomainError("Resolve the sender placeholders before approving.");
    if (!/(rather not hear|unsubscribe|opt out|not write again)/i.test(m.body))
      throw new DomainError("This message needs an opt-out line.");
    if (!sender.postalAddress || !m.body.includes(sender.postalAddress.trim()))
      throw new DomainError("The sender's postal address must appear in the message.");
    const sup = this.suppressed(m.prospectId, m.recipientEmail);
    if (sup) throw new DomainError(`This recipient is suppressed (${sup}).`);
    m.status = "approved";
    m.approvalPath = "founder_led";
    m.founderVersion = version;
    m.founderAuthorizationNote = note.trim();
    m.approvedBy = this.viewerId;
    m.approvedAt = nowIso();
  }

  async recordOptOut(prospectId: UUID, email: string, note: string | null) {
    this.prospect(prospectId);
    const value = email.toLowerCase();
    if (!this.s.suppressions.some((x) => x.kind === "email" && x.value === value))
      this.s.suppressions.push({
        id: newId(),
        kind: "email",
        value,
        reason: "opt_out",
        note,
        createdAt: nowIso(),
      });
    for (const m of this.s.outreach)
      if (m.prospectId === prospectId && (m.status === "draft" || m.status === "approved")) {
        m.status = "cancelled";
        m.cancelledReason = "Recipient opted out";
      }
    this.s.interactions.push({
      id: newId(),
      prospectId,
      kind: "note",
      summary: `Opted out of further outreach: ${value}`,
      occurredAt: nowIso(),
      actorId: this.viewerId,
    });
  }

  async setOutreachAuthorized(authorized: boolean) {
    if (!this.isAdmin) throw new ForbiddenError("Only an administrator can authorize outreach.");
    this.s.commercialSettings.outreachAuthorized = authorized;
  }

  async terms(): Promise<TermsRow[]> {
    return this.s.terms
      .map((t) => {
        const p = this.prospect(t.prospectId);
        return { ...t, organization: p.organization, division: p.division, tier: p.tier };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async proposeTerms(input: TermsInput) {
    this.prospect(input.prospectId);
    const mine = this.s.terms.filter((t) => t.prospectId === input.prospectId);
    for (const t of mine)
      if (t.status === "draft" || t.status === "proposed" || t.status === "countered")
        t.status = "superseded";
    this.s.terms.push({
      id: newId(),
      ...input,
      version: Math.max(0, ...mine.map((t) => t.version)) + 1,
      decidedAt: null,
      createdAt: nowIso(),
    });
  }

  async decideTerms(id: UUID, decision: "proposed" | "accepted" | "rejected") {
    const t = this.s.terms.find((x) => x.id === id);
    if (!t) throw new NotFoundError("Terms not found");
    if (["accepted", "rejected", "superseded"].includes(t.status))
      throw new DomainError("These terms have already been decided.");
    t.status = decision;
    if (decision !== "proposed") t.decidedAt = nowIso();
  }

  async agreements(): Promise<AgreementRow[]> {
    return this.s.agreements
      .map((a) => this.agreementRow(a))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createAgreement(input: AgreementInput) {
    this.prospect(input.prospectId);
    this.s.agreements.push({
      id: newId(),
      ...input,
      status: "draft",
      reference: null,
      legalReviewNote: null,
      signedOn: null,
      counterpartySignatory: null,
      authorizedBy: null,
      authorizedAt: null,
      terminatedReason: null,
      createdAt: nowIso(),
      createdBy: this.viewerId,
    });
  }

  async transitionAgreement(input: AgreementTransitionInput) {
    const a = this.s.agreements.find((x) => x.id === input.agreementId);
    if (!a) throw new NotFoundError("Agreement not found");
    if (!canTransitionAgreement(a.status, input.to))
      throw new DomainError(`Agreement cannot move from ${a.status} to ${input.to}.`);
    const legal = input.legalReviewNote ?? a.legalReviewNote;
    if (input.to === "ready_for_signature" && !legal)
      throw new DomainError("Record the legal review before signature.");
    if (input.to === "signed") {
      if (!this.isAdmin)
        throw new ForbiddenError("Only an administrator can authorize a signature.");
      if (!input.reference || !input.signedOn || !input.counterpartySignatory)
        throw new DomainError(
          "Signed needs the reference, the signing date and the counterparty signatory.",
        );
      a.reference = input.reference;
      a.signedOn = input.signedOn;
      a.counterpartySignatory = input.counterpartySignatory;
      a.authorizedBy = this.viewerId;
      a.authorizedAt = nowIso();
    }
    if (input.to === "terminated") {
      if (!input.terminatedReason) throw new DomainError("Terminating needs a reason.");
      a.terminatedReason = input.terminatedReason;
    }
    a.legalReviewNote = legal;
    a.status = input.to;
  }

  async benefits(): Promise<BenefitRow[]> {
    return this.s.benefits.map((b) => {
      const p = this.prospect(b.prospectId);
      return {
        ...b,
        organization: p.organization,
        division: p.division,
        agreementStatus: this.s.agreements.find((a) => a.id === b.agreementId)?.status ?? null,
      };
    });
  }

  async createBenefit(input: BenefitInput) {
    this.prospect(input.prospectId);
    this.s.benefits.push({
      id: newId(),
      ...input,
      agreementId: null,
      status: "draft",
      createdAt: nowIso(),
    });
  }

  async setBenefitStatus(id: UUID, status: MemberBenefit["status"], agreementId: UUID | null) {
    const b = this.s.benefits.find((x) => x.id === id);
    if (!b) throw new NotFoundError("Benefit not found");
    const agreement = agreementId ?? b.agreementId;
    if (status === "active" && b.status !== "active") {
      const a = this.s.agreements.find((x) => x.id === agreement);
      if (
        !a ||
        a.prospectId !== b.prospectId ||
        a.status !== "signed" ||
        (a.expiresOn && a.expiresOn < today())
      )
        throw new DomainError(
          "A benefit becomes active only under a signed, current agreement with that partner.",
        );
      if (b.validUntil && b.validUntil < today())
        throw new DomainError("This benefit has already expired.");
      if (!b.evidenceRef?.trim())
        throw new DomainError(
          "A benefit becomes active only with evidence: the agreement clause or written confirmation.",
        );
      if (!b.redemptionInstructions?.trim())
        throw new DomainError("Tell members how to redeem the benefit before it goes live.");
      b.verifiedAt = nowIso();
    }
    b.agreementId = agreement;
    b.status = status;
  }

  async introductions(): Promise<IntroductionRow[]> {
    return this.s.introductions.map((i) => ({
      ...i,
      organization: this.prospect(i.prospectId).organization,
    }));
  }

  async recordIntroduction(prospectId: UUID, note: string | null, applicationId: UUID | null) {
    const p = this.prospect(prospectId);
    if (p.kind !== "referral")
      throw new DomainError("Introductions belong to referral relationships.");
    this.s.introductions.push({
      id: newId(),
      prospectId,
      applicationId,
      note,
      status: applicationId ? "applied" : "introduced",
      introducedOn: today(),
      compensationDue: false,
      createdAt: nowIso(),
    });
  }

  async setIntroductionStatus(id: UUID, status: ReferralIntroduction["status"]) {
    const i = this.s.introductions.find((x) => x.id === id);
    if (!i) throw new NotFoundError("Introduction not found");
    i.status = status;
    // Compensation is due only for a member, under a signed referral agreement.
    i.compensationDue = status === "member" && this.signedAgreement(i.prospectId, "referral");
  }
}

export class DemoMemberBenefits implements MemberBenefitsRepository {
  private s = demoStore();
  constructor(private viewerId: UUID) {}

  async mine() {
    const t = today();
    const membership = this.s.memberships.find(
      (m) => m.memberId === this.viewerId && m.status === "active",
    );
    if (!membership) return [];
    const tier = this.s.tiers.find((x) => x.id === membership.tierId)?.slug;
    return this.s.benefits
      .filter((b) => {
        const a = this.s.agreements.find((x) => x.id === b.agreementId);
        return (
          b.status === "active" &&
          a?.status === "signed" &&
          (!a.expiresOn || a.expiresOn >= t) &&
          (!b.validFrom || b.validFrom <= t) &&
          (!b.validUntil || b.validUntil >= t) &&
          (b.eligibility.length === 0 || (tier && b.eligibility.includes(tier)))
        );
      })
      .map((b) => {
        const p = this.s.prospects.find((x) => x.id === b.prospectId)!;
        return {
          id: b.id,
          partner: p.organization,
          division: p.division,
          title: b.title,
          description: b.description,
          restrictions: b.restrictions,
          validUntil: b.validUntil,
          availabilityDependent: b.availabilityDependent,
          confirmationRequired: b.confirmationRequired,
          redemptionInstructions: b.redemptionInstructions ?? null,
          verifiedAt: b.verifiedAt ?? null,
        };
      })
      .sort((a, b) => a.partner.localeCompare(b.partner) || a.title.localeCompare(b.title));
  }
}
