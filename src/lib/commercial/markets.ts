/**
 * Market prioritization. The weights are a staff lens, not a stored truth:
 * they arrive from the query string, so changing them never alters data.
 * Unscored criteria are reported, never silently counted as zero.
 */
export const MARKET_CRITERIA = [
  "demand",
  "affluence",
  "supply_depth",
  "aviation",
  "yacht",
  "ease_of_entry",
  "operational_simplicity",
  "regulatory_ease",
  "seasonality_balance",
] as const;
export type MarketCriterion = (typeof MARKET_CRITERIA)[number];

export const MARKET_CRITERION_LABEL: Record<MarketCriterion, string> = {
  demand: "Member demand",
  affluence: "Affluence",
  supply_depth: "Supplier depth",
  aviation: "Private aviation",
  yacht: "Yachting",
  ease_of_entry: "Ease of entry",
  operational_simplicity: "Operational simplicity",
  regulatory_ease: "Regulatory ease",
  seasonality_balance: "Seasonal balance",
};

export const DEFAULT_MARKET_WEIGHTS: Record<MarketCriterion, number> = {
  demand: 20,
  affluence: 15,
  supply_depth: 15,
  aviation: 10,
  yacht: 5,
  ease_of_entry: 10,
  operational_simplicity: 10,
  regulatory_ease: 10,
  seasonality_balance: 5,
};

export interface MarketScoreInput {
  value: number;
  basis: "evidence" | "inference";
}

export function parseMarketWeights(
  sp: Record<string, string | string[] | undefined>,
): Record<MarketCriterion, number> {
  const out = { ...DEFAULT_MARKET_WEIGHTS };
  for (const c of MARKET_CRITERIA) {
    const raw = sp[`w_${c}`];
    const n = typeof raw === "string" ? Number(raw) : Number.NaN;
    if (Number.isInteger(n) && n >= 0 && n <= 100) out[c] = n;
  }
  return out;
}

export interface MarketScore {
  total: number | null;
  missing: MarketCriterion[];
  inferenceShare: number;
}

/** Weighted 0–100 over the scored criteria; null when nothing weighted is scored. */
export function scoreMarket(
  scores: Partial<Record<MarketCriterion, MarketScoreInput>>,
  weights: Record<MarketCriterion, number>,
): MarketScore {
  let sum = 0;
  let weight = 0;
  let inferred = 0;
  const missing: MarketCriterion[] = [];
  for (const c of MARKET_CRITERIA) {
    const w = weights[c];
    if (w === 0) continue;
    const s = scores[c];
    if (!s || !Number.isFinite(s.value)) {
      missing.push(c);
      continue;
    }
    sum += (Math.min(5, Math.max(0, s.value)) / 5) * w;
    weight += w;
    if (s.basis === "inference") inferred += w;
  }
  return {
    total: weight === 0 ? null : Math.round((sum / weight) * 100),
    missing,
    inferenceShare: weight === 0 ? 0 : inferred / weight,
  };
}
