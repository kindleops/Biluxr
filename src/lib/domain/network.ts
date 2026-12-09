import type {
  CategoryRequirement,
  DraftKind,
  EngagementStatus,
  PartnershipInteraction,
  PartnershipInteractionKind,
  PartnershipProspect,
  PartnershipStage,
  ProviderDocument,
  ProviderDocumentKind,
  ProviderStatus,
  RelationshipKind,
} from "./types";

/**
 * The Biluxr Network lifecycles. Each graph mirrors a SQL function of the same
 * purpose (`provider_transition_allowed`, `relationship_transition_allowed`,
 * `engagement_transition_allowed`); a unit test keeps them identical.
 */

export const PROVIDER_TRANSITIONS: Record<ProviderStatus, readonly ProviderStatus[]> = {
  prospect: ["vetting", "removed"],
  vetting: ["approved", "paused", "removed"],
  approved: ["preferred", "paused", "removed"],
  preferred: ["approved", "paused", "removed"],
  paused: ["vetting", "approved", "removed"],
  removed: [],
};

export const PARTNERSHIP_TRANSITIONS: Record<PartnershipStage, readonly PartnershipStage[]> = {
  discovered: ["researched", "paused", "declined"],
  researched: ["qualified", "paused", "declined"],
  qualified: ["outreach_prepared", "researched", "paused", "declined"],
  outreach_prepared: ["contacted", "qualified", "paused", "declined"],
  contacted: ["discussion", "inactive", "paused", "declined"],
  discussion: ["negotiation", "inactive", "paused", "declined"],
  negotiation: ["vetting", "agreement", "discussion", "paused", "declined"],
  vetting: ["agreement", "negotiation", "paused", "declined"],
  agreement: ["integration", "paused", "terminated"],
  integration: ["active", "paused", "terminated"],
  active: ["inactive", "paused", "terminated"],
  inactive: ["contacted", "discussion", "terminated"],
  paused: [
    "researched",
    "qualified",
    "outreach_prepared",
    "contacted",
    "discussion",
    "negotiation",
    "vetting",
    "agreement",
    "integration",
    "active",
    "declined",
    "terminated",
  ],
  declined: ["discovered"],
  terminated: ["discovered"],
};

export const ENGAGEMENT_TRANSITIONS: Record<EngagementStatus, readonly EngagementStatus[]> = {
  requested: ["accepted", "declined", "quoted", "cancelled"],
  accepted: ["quoted", "confirmed", "cancelled"],
  quoted: ["confirmed", "declined", "cancelled"],
  confirmed: ["completed", "cancelled"],
  declined: [],
  completed: [],
  cancelled: [],
};

/** Responses a partner may give; only Biluxr cancels. */
export const PARTNER_RESPONSES: readonly EngagementStatus[] = [
  "accepted",
  "declined",
  "quoted",
  "confirmed",
  "completed",
];

export const canTransitionProvider = (from: ProviderStatus, to: ProviderStatus) =>
  PROVIDER_TRANSITIONS[from].includes(to);
export const canTransitionPartnership = (from: PartnershipStage, to: PartnershipStage) =>
  PARTNERSHIP_TRANSITIONS[from].includes(to);
export const canTransitionEngagement = (from: EngagementStatus, to: EngagementStatus) =>
  ENGAGEMENT_TRANSITIONS[from].includes(to);

/** Interactions that count as evidence for a stage (mirrors the SQL trigger). */
export const STAGE_EVIDENCE: Partial<
  Record<PartnershipStage, readonly PartnershipInteractionKind[]>
> = {
  contacted: ["call", "meeting", "email_logged", "site_visit"],
  discussion: ["call", "meeting", "site_visit"],
};

/** Stages that need a reason, and the field that holds it. */
export const REASON_STAGES = {
  declined: "declinedReason",
  paused: "pausedReason",
  inactive: "inactiveReason",
  terminated: "terminatedReason",
} as const satisfies Partial<Record<PartnershipStage, keyof PartnershipProspect>>;

export interface StageContext {
  kind: RelationshipKind;
  tier: string | null;
  division: string | null;
  recommendedPathway: string | null;
  scoreCount: number;
  evidenceCount: number;
  interactions: Pick<PartnershipInteraction, "kind">[];
  hasApprovedMessage: boolean;
  hasProposedTerms: boolean;
  hasSignedAgreement: boolean;
  providerId: string | null;
  provider: { status: ProviderStatus; testRequestStatus: string } | null;
}

