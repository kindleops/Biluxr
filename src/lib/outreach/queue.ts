import "server-only";
import distribution from "../../../research/phase4/distribution-drafts.json";
import foundational from "../../../research/phase4/foundational-drafts.json";
import providers from "../../../research/phase4/provider-drafts.json";
import referrals from "../../../research/phase4/referral-drafts.json";
import { normalizeDrafts, type PreparedDraft } from "./prepared";

/**
 * The prepared queue, bundled with the server so it is available wherever the
 * app runs. Staff-only screens read it; nothing here is sent.
 */
export const PREPARED_SETS = {
  distribution: {
    label: "Hotel distribution",
    drafts: normalizeDrafts("distribution", distribution),
  },
  foundational: {
    label: "Foundational partners",
    drafts: normalizeDrafts("foundational", foundational),
  },
  provider: { label: "Priority providers", drafts: normalizeDrafts("provider", providers) },
  referral: { label: "Referral relationships", drafts: normalizeDrafts("referral", referrals) },
} as const satisfies Record<string, { label: string; drafts: PreparedDraft[] }>;

export type PreparedSet = keyof typeof PREPARED_SETS;

export function preparedDrafts(set: PreparedSet): PreparedDraft[] {
  return PREPARED_SETS[set].drafts;
}
