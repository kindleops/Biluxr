/**
 * The opportunity registry (Phase VI §08) is Biluxr's relationship table:
 * one row per organization, whoever found it. Pure helpers.
 *
 * - Provenance: `research_ref` (the research file and record) and `source`.
 * - Ownership and follow-up: `owner_id`, `next_step`, `next_step_due`.
 * - Deduplication: a research reference matches first; failing that, the
 *   organization's registry key, so an organization entered by hand and later
 *   found by research (or found twice) stays one relationship.
 * - Research reuse: agents and staff read the record before researching again.
 */

const LEGAL_SUFFIX =
  /\b(inc|llc|l\.l\.c|ltd|limited|gmbh|corp|corporation|co|plc|sa|sas|international|group)\b\.?/g;

/** A stable key for matching organizations written slightly differently. */
export function registryKey(organization: string): string {
  return organization
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .split(/[,–—]/)[0]!
    .replace(/[’']s\b/g, "")
    .replace(/&/g, " and ")
    .replace(LEGAL_SUFFIX, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/^the\s+/, "")
    .trim();
}

export interface RegistryRow {
  id: string;
  organization: string;
  researchRef: string | null;
}

/** The existing relationship a prepared draft belongs to, if any. */
export function findInRegistry<T extends RegistryRow>(
  rows: readonly T[],
  draft: { prospectRef: string; organization: string },
): T | undefined {
  const byRef = rows.find((r) => r.researchRef === draft.prospectRef);
  if (byRef) return byRef;
  const key = registryKey(draft.organization);
  return key ? rows.find((r) => registryKey(r.organization) === key) : undefined;
}

/** What "done" means for each kind of relationship. */
export const COMPLETION_CRITERIA: Record<"supplier" | "distribution" | "referral", string> = {
  distribution:
    "Account approved in the company's name, written terms on file, and one booking made and confirmed by the supplier.",
  supplier:
    "Named contact, written terms (or a documented decision to book at published prices), and one request fulfilled.",
  referral:
    "An agreed, consent-based introduction route and the first qualified introduction recorded.",
};
