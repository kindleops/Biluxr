import type {
  AgreementKind,
  AgreementStatus,
  BenefitStatus,
  Division,
  OpportunityScores,
  OpportunityWeights,
  OutreachPurpose,
  OutreachStatus,
  PursueAt,
  RelationshipKind,
  RelationshipTier,
  ScoreCriterion,
  SuppressionReason,
  TermsStatus,
} from "./types";
import { SCORE_CRITERIA } from "./types";
import type { Tone } from "./network";

/**
 * Commercial rules shared by Command, the demo store and the database:
 * opportunity scoring, the agreement lifecycle (mirrors
 * `agreement_transition_allowed`) and the outreach frameworks.
 */

export const AGREEMENT_TRANSITIONS: Record<AgreementStatus, readonly AgreementStatus[]> = {
  draft: ["legal_review", "terminated"],
  legal_review: ["draft", "ready_for_signature", "terminated"],
  ready_for_signature: ["legal_review", "signed", "terminated"],
  signed: ["expired", "terminated"],
  expired: ["draft"],
  terminated: [],
};
export const canTransitionAgreement = (from: AgreementStatus, to: AgreementStatus) =>
  AGREEMENT_TRANSITIONS[from].includes(to);

/** The founding weights; administrators may change them in Command. */
export const DEFAULT_WEIGHTS: OpportunityWeights = {
  member_value: 25,
  commercial_accessibility: 20,
  brand_alignment: 15,
  coverage: 15,
  revenue_potential: 10,
  integration_feasibility: 10,
  operational_reliability: 5,
};

export const CRITERION_LABEL: Record<ScoreCriterion, string> = {
  member_value: "Member value",
  commercial_accessibility: "Commercial accessibility",
  brand_alignment: "Brand alignment",
  coverage: "Coverage",
  revenue_potential: "Revenue potential",
  integration_feasibility: "Integration feasibility",
  operational_reliability: "Operational reliability",
};

export interface ScoreResult {
  /** 0–100, weighted. Null until every criterion is scored. */
  total: number | null;
  /** The part of the total that rests on cited evidence, 0–100. */
  evidenced: number;
  /** Criteria not yet scored. */
  missing: ScoreCriterion[];
  /** Share of the weight resting on inference, 0–1. */
  inferenceShare: number;
}

export function normalizeWeights(w: Partial<OpportunityWeights>): OpportunityWeights {
  const out = { ...DEFAULT_WEIGHTS };
  for (const c of SCORE_CRITERIA) {
    const v = w[c];
    if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[c] = v;
  }
  return out;
}

export function scoreOpportunity(
  scores: OpportunityScores,
  weights: OpportunityWeights = DEFAULT_WEIGHTS,
): ScoreResult {
  const totalWeight = SCORE_CRITERIA.reduce((n, c) => n + weights[c], 0) || 1;
  let sum = 0;
  let evidenced = 0;
  let inferred = 0;
  const missing: ScoreCriterion[] = [];
  for (const c of SCORE_CRITERIA) {
    const s = scores[c];
    if (!s) {
      missing.push(c);
      continue;
    }
    const part = (s.value / 5) * weights[c];
    sum += part;
    if (s.basis === "evidence") evidenced += part;
    else inferred += weights[c];
  }
  return {
    total: missing.length ? null : Math.round((sum / totalWeight) * 100),
    evidenced: Math.round((evidenced / totalWeight) * 100),
    missing,
    inferenceShare: inferred / totalWeight,
  };
}

export const KIND_LABEL: Record<RelationshipKind, string> = {
  supplier: "Supplier",
  distribution: "Distribution programme",
  referral: "Referral relationship",
};

export const TIER_LABEL: Record<RelationshipTier, string> = {
  distribution: "Distribution",
  preferred: "Preferred",
  strategic: "Strategic",
};

export const TIER_DESCRIPTION: Record<RelationshipTier, string> = {
  distribution: "Broad access through an established programme or platform.",
  preferred: "A direct relationship with negotiated benefits for members.",
  strategic: "A deep relationship: priority, joint planning, shared standards.",
};

export const DIVISION_LABEL: Record<Division, string> = {
  hospitality: "Hospitality",
  aviation: "Aviation",
  residences: "Residences",
  yachts: "Yachts",
  mobility: "Mobility",
  experiences: "Experiences",
  dining: "Dining",
  wellness: "Wellness",
  private: "Private",
  distribution: "Distribution",
};

export const PURSUE_AT_LABEL: Record<PursueAt, string> = {
  corporate: "Corporate",
  regional: "Regional",
  property: "Property",
  advisor_program: "Advisor programme",
  consortium: "Consortium",
  direct: "Direct",
};

export const TERMS_STATUS_LABEL: Record<TermsStatus, string> = {
  draft: "Draft",
  proposed: "Proposed",
  countered: "Countered",
  accepted: "Accepted",
  rejected: "Rejected",
  superseded: "Superseded",
};

export const AGREEMENT_KIND_LABEL: Record<AgreementKind, string> = {
  referral: "Referral",
  commission: "Commission",
  preferred_partner: "Preferred partner",
  distribution: "Distribution",
  nda: "Confidentiality",
  data_processing: "Data processing",
  services: "Services",
};

export const AGREEMENT_STATUS_LABEL: Record<AgreementStatus, string> = {
  draft: "Draft",
  legal_review: "Legal review",
  ready_for_signature: "Ready for signature",
  signed: "Signed",
  expired: "Expired",
  terminated: "Terminated",
};

