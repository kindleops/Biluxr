import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  AGREEMENT_TRANSITIONS,
  DEFAULT_WEIGHTS,
  OUTREACH_FRAMEWORKS,
  frameworkFor,
  normalizeWeights,
  scoreOpportunity,
} from "@/lib/domain/commercial";
import { AGREEMENT_STATUSES, SCORE_CRITERIA, type OpportunityScores } from "@/lib/domain/types";
import { usesBannedWord } from "@/lib/brand/banned-words";

const SQL = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261210000100_phase3_commercial.sql"),
  "utf8",
);

describe("agreement lifecycle matches the database", () => {
  it("is identical", () => {
    const start = SQL.indexOf("function public.agreement_transition_allowed(");
    const body = SQL.slice(start, SQL.indexOf("$$;", start));
    const graph: Record<string, string[]> = {};
    for (const m of body.matchAll(/when '([a-z_]+)'\s+then (p_to in \(([^)]*)\)|false)/g))
      graph[m[1]!] = [...(m[3] ?? "").matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!).sort();
    for (const s of AGREEMENT_STATUSES)
      expect([...AGREEMENT_TRANSITIONS[s]].sort(), s).toEqual(graph[s] ?? []);
  });
  it("lists the statuses the table allows", () => {
    const check = SQL.match(/status in \('draft', 'legal_review'[^)]*\)/)?.[0] ?? "";
    expect([...check.matchAll(/'([a-z_]+)'/g)].map((x) => x[1])).toEqual([...AGREEMENT_STATUSES]);
  });
});

describe("opportunity scoring", () => {
  const all = (value: number, basis: "evidence" | "inference"): OpportunityScores =>
    Object.fromEntries(SCORE_CRITERIA.map((c) => [c, { value, basis }]));

  it("uses the founding weights, which sum to 100", () => {
    expect(Object.values(DEFAULT_WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100);
    expect(DEFAULT_WEIGHTS.member_value).toBe(25);
  });
  it("is null until every criterion is scored", () => {
    const r = scoreOpportunity({ member_value: { value: 5, basis: "evidence" } });
    expect(r.total).toBeNull();
    expect(r.missing).toHaveLength(6);
  });
  it("weights member value most", () => {
    const strongMember = {
      ...all(2, "inference"),
      member_value: { value: 5, basis: "inference" as const },
    };
    const strongRevenue = {
      ...all(2, "inference"),
      revenue_potential: { value: 5, basis: "inference" as const },
    };
    expect(scoreOpportunity(strongMember).total!).toBeGreaterThan(
      scoreOpportunity(strongRevenue).total!,
    );
  });
  it("separates what rests on evidence from inference", () => {
    expect(scoreOpportunity(all(5, "evidence"))).toMatchObject({
      total: 100,
      evidenced: 100,
      inferenceShare: 0,
    });
    expect(scoreOpportunity(all(5, "inference"))).toMatchObject({
      total: 100,
      evidenced: 0,
      inferenceShare: 1,
    });
  });
  it("ignores malformed weights", () => {
    expect(normalizeWeights({ member_value: -3, coverage: 40 })).toMatchObject({
      member_value: 25,
      coverage: 40,
    });
  });
});

describe("outreach frameworks", () => {
  it("choose by relationship kind and division", () => {
    expect(frameworkFor("distribution", null).key).toBe("distribution");
    expect(frameworkFor("supplier", "aviation").key).toBe("aviation");
    expect(frameworkFor("supplier", "hospitality").key).toBe("hotel");
    expect(frameworkFor("referral", "private").key).toBe("referral");
  });
  it("never claim aircraft operation and use no banned words", () => {
    for (const f of OUTREACH_FRAMEWORKS) {
      const text = [f.opening, ...f.whatWeOffer, f.whatWeAsk].join(" ");
      expect(usesBannedWord(text), f.key).toBe(false);
    }
    expect(frameworkFor("supplier", "aviation").opening).toMatch(/does not operate aircraft/);
  });
});
