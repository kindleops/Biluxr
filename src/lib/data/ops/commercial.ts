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
  PartnershipProspect,
  ReferralIntroduction,
  ResearchEvidence,
  SenderIdentity,
  UUID,
} from "@/lib/domain/types";
import type { PersonSummary } from "@/lib/data/repository";

/**
 * Partnership Command: research, scoring, outreach controls, negotiation,
 * agreements and the benefit registry. Every write is a record of something a
 * person did. Nothing here sends, signs or charges.
 */

export interface PortfolioRow extends PartnershipProspect {
  evidenceCount: number;
  program: PartnerProgram | null;
  owner: PersonSummary | null;
  lastInteractionAt: string | null;
  openMessage: Pick<OutreachMessage, "id" | "status" | "purpose"> | null;
  signedAgreement: boolean;
  activeBenefits: number;
}

export interface OutreachRow extends OutreachMessage {
  organization: string;
  sender: SenderIdentity | null;
  author: PersonSummary | null;
  approver: PersonSummary | null;
}

export interface OutreachPolicyState {
  /** True only after the founder adopted the founder-led policy (latest decision). */
  founderLedActive: boolean;
  decisions: {
    decision: "adopted" | "withdrawn";
    note: string;
    decidedAt: string;
    decidedBy: string | null;
  }[];
}

export interface OutreachDesk {
  authorized: boolean;
  policy: OutreachPolicyState;
  followUpDays: number;
  messages: OutreachRow[];
  senders: SenderIdentity[];
  suppressions: OutreachSuppression[];
  /** Relationships whose last sent message is old enough for a follow-up. */
  followUpsDue: { prospectId: UUID; organization: string; lastSentAt: string }[];
}

export interface TermsRow extends PartnerTerms {
  organization: string;
  division: PartnershipProspect["division"];
  tier: PartnershipProspect["tier"];
}

export interface AgreementRow extends PartnerAgreement {
  organization: string;
  authorizer: PersonSummary | null;
}

export interface BenefitRow extends MemberBenefit {
  organization: string;
  division: PartnershipProspect["division"];
  agreementStatus: PartnerAgreement["status"] | null;
}

export interface IntroductionRow extends ReferralIntroduction {
  organization: string;
}

export interface CommercialDetail {
  evidence: ResearchEvidence[];
  program: PartnerProgram | null;
  terms: PartnerTerms[];
  agreements: AgreementRow[];
  benefits: MemberBenefit[];
  messages: OutreachRow[];
  introductions: ReferralIntroduction[];
  senders: SenderIdentity[];
  suppressedReason: string | null;
}

export interface CommercialOpsRepository {
  portfolio(): Promise<PortfolioRow[]>;
  detail(prospectId: UUID): Promise<CommercialDetail>;
  weights(): Promise<OpportunityWeights>;
  setWeights(weights: OpportunityWeights): Promise<void>;

  addEvidence(input: EvidenceInput): Promise<void>;
  removeEvidence(id: UUID): Promise<void>;
  saveProgram(input: ProgramInput): Promise<void>;
  setScores(prospectId: UUID, scores: OpportunityScores): Promise<void>;

  outreachDesk(): Promise<OutreachDesk>;
  createSender(input: {
    displayName: string;
    title: string | null;
    email: string;
    postalAddress?: string | null;
  }): Promise<void>;
  decideSender(id: UUID, status: "approved" | "revoked"): Promise<void>;
  addSuppression(input: SuppressionInput): Promise<void>;
  removeSuppression(id: UUID): Promise<void>;
  createMessage(input: OutreachInput): Promise<void>;
  decideMessage(input: OutreachDecisionInput): Promise<void>;
  /** Founder only: authorize one approved follow-up (a separate permission from first outreach). */
  authorizeFollowUp(messageId: UUID, note: string): Promise<void>;
  recordOptOut(prospectId: UUID, email: string, note: string | null): Promise<void>;
  /** Phase VII, founder only: adopt or withdraw the founder-led route. */
  decideOutreachPolicy(decision: "adopted" | "withdrawn", note: string): Promise<void>;
  /** Phase VII, founder only: approve one of their own introductions for the exact version read. */
  founderAuthorizeMessage(messageId: UUID, version: string, note: string): Promise<void>;
  setOutreachAuthorized(authorized: boolean): Promise<void>;

  terms(): Promise<TermsRow[]>;
  proposeTerms(input: TermsInput): Promise<void>;
  decideTerms(id: UUID, decision: "proposed" | "accepted" | "rejected"): Promise<void>;

  agreements(): Promise<AgreementRow[]>;
  createAgreement(input: AgreementInput): Promise<void>;
  transitionAgreement(input: AgreementTransitionInput): Promise<void>;

  benefits(): Promise<BenefitRow[]>;
  createBenefit(input: BenefitInput): Promise<void>;
  setBenefitStatus(
    id: UUID,
    status: MemberBenefit["status"],
    agreementId: UUID | null,
  ): Promise<void>;

  introductions(): Promise<IntroductionRow[]>;
  recordIntroduction(
    prospectId: UUID,
    note: string | null,
    applicationId: UUID | null,
  ): Promise<void>;
  setIntroductionStatus(id: UUID, status: ReferralIntroduction["status"]): Promise<void>;
}

/** The member's own benefits: active, eligible, under a current agreement. */
export interface MemberBenefitsRepository {
  mine(): Promise<MyBenefit[]>;
}
