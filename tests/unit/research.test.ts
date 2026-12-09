import { describe, expect, it } from "vitest";
import { fromProgramRecord, fromReferral, normalizeFile, text } from "@/lib/research/normalize";
import { DEFAULT_MARKET_WEIGHTS, parseMarketWeights, scoreMarket } from "@/lib/commercial/markets";

describe("research normalizer", () => {
  it("turns unknown terms into null, never invented values", () => {
    expect(text("Requires direct discussion")).toBeNull();
    expect(text("  n/a ")).toBeNull();
    expect(text("Not published")).toBeNull();
    expect(text("10% on room revenue")).toBe("10% on room revenue");
  });

  it("maps a programme record with evidence basis and well-formed scores only", () => {
    const r = fromProgramRecord("hospitality", {
      id: "Example Hotels",
      company: "Example Hotels",
      website: "https://example.com",
      division: "distribution",
      tier_fit: "strategic",
      commission: "Requires direct discussion",
      api: "partner_only",
      integration_complexity: "bogus",
      pursue_at: "n/a",
      evidence: [
        {
          claim: "Runs an advisor programme",
          source_url: "https://example.com/p",
          basis: "stated",
        },
        { claim: "Probably pays 10%", source_url: "", basis: "stated" },
      ],
      scores: {
        member_value: { value: 4, basis: "evidence" },
        brand_alignment: { value: 9, basis: "evidence" },
      },
      verified_on: "2026-12-01",
    });
    expect(r).not.toBeNull();
    expect(r!.kind).toBe("distribution");
    expect(r!.tier).toBe("strategic");
    expect(r!.pursueAt).toBeNull();
    expect(r!.program!.commission).toBeNull();
    expect(r!.program!.api).toBe("partner_only");
    expect(r!.program!.integrationComplexity).toBeNull();
    expect(r!.evidence.map((e) => e.basis)).toEqual(["stated", "inferred"]);
    expect(Object.keys(r!.scores)).toEqual(["member_value"]);
    expect(r!.ref).toBe("hospitality-example-hotels");
  });

  it("keeps referral sources as organizations with a direct pathway", () => {
    const r = fromReferral("south-florida-referrals", {
      id: "x",
      organization: "Example Realty",
      type: "real_estate",
      priority: 1,
      evidence: [{ claim: "Office in Miami", source_url: "https://example.com" }],
    });
    expect(r!.kind).toBe("referral");
    expect(r!.priority).toBe(1);
    expect(r!.marketSlug).toBe("miami");
  });

  it("drops duplicates and rows without an organization", () => {
    const rows = normalizeFile("south-florida-referrals.json", [
      { id: "a", organization: "A" },
      { id: "a", organization: "A again" },
      { id: "b" },
    ]);
    expect(rows).toHaveLength(1);
  });
});

describe("market scoring", () => {
  it("reports unscored criteria instead of counting them as zero", () => {
    const res = scoreMarket({ demand: { value: 5, basis: "evidence" } }, DEFAULT_MARKET_WEIGHTS);
    expect(res.total).toBe(100);
    expect(res.missing).toContain("affluence");
    expect(res.inferenceShare).toBe(0);
  });

  it("accepts only integer weights 0–100 from the query string", () => {
    const w = parseMarketWeights({ w_demand: "50", w_yacht: "-3", w_aviation: "abc" });
    expect(w.demand).toBe(50);
    expect(w.yacht).toBe(DEFAULT_MARKET_WEIGHTS.yacht);
    expect(w.aviation).toBe(DEFAULT_MARKET_WEIGHTS.aviation);
  });
});
