import { describe, expect, it } from "vitest";
import { annualSummary, type ValueEntry } from "@/lib/economics/value";
import { SCENARIOS, runScenario, sensitivity } from "@/lib/economics/scenarios";

describe("scenario engine", () => {
  it("reproduces the brief's reference arithmetic", () => {
    const brief = SCENARIOS.find((s) => s.id === "brief")!;
    const r = runScenario(brief.a);
    // 500 × $25,000 and 500 × 8% × $150,000
    expect(r.membershipRevenue).toBe(12_500_000);
    expect(r.commissionRevenue).toBeCloseTo(6_000_000, 6);
    expect(r.totalRunRate).toBeCloseTo(18_500_000, 6);
  });

  it("per-tier fees sum to the total", () => {
    const r = runScenario(SCENARIOS.find((s) => s.id === "base")!.a);
    const sum = r.byTier.reduce((a, t) => a + t.fees, 0);
    expect(sum).toBeCloseTo(r.membershipRevenue, 6);
  });

  it("flags an unbalanced tier mix and optimistic assumptions", () => {
    const a = SCENARIOS[1]!.a;
    const r = runScenario({
      ...a,
      tiers: a.tiers.map((t) => ({ ...t, mix: t.mix * 2 })),
      commissionableShare: 0.9,
    });
    expect(r.warnings.join(" ")).toMatch(/normalized/);
    expect(r.warnings.join(" ")).toMatch(/most spend/);
  });

  it("sensitivity moves monotonically with commissionable share", () => {
    const rows = sensitivity(SCENARIOS[2]!.a, "commissionableShare");
    for (let i = 1; i < rows.length; i++)
      expect(rows[i]!.totalRunRate).toBeGreaterThan(rows[i - 1]!.totalRunRate);
  });
});

describe("member value", () => {
  const e = (over: Partial<ValueEntry>): ValueEntry => ({
    id: "x",
    occurredOn: "2027-03-01",
    kind: "rate_saving",
    description: "",
    amountMinor: 10_000,
    currency: "USD",
    basis: "verified",
    evidenceRef: "INV-1",
    availabilityDependent: false,
    ...over,
  });

  it("counts as verified only documented, day-independent value", () => {
    const s = annualSummary(
      [
        e({}),
        e({ evidenceRef: null }),
        e({ kind: "upgrade", availabilityDependent: true }),
        e({ currency: "EUR" }),
        e({ occurredOn: "2026-12-31" }),
      ],
      2027,
      "USD",
      2_500_000,
    );
    expect(s.verifiedMinor).toBe(10_000);
    expect(s.estimatedMinor).toBe(20_000);
    expect(s.excluded).toBe(1);
    expect(s.entries).toBe(3);
    expect(s.verifiedMultiple).toBe(0);
  });
});
