/**
 * Member economic value: what a membership returned, kept honest. A value
 * counts as verified only when it is backed by a supplier document (an
 * invoice or a confirmation showing the published and the member price);
 * everything else is an estimate and is labelled so. No figure is inflated by
 * comparing to a price the member would never have paid.
 */
export const VALUE_KINDS = [
  "rate_saving",
  "included_benefit",
  "upgrade",
  "credit",
  "fee_waived",
] as const;
export type ValueKind = (typeof VALUE_KINDS)[number];

export interface ValueEntry {
  id: string;
  occurredOn: string;
  kind: ValueKind;
  description: string;
  /** Minor units, in `currency`. */
  amountMinor: number;
  currency: string;
  basis: "verified" | "estimated";
  /** For verified entries: the document that proves it. */
  evidenceRef: string | null;
  /** Upgrades and availability-dependent benefits are never counted as verified. */
  availabilityDependent: boolean;
}

export interface ValueSummary {
  year: number;
  currency: string;
  verifiedMinor: number;
  estimatedMinor: number;
  byKind: Record<ValueKind, { verifiedMinor: number; estimatedMinor: number }>;
  entries: number;
  /** Entries excluded: other currencies (never converted silently). */
  excluded: number;
  feeMinor: number | null;
  /** Verified value ÷ fee; null when there is no fee or no verified value. */
  verifiedMultiple: number | null;
}

/** An entry is verified only with a document and when it does not depend on the day. */
export function effectiveBasis(e: ValueEntry): "verified" | "estimated" {
  return e.basis === "verified" && e.evidenceRef && !e.availabilityDependent
    ? "verified"
    : "estimated";
}

export function annualSummary(
  entries: ValueEntry[],
  year: number,
  currency: string,
  feeMinor: number | null,
): ValueSummary {
  const byKind = Object.fromEntries(
    VALUE_KINDS.map((k) => [k, { verifiedMinor: 0, estimatedMinor: 0 }]),
  ) as ValueSummary["byKind"];
  let verified = 0;
  let estimated = 0;
  let count = 0;
  let excluded = 0;
  for (const e of entries) {
    if (!e.occurredOn.startsWith(String(year))) continue;
    if (e.currency !== currency) {
      excluded++;
      continue;
    }
    if (!Number.isInteger(e.amountMinor) || e.amountMinor <= 0) continue;
    count++;
    if (effectiveBasis(e) === "verified") {
      verified += e.amountMinor;
      byKind[e.kind].verifiedMinor += e.amountMinor;
    } else {
      estimated += e.amountMinor;
      byKind[e.kind].estimatedMinor += e.amountMinor;
    }
  }
  return {
    year,
    currency,
    verifiedMinor: verified,
    estimatedMinor: estimated,
    byKind,
    entries: count,
    excluded,
    feeMinor,
    verifiedMultiple: feeMinor && verified ? Math.round((verified / feeMinor) * 100) / 100 : null,
  };
}
