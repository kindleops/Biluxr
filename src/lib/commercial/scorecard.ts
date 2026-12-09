import type { PortfolioRow } from "@/lib/data/ops/commercial";

/**
 * The operating scorecard (Phase III §35). Each line counts only what the
 * records prove: research needs evidence on file, a relationship needs its
 * stage, an agreement needs a signature. Targets are objectives, not results.
 */
export interface ScorecardLine {
  key: string;
  label: string;
  target: number;
  actual: number | null;
  basis: string;
}

const ESTABLISHED = new Set(["agreement", "integration", "active"]);

export function scorecard(rows: PortfolioRow[], miamiMarketId: string | null): ScorecardLine[] {
  const researched = rows.filter((r) => r.evidenceCount > 0);
  return [
    {
      key: "global",
      label: "Global opportunities researched",
      target: 500,
      actual: researched.length,
      basis: "Relationships with at least one piece of cited evidence.",
    },
    {
      key: "distribution",
      label: "Distribution programmes evaluated",
      target: 20,
      actual: researched.filter((r) => r.kind === "distribution").length,
      basis: "Distribution relationships with evidence on file.",
    },
    {
      key: "south_florida",
      label: "South Florida provider prospects",
      target: 150,
      actual: researched.filter((r) => r.kind === "supplier" && r.marketId === miamiMarketId)
        .length,
      basis: "Supplier relationships in the Miami market with evidence.",
    },
    {
      key: "direct",
      label: "Direct provider opportunities",
      target: 100,
      actual: researched.filter(
        (r) => r.kind === "supplier" && (r.tier === "preferred" || r.tier === "strategic"),
      ).length,
      basis: "Suppliers at preferred or strategic tier, with evidence.",
    },
    {
      key: "distribution_established",
      label: "Distribution relationships established",
      target: 5,
      actual: rows.filter((r) => r.kind === "distribution" && ESTABLISHED.has(r.stage)).length,
      basis: "Distribution relationships at agreement, integration or active.",
    },
    {
      key: "preferred_agreements",
      label: "Preferred partner agreements",
      target: 25,
      actual: rows.filter((r) => r.kind === "supplier" && r.signedAgreement).length,
      basis: "Suppliers with a signed, current agreement on record.",
    },
    {
      key: "referral",
      label: "Referral relationships",
      target: 100,
      actual: rows.filter((r) => r.kind === "referral" && ESTABLISHED.has(r.stage)).length,
      basis:
        "Referral relationships at agreement or beyond. Identified referrals are counted below.",
    },
    {
      key: "referral_identified",
      label: "Referral opportunities identified",
      target: 100,
      actual: researched.filter((r) => r.kind === "referral").length,
      basis: "Referral relationships with evidence on file.",
    },
    {
      key: "founders",
      label: "Paying founding members",
      target: 25,
      actual: null,
      basis: "Not measurable: no payment processor is connected, so no payment is recorded.",
    },
  ];
}
