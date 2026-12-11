/**
 * The founder's final quality review of a prepared message (Phase VI §02).
 * Pure. Reuses the pre-send compliance rules and adds the checks that only
 * make sense before import: is the contact still current, does the message
 * speak to this organization, is the stage stated once and calmly, is the
 * commitment informational only. Sender fields are filled when a sender is
 * assigned to the batch, so their placeholders are expected here.
 */
import { complianceChecks, type ComplianceItem, wordCount } from "./compliance";
import type { PreparedDraft } from "./prepared";
import { opportunityFor } from "./priorities";

/** A contact older than this is checked again before sending. */
export const CONTACT_FRESH_DAYS = 30;

/** Wording that reads as needy or that over-states what Biluxr lacks. */
const DEFICIT_PHRASES: RegExp[] = [
  /\bwe have no (members|partners|partnerships)\b/i,
  /\bwe (cannot|can't) commit\b/i,
  /\bany chance\b/i,
  /\bwe would (love|be thrilled)\b/i,
  /\bplease consider\b/i,
  /\bjust (starting|getting started)\b/i,
  /\bsorry to bother\b/i,
];

const STAGE = /preparing to open/gi;

/**
 * A detail only this recipient publishes, for messages that address the
 * reader as "your team" instead of by name. Matching it shows the message
 * was written from their own pages, not from a template.
 */
const PERSONAL_CUES: Record<string, string> = {
  "Gifted Travel Network": "Travel MBA",
  "Departure Lounge": "team contract",
  "Linear Air": "Travel Partner",
  "Air Charter Service": "Hollywood, Florida",
  "Villas of Distinction": "Lassman",
  "F1 Experiences": "Reseller Programme",
  "Context Travel": "advisor",
  "Cipriani Residences": "397 residences",
  "Four Seasons Private Residences": "2699 Coconut Grove",
  "ONE Sotheby": "settling-in stage",
  "Bessemer Trust": "Bessemer",
  "Northrop & Johnson": "charter management",
  "Jet Linx": "Jet Card",
};

function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 86_400_000);
}

/** The organization's short name, as the message should use it. */
export function shortName(d: Pick<PreparedDraft, "organization">): string {
  return (
    opportunityFor(d.organization)?.organization ??
    d.organization
      .replace(/\s*\(.*$/, "")
      .split(",")[0]!
      .trim()
  );
}

export function reviewChecks(d: PreparedDraft, today: string): ComplianceItem[] {
  const base = complianceChecks({
    subject: d.subject,
    body: d.body,
    recipientEmail: d.recipientEmail,
    recipientChannel: d.recipientChannel,
    evidenceCount: d.evidence.length,
  }).filter((c) => !["sender", "placeholders", "length"].includes(c.key));

  const age = d.contactVerifiedOn ? daysBetween(d.contactVerifiedOn, today) : null;
  const name = shortName(d);
  const cue = PERSONAL_CUES[name];
  const text = `${d.subject}\n${d.body}`.toLowerCase();
  const personalized =
    text.includes(name.toLowerCase().replace(/^the /, "")) ||
    (cue !== undefined && text.includes(cue.toLowerCase()));
  const stageCount = (d.body.match(STAGE) ?? []).length;
  const deficits = DEFICIT_PHRASES.filter((p) => p.test(d.body)).map((p) =>
    p.source.replace(/\\b|\\/g, ""),
  );
  const words = wordCount(d.body);
  const strippedTokens = d.body.replace(/\{\{\s*sender_(name|title|postal_address)\s*\}\}/g, "");

  return [
    ...base,
    {
      key: "contact_current",
      label: `Contact verified within ${CONTACT_FRESH_DAYS} days`,
      ok: age !== null && age >= 0 && age <= CONTACT_FRESH_DAYS,
      severity: "blocker",
      detail: d.contactVerifiedOn
        ? `Verified ${d.contactVerifiedOn}${d.contactSource ? ` at ${d.contactSource}` : ""}`
        : "No verification date",
    },
    {
      key: "personalized",
      label: "Written to this organization",
      ok: personalized,
      severity: "check",
      detail: cue ? `Cites “${cue}” from ${name}'s own pages` : `Names ${name}`,
    },
    {
      key: "stage",
      label: "Pre-launch stage stated once",
      ok: stageCount === 1,
      severity: "check",
      detail: `${stageCount} statement${stageCount === 1 ? "" : "s"}`,
    },
    {
      key: "posture",
      label: "Composed, not needy",
      ok: deficits.length === 0,
      severity: "check",
      detail: deficits.length ? `Reword: ${deficits.join(", ")}` : undefined,
    },
    {
      key: "objective",
      label: "Commercial objective recorded",
      ok: d.objective.length > 0,
      severity: "check",
    },
    {
      key: "follow_up",
      label: "At most two follow-ups, then stop",
      ok: d.followUpDays.length > 0 && d.followUpDays.length <= 2,
      severity: "check",
      detail: d.followUpDays.length ? `Days ${d.followUpDays.join(" and ")}` : "None planned",
    },
    {
      key: "informational",
      label: "Asks for information only",
      ok: d.track === "informational",
      severity: "blocker",
      detail: d.financialCommitment,
    },
    {
      key: "signature",
      label: "Signature carries the sender's postal address",
      ok: /\{\{\s*sender_postal_address\s*\}\}/.test(d.body),
      severity: "blocker",
    },
    {
      key: "only_sender_tokens",
      label: "No other placeholders",
      ok: !/\{\{[^}]*\}\}/.test(strippedTokens),
      severity: "blocker",
    },
    {
      key: "length",
      label: "Length 120–260 words",
      ok: words >= 120 && words <= 260,
      severity: "check",
      detail:
        words > 260
          ? `${words} words — longer because it asks numbered questions the reply must answer`
          : `${words} words`,
    },
  ];
}