export const AGREEMENT_TONE: Record<AgreementStatus, Tone> = {
  draft: "muted",
  legal_review: "attention",
  ready_for_signature: "attention",
  signed: "positive",
  expired: "muted",
  terminated: "negative",
};

export const BENEFIT_STATUS_LABEL: Record<BenefitStatus, string> = {
  draft: "Draft",
  active: "Active",
  suspended: "Suspended",
  expired: "Expired",
};

export const OUTREACH_STATUS_LABEL: Record<OutreachStatus, string> = {
  draft: "Awaiting approval",
  approved: "Approved, not sent",
  sent: "Sent by a person",
  cancelled: "Cancelled",
};

export const OUTREACH_PURPOSE_LABEL: Record<OutreachPurpose, string> = {
  introduction: "Introduction",
  follow_up: "Follow-up",
  proposal: "Proposal",
  meeting_request: "Meeting request",
};

export const SUPPRESSION_REASON_LABEL: Record<SuppressionReason, string> = {
  opt_out: "Opted out",
  bounced: "Bounced",
  do_not_contact: "Do not contact",
  legal_hold: "Legal hold",
};

/**
 * How Biluxr introduces itself to each kind of partner. Each framework states
 * only what is true today: a membership in formation, in Miami first, with no
 * volume claims and no named partners until agreements exist.
 */
export interface OutreachFramework {
  key: string;
  label: string;
  appliesTo: { kind?: RelationshipKind; divisions?: readonly Division[] };
  opening: string;
  whatWeOffer: string[];
  whatWeAsk: string;
  neverSay: string[];
}

export const OUTREACH_FRAMEWORKS: readonly OutreachFramework[] = [
  {
    key: "distribution",
    label: "Distribution programme",
    appliesTo: { kind: "distribution" },
    opening:
      "Biluxr is a private membership in formation, founded in Miami, that plans travel and arrangements for a small number of members.",
    whatWeOffer: [
      "A considered, high-touch planning process for each member",
      "Clear records of every booking and preference",
      "A founding cohort limited in number",
    ],
    whatWeAsk:
      "To understand your eligibility requirements, application process and the obligations that would come with membership of your programme.",
    neverSay: [
      "booking volumes we do not have",
      "existing partnerships",
      "accreditation we do not hold",
    ],
  },
  {
    key: "hotel",
    label: "Hotel or resort",
    appliesTo: { kind: "supplier", divisions: ["hospitality"] },
    opening:
      "Biluxr is a private membership in formation, founded in Miami. Our members stay with properties we know well, and we would like to know yours.",
    whatWeOffer: [
      "Guests whose preferences arrive before they do",
      "One accountable point of contact for every stay",
      "Considered recommendations, never a price comparison",
    ],
    whatWeAsk:
      "Whether your leisure sales team works with independent advisors, and through which programme.",
    neverSay: ["guaranteed room nights", "member counts we do not have", "benefits not yet agreed"],
  },
  {
    key: "aviation",
    label: "Aviation operator or broker",
    appliesTo: { kind: "supplier", divisions: ["aviation"] },
    opening:
      "Biluxr is a private membership in formation. We arrange private flights for members through certificated operators; Biluxr does not operate aircraft.",
    whatWeOffer: [
      "Complete trip briefs: passengers, timing, preferences",
      "A single accountable contact for each flight",
    ],
    whatWeAsk:
      "How you work with concierge and referral partners, what you need from us to verify, and how quotes and empty legs are shared.",
    neverSay: [
      "that Biluxr operates or controls aircraft",
      "confirmed availability",
      "safety ratings we have not verified",
    ],
  },
  {
    key: "experiences",
    label: "Experiences, dining or mobility",
    appliesTo: {
      kind: "supplier",
      divisions: ["experiences", "dining", "mobility", "yachts", "residences", "wellness"],
    },
    opening:
      "Biluxr is a private membership in formation, founded in Miami, arranging a small number of considered experiences for its members.",
    whatWeOffer: ["Well-briefed guests", "Clear confirmation and cancellation handling"],
    whatWeAsk: "How you work with concierge partners, and what you would need from us.",
    neverSay: ["guaranteed demand", "reservation resale", "priority we have not been given"],
  },
  {
    key: "referral",
    label: "Referral relationship",
    appliesTo: { kind: "referral" },
    opening:
      "Biluxr is a private membership in formation, founded in Miami. Some of the people you look after may value a single, discreet relationship for travel and arrangements.",
    whatWeOffer: [
      "A considered introduction process, never a sales funnel",
      "Discretion: we share nothing about the people you introduce",
    ],
    whatWeAsk:
      "Whether an introduction relationship would suit your clients, and any rules your profession places on referrals.",
    neverSay: ["commission offers before a signed agreement", "anything about a client's finances"],
  },
];

export function frameworkFor(kind: RelationshipKind, division: Division | null): OutreachFramework {
  return (
    OUTREACH_FRAMEWORKS.find(
      (f) =>
        (!f.appliesTo.kind || f.appliesTo.kind === kind) &&
        (!f.appliesTo.divisions || (division && f.appliesTo.divisions.includes(division))),
    ) ?? OUTREACH_FRAMEWORKS.at(-2)!
  );
}

/** "Requires direct discussion" stands in for anything not publicly known. */
export const UNKNOWN_TERM = "Requires direct discussion";
export const orUnknown = (v: string | null | undefined) => (v && v.trim() ? v : UNKNOWN_TERM);
