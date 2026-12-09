import { scoreOpportunity, type ScoreResult } from "@/lib/domain/commercial";
import type { PortfolioRow } from "@/lib/data/ops/commercial";
import {
  DIVISIONS,
  PARTNERSHIP_STAGES,
  RELATIONSHIP_KINDS,
  RELATIONSHIP_TIERS,
  type OpportunityWeights,
} from "@/lib/domain/types";

export interface PortfolioFilter {
  q?: string;
  division?: string;
  stage?: string;
  tier?: string;
  kind?: string;
  market?: string;
}

export type RankedRow = PortfolioRow & { score: ScoreResult };

const pick = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined =>
  typeof v === "string" && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;

export function parseFilter(sp: Record<string, string | string[] | undefined>): PortfolioFilter {
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  return {
    q: one("q")?.trim().slice(0, 80) || undefined,
    division: pick(one("division"), DIVISIONS),
    stage: pick(one("stage"), PARTNERSHIP_STAGES),
    tier: pick(one("tier"), RELATIONSHIP_TIERS),
    kind: pick(one("kind"), RELATIONSHIP_KINDS),
    market: one("market")?.slice(0, 40) || undefined,
  };
}

/** Filter, score and rank: scored rows by weighted score, then unscored by priority. */
export function rankPortfolio(
  rows: PortfolioRow[],
  weights: OpportunityWeights,
  f: PortfolioFilter = {},
): RankedRow[] {
  const q = f.q?.toLowerCase();
  return rows
    .filter(
      (r) =>
        (!q || r.organization.toLowerCase().includes(q)) &&
        (!f.division || r.division === f.division) &&
        (!f.stage || r.stage === f.stage) &&
        (!f.tier || r.tier === f.tier) &&
        (!f.kind || r.kind === f.kind) &&
        (!f.market || r.marketId === f.market),
    )
    .map((r) => ({ ...r, score: scoreOpportunity(r.scores, weights) }))
    .sort(
      (a, b) =>
        (b.score.total ?? -1) - (a.score.total ?? -1) ||
        a.priority - b.priority ||
        a.organization.localeCompare(b.organization),
    );
}

const CLOSED = new Set(["declined", "terminated", "inactive"]);
export const isOpen = (r: Pick<PortfolioRow, "stage">) => !CLOSED.has(r.stage);