/** What a stage needs before it can be claimed, in words, or null when ready. */
export function stageBlocker(to: PartnershipStage, ctx: StageContext): string | null {
  const kinds = STAGE_EVIDENCE[to];
  if (kinds && !ctx.interactions.some((i) => kinds.includes(i.kind)))
    return `Log ${kinds.map((k) => INTERACTION_LABEL[k].toLowerCase()).join(", or ")} first.`;
  switch (to) {
    case "researched":
      return ctx.evidenceCount > 0 ? null : "Record at least one piece of evidence first.";
    case "qualified":
      return ctx.tier && ctx.division && ctx.recommendedPathway && ctx.scoreCount >= 7
        ? null
        : "Set the tier, division, recommended pathway and all seven scores first.";
    case "outreach_prepared":
      return ctx.hasApprovedMessage ? null : "Approve an outreach message first.";
    case "negotiation":
      return ctx.hasProposedTerms ? null : "Record proposed terms first.";
    case "vetting":
      return ctx.providerId ? null : "Create the provider record first.";
    case "agreement":
      return ctx.hasSignedAgreement ? null : "Record a signed, current agreement first.";
    case "integration":
      if (!ctx.hasSignedAgreement) return "Record a signed, current agreement first.";
      return ctx.kind === "supplier" && !ctx.providerId
        ? "Create the provider record first."
        : null;
    case "active":
      if (!ctx.hasSignedAgreement) return "Record a signed, current agreement first.";
      if (
        ctx.kind === "supplier" &&
        !(
          ctx.provider &&
          ["approved", "preferred"].includes(ctx.provider.status) &&
          ctx.provider.testRequestStatus === "passed"
        )
      )
        return "The provider must be approved, with a passed test request.";
      return null;
    default:
      return null;
  }
}

/** Required document kinds not evidenced by a verified, unexpired document. */
export function vettingGaps(
  categorySlug: string | null,
  requirements: readonly CategoryRequirement[],
  documents: readonly Pick<ProviderDocument, "kind" | "status" | "expiresOn">[],
  today = new Date().toISOString().slice(0, 10),
): ProviderDocumentKind[] {
  return requirements
    .filter((r) => r.categorySlug === categorySlug)
    .map((r) => r.documentKind)
    .filter(
      (kind) =>
        !documents.some(
          (d) =>
            d.kind === kind && d.status === "verified" && (!d.expiresOn || d.expiresOn >= today),
        ),
    )
    .sort();
}

export function documentExpiry(
  d: Pick<ProviderDocument, "expiresOn" | "status">,
  today = new Date(),
): "expired" | "expiring" | "current" | "none" {
  if (!d.expiresOn) return "none";
  const days = (new Date(`${d.expiresOn}T00:00:00Z`).getTime() - today.getTime()) / 86_400_000;
  if (days < 0) return "expired";
  if (days <= 60) return "expiring";
  return "current";
}

export const PROVIDER_STATUS_LABEL: Record<ProviderStatus, string> = {
  prospect: "Prospect",
  vetting: "Vetting",
  approved: "Approved",
  preferred: "Preferred",
  paused: "Paused",
  removed: "Removed",
};

export const DOCUMENT_KIND_LABEL: Record<ProviderDocumentKind, string> = {
  insurance: "Insurance",
  operating_certificate: "Operating certificate",
  license: "Licence",
  agreement: "Agreement",
  tax_form: "Tax form",
  safety_audit: "Safety audit",
  other: "Other",
};

export const STAGE_LABEL: Record<PartnershipStage, string> = {
  discovered: "Discovered",
  researched: "Researched",
  qualified: "Qualified",
  outreach_prepared: "Outreach prepared",
  contacted: "Contacted",
  discussion: "Discussion",
  negotiation: "Negotiation",
  vetting: "Vetting",
  agreement: "Agreement",
  integration: "Integration",
  active: "Active",
  inactive: "Inactive",
  paused: "Paused",
  declined: "Declined",
  terminated: "Terminated",
};

/** The forward path, in order, for the pipeline board. */
export const PIPELINE_COLUMNS: readonly PartnershipStage[] = [
  "discovered",
  "researched",
  "qualified",
  "outreach_prepared",
  "contacted",
  "discussion",
  "negotiation",
  "vetting",
  "agreement",
  "integration",
  "active",
];

export const INTERACTION_LABEL: Record<PartnershipInteractionKind, string> = {
  note: "Note",
  call: "Call",
  meeting: "Meeting",
  email_logged: "Email (sent outside Biluxr)",
  proposal_shared: "Proposal shared",
  agreement_shared: "Agreement shared",
  site_visit: "Site visit",
};

export const DRAFT_KIND_LABEL: Record<DraftKind, string> = {
  introduction: "Introduction",
  follow_up: "Follow-up",
  proposal_outline: "Proposal outline",
  meeting_brief: "Meeting brief",
};

export const ENGAGEMENT_STATUS_LABEL: Record<EngagementStatus, string> = {
  requested: "Requested",
  accepted: "Accepted",
  declined: "Declined",
  quoted: "Quoted",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export type Tone = "neutral" | "attention" | "active" | "positive" | "muted" | "negative";
export const PROVIDER_TONE: Record<ProviderStatus, Tone> = {
  prospect: "muted",
  vetting: "attention",
  approved: "positive",
  preferred: "positive",
  paused: "muted",
  removed: "negative",
};
export const STAGE_TONE: Record<PartnershipStage, Tone> = {
  discovered: "muted",
  researched: "muted",
  qualified: "neutral",
  outreach_prepared: "attention",
  contacted: "neutral",
  discussion: "active",
  negotiation: "active",
  vetting: "attention",
  agreement: "positive",
  integration: "attention",
  active: "positive",
  inactive: "muted",
  paused: "muted",
  declined: "negative",
  terminated: "negative",
};
export const ENGAGEMENT_TONE: Record<EngagementStatus, Tone> = {
  requested: "attention",
  accepted: "active",
  declined: "negative",
  quoted: "active",
  confirmed: "positive",
  completed: "muted",
  cancelled: "muted",
};
