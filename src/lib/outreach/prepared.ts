/**
 * The outreach queue the research team prepared (research/phase4/*-drafts.json):
 * individually written messages, never sent. Pure: normalizes the files into
 * records the batch screen can import as drafts. A draft's prospect is matched
 * on the same research reference the research importer uses.
 */
import { slug } from "@/lib/research/normalize";

export const OUTREACH_QUEUES = ["distribution", "provider", "referral"] as const;
export type OutreachQueue = (typeof OUTREACH_QUEUES)[number];

export const QUEUE_LABEL: Record<OutreachQueue, string> = {
  distribution: "Distribution",
  provider: "Priority providers",
  referral: "Referral relationships",
};

export interface PreparedDraft {
  key: string;
  queue: OutreachQueue;
  /** Which prepared set it came from (distribution, foundational, provider, referral). */
  set: string;
  rank: number;
  prospectRef: string;
  organization: string;
  category: string;
  kind: "supplier" | "distribution" | "referral";
  whySelected: string;
  decisionMakerRole: string | null;
  recipientEmail: string | null;
  recipientChannel: string | null;
  contactSource: string | null;
  contactVerifiedOn: string | null;
  subject: string;
  body: string;
  objective: string;
  proposedStructure: string;
  proposedBenefits: string[];
  negotiationObjectives: string[];
  qualificationQuestions: string[];
  followUpDays: number[];
  owner: string;
  evidence: { claim: string; sourceUrl: string }[];
  risks: string;
  /**
   * "informational": a message that asks for information and commits Biluxr
   * to nothing. "commitment": anything that accepts terms, pays a fee or
   * files a regulated application; those are authorized separately on the
   * Activation Desk, never by authorizing a message batch.
   */
  track: "informational" | "commitment";
  financialCommitment: string;
  /** Phase VI quality review of the message text, when one was made. */
  review: { reviewedOn: string; changes: string[] } | null;
}

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const list = (v: unknown) =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean) : [];
const text = (v: unknown) =>
  typeof v === "string"
    ? v.trim()
    : Array.isArray(v)
      ? list(v).join("; ")
      : v
        ? JSON.stringify(v)
        : "";

export function normalizeDrafts(set: string, raw: unknown): PreparedDraft[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r: Raw, i): PreparedDraft[] => {
    const queue = r.queue as OutreachQueue;
    const sourceFile = str(r.source_file);
    const sourceId = r.source_id;
    const organization = str(r.organization);
    const subject = str(r.subject);
    const body = str(r.body);
    if (
      !OUTREACH_QUEUES.includes(queue) ||
      !sourceFile ||
      sourceId == null ||
      !organization ||
      !subject ||
      !body
    )
      return [];
    const contact = (r.contact ?? {}) as Raw;
    return [
      {
        key: `${set}-${Number(r.rank) || i + 1}`,
        queue,
        set,
        rank: Number(r.rank) || i + 1,
        prospectRef: slug(`${sourceFile}-${String(sourceId)}`),
        organization,
        category: str(r.category) ?? "",
        kind:
          queue === "referral"
            ? "referral"
            : queue === "distribution"
              ? "distribution"
              : "supplier",
        whySelected: text(r.why_selected),
        decisionMakerRole: str(r.decision_maker_role),
        recipientEmail: str(contact.email),
        recipientChannel: str(contact.channel),
        contactSource: str(contact.source_url),
        contactVerifiedOn: str(contact.verified_on),
        subject,
        body,
        objective: text(r.commercial_objective),
        proposedStructure: text(r.proposed_structure),
        proposedBenefits: list(r.proposed_member_benefits),
        negotiationObjectives: list(r.negotiation_objectives),
        qualificationQuestions: list(r.qualification_questions),
        followUpDays: Array.isArray(r.follow_up_days)
          ? r.follow_up_days.map(Number).filter((n) => Number.isInteger(n) && n > 0)
          : [],
        owner: str(r.relationship_owner) ?? "Founder",
        evidence: Array.isArray(r.evidence)
          ? (r.evidence as Raw[])
              .map((e) => ({ claim: str(e.claim) ?? "", sourceUrl: str(e.source_url) ?? "" }))
              .filter((e) => e.claim && e.sourceUrl)
          : [],
        risks: text(r.risks),
        track: r.track === "commitment" ? "commitment" : "informational",
        financialCommitment: str(r.financial_commitment) ?? "None — information request",
        review: normalizeReview(r.review),
      },
    ];
  });
}

function normalizeReview(v: unknown): PreparedDraft["review"] {
  if (!v || typeof v !== "object") return null;
  const r = v as Raw;
  const reviewedOn = str(r.reviewed_on);
  return reviewedOn ? { reviewedOn, changes: list(r.changes) } : null;
}

export function followUpPlan(d: Pick<PreparedDraft, "followUpDays">): string {
  return d.followUpDays.length
    ? `Follow up after ${d.followUpDays.join(" and ")} days if there is no reply; then stop.`
    : "No follow-up planned.";
}

export function researchSummary(d: PreparedDraft): string {
  return [d.whySelected, d.decisionMakerRole ? `Decision maker: ${d.decisionMakerRole}.` : ""]
    .filter(Boolean)
    .join(" ")
    .slice(0, 2000);
}

/** The structured brief stored with an imported message. */
export function draftBrief(d: PreparedDraft) {
  return {
    set: d.set,
    category: d.category,
    proposedStructure: d.proposedStructure,
    proposedBenefits: d.proposedBenefits,
    negotiationObjectives: d.negotiationObjectives,
    qualificationQuestions: d.qualificationQuestions,
    evidence: d.evidence,
    risks: d.risks,
    track: d.track,
    financialCommitment: d.financialCommitment,
    contactSource: d.contactSource,
    contactVerifiedOn: d.contactVerifiedOn,
  };
}
