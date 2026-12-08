import type {
  CategoryRequirement,
  DraftKind,
  EngagementStatus,
  PartnershipInteraction,
  PartnershipInteractionKind,
  PartnershipStage,
  ProviderDocument,
  ProviderDocumentKind,
  ProviderStatus,
} from "./types";

/**
 * The Biluxr Network lifecycles. Each graph mirrors a SQL function of the same
 * purpose (`provider_transition_allowed`, `partnership_transition_allowed`,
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
  identified: ["researching", "contacted", "paused", "declined"],
  researching: ["contacted", "paused", "declined"],
  contacted: ["in_conversation", "paused", "declined"],
  in_conversation: ["proposal", "paused", "declined"],
  proposal: ["negotiating", "paused", "declined"],
  negotiating: ["proposal", "agreement_sent", "paused", "declined"],
  agreement_sent: ["negotiating", "signed", "paused", "declined"],
  signed: ["onboarding", "paused"],
  onboarding: ["activated", "paused"],
  activated: ["paused"],
  paused: ["researching", "contacted", "in_conversation", "onboarding", "activated", "declined"],
  declined: ["identified"],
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
  in_conversation: ["call", "meeting", "site_visit"],
  proposal: ["proposal_shared"],
  agreement_sent: ["agreement_shared"],
};

/** What a stage needs before it can be claimed, in words, or null when ready. */
export function stageBlocker(
  to: PartnershipStage,
  ctx: {
    interactions: Pick<PartnershipInteraction, "kind">[];
    agreementReference: string | null;
    providerId: string | null;
    provider: { status: ProviderStatus; testRequestStatus: string } | null;
  },
): string | null {
  const kinds = STAGE_EVIDENCE[to];
  if (kinds && !ctx.interactions.some((i) => kinds.includes(i.kind)))
    return `Log ${kinds.map((k) => INTERACTION_LABEL[k].toLowerCase()).join(", or ")} first.`;
  if (to === "signed" && !ctx.agreementReference) return "Record the agreement reference first.";
  if (to === "onboarding" && !ctx.providerId) return "Create the provider record first.";
  if (
    to === "activated" &&
    !(
      ctx.provider &&
      ["approved", "preferred"].includes(ctx.provider.status) &&
      ctx.provider.testRequestStatus === "passed"
    )
  )
    return "The provider must be approved, with a passed test request.";
  return null;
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
  identified: "Identified",
  researching: "Researching",
  contacted: "Contacted",
  in_conversation: "In conversation",
  proposal: "Proposal",
  negotiating: "Negotiating",
  agreement_sent: "Agreement sent",
  signed: "Signed",
  onboarding: "Onboarding",
  activated: "Activated",
  paused: "Paused",
  declined: "Declined",
};

/** The forward path, in order, for the pipeline board. */
export const PIPELINE_COLUMNS: readonly PartnershipStage[] = [
  "identified",
  "researching",
  "contacted",
  "in_conversation",
  "proposal",
  "negotiating",
  "agreement_sent",
  "signed",
  "onboarding",
  "activated",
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

type Tone = "neutral" | "attention" | "active" | "positive" | "muted" | "negative";
export const PROVIDER_TONE: Record<ProviderStatus, Tone> = {
  prospect: "muted",
  vetting: "attention",
  approved: "positive",
  preferred: "positive",
  paused: "muted",
  removed: "negative",
};
export const STAGE_TONE: Record<PartnershipStage, Tone> = {
  identified: "muted",
  researching: "muted",
  contacted: "neutral",
  in_conversation: "active",
  proposal: "active",
  negotiating: "active",
  agreement_sent: "attention",
  signed: "positive",
  onboarding: "attention",
  activated: "positive",
  paused: "muted",
  declined: "negative",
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
