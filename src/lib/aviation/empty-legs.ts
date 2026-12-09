/**
 * Empty-leg matching. An empty leg is a repositioning flight an operator
 * may sell; it can be cancelled or retimed by the operator at any point.
 *
 * Rules this module enforces:
 * - Biluxr does not operate aircraft. Every leg names its operator, and the
 *   operator (holding the air carrier certificate) is the one who confirms.
 * - A match is a suggestion for staff review. Nothing here books, holds or
 *   prices a flight, and a member is matched only if they opted in.
 * - Until an operator confirms in writing, a leg is "unconfirmed" and is not
 *   shown to members as available.
 * - Without a real feed, only labelled test legs exist.
 */

export interface EmptyLeg {
  id: string;
  /** The certificated operator, named as the operator publishes it. */
  operator: string;
  operatorCertificate: string | null;
  aircraftType: string;
  seats: number;
  from: string;
  to: string;
  /** Earliest and latest departure the operator has said it can fly (UTC). */
  departWindowStart: string;
  departWindowEnd: string;
  /** The operator's published price, if any, with its currency. */
  price: { amountMinor: number; currency: string } | null;
  source: {
    kind: "feed" | "operator_email" | "broker_portal" | "test";
    name: string;
    receivedAt: string;
  };
  /** Only an operator's written confirmation sets this. */
  operatorConfirmedAt: string | null;
  expiresAt: string;
}

export interface FlightPreferences {
  memberId: string;
  /** The member has opted in to empty-leg suggestions. */
  consent: boolean;
  homeAirports: string[];
  routes: { from: string; to: string }[];
  /** Days either side of the operator's window the member will accept. */
  flexibilityDays: number;
  minSeats: number;
}

export interface EmptyLegMatch {
  legId: string;
  memberId: string;
  score: number;
  reasons: string[];
  /** Always "staff_review": a match is never sent or booked automatically. */
  next: "staff_review";
  memberVisible: boolean;
}

/** Airports a member would reasonably accept for one another. */
export const METRO_AIRPORTS: Record<string, string[]> = {
  "south-florida": ["MIA", "OPF", "TMB", "FLL", "FXE", "BCT", "PBI"],
  "new-york": ["JFK", "LGA", "EWR", "TEB", "HPN", "MMU"],
  "los-angeles": ["LAX", "VNY", "BUR", "SMO", "SNA"],
  london: ["LHR", "LGW", "LCY", "LTN", "STN", "FAB", "BQH", "NHT"],
  paris: ["CDG", "ORY", "LBG"],
  "cote-d-azur": ["NCE", "CEQ"],
  aspen: ["ASE", "EGE"],
  "las-vegas": ["LAS", "HND", "VGT"],
  geneva: ["GVA"],
  zurich: ["ZRH"],
  dubai: ["DXB", "DWC"],
};

const metroOf = (code: string) =>
  Object.entries(METRO_AIRPORTS).find(([, list]) => list.includes(code.toUpperCase()))?.[0];

function sameArea(a: string, b: string): "exact" | "metro" | null {
  if (a.toUpperCase() === b.toUpperCase()) return "exact";
  const m = metroOf(a);
  return m && m === metroOf(b) ? "metro" : null;
}

const DAY = 86_400_000;

export function isLive(leg: EmptyLeg, now: Date): boolean {
  return (
    Date.parse(leg.expiresAt) > now.getTime() && Date.parse(leg.departWindowEnd) > now.getTime()
  );
}

/**
 * Matches legs against members' preferences. Members without consent are
 * never matched. Results are sorted by score and are for staff review only.
 */
export function matchEmptyLegs(
  legs: EmptyLeg[],
  prefs: FlightPreferences[],
  now: Date,
): EmptyLegMatch[] {
  const out: EmptyLegMatch[] = [];
  for (const leg of legs) {
    if (!isLive(leg, now)) continue;
    for (const p of prefs) {
      if (!p.consent || leg.seats < p.minSeats) continue;
      let best: { score: number; reasons: string[] } | null = null;
      const candidates = [
        ...p.routes,
        ...p.homeAirports.map((h) => ({ from: h, to: "*" })),
        ...p.homeAirports.map((h) => ({ from: "*", to: h })),
      ];
      for (const r of candidates) {
        const fromMatch = r.from === "*" ? "any" : sameArea(r.from, leg.from);
        const toMatch = r.to === "*" ? "any" : sameArea(r.to, leg.to);
        if (!fromMatch || !toMatch) continue;
        const reasons: string[] = [];
        let score = 0;
        const add = (points: number, reason: string) => {
          score += points;
          reasons.push(reason);
        };
        if (fromMatch === "exact") add(40, `Departs ${leg.from}`);
        else if (fromMatch === "metro") add(30, `Departs near ${r.from} (${leg.from})`);
        if (toMatch === "exact") add(40, `Arrives ${leg.to}`);
        else if (toMatch === "metro") add(30, `Arrives near ${r.to} (${leg.to})`);
        if (fromMatch === "any" || toMatch === "any") score -= 15;
        if (!best || score > best.score) best = { score, reasons };
      }
      if (!best || best.score < 40) continue;

      const windowStart = Date.parse(leg.departWindowStart);
      const daysOut = (windowStart - now.getTime()) / DAY;
      const windowDays = (Date.parse(leg.departWindowEnd) - windowStart) / DAY;
      if (windowDays + p.flexibilityDays < 0) continue;
      if (daysOut <= 2) best.reasons.push("Departs within two days");
      best.score += Math.min(20, Math.round((windowDays + p.flexibilityDays) * 4));

      out.push({
        legId: leg.id,
        memberId: p.memberId,
        score: Math.max(0, Math.min(100, best.score)),
        reasons: best.reasons,
        next: "staff_review",
        memberVisible: leg.operatorConfirmedAt !== null && leg.source.kind !== "test",
      });
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Fictional, labelled legs for development. Never shown as real. */
export function testEmptyLegs(now: Date): EmptyLeg[] {
  const at = (days: number) => new Date(now.getTime() + days * DAY).toISOString();
  const source = { kind: "test" as const, name: "Test fixture (fictional)", receivedAt: at(0) };
  return [
    {
      id: "test-leg-1",
      operator: "Test Operator A (fictional)",
      operatorCertificate: null,
      aircraftType: "Midsize jet (test)",
      seats: 7,
      from: "TEB",
      to: "OPF",
      departWindowStart: at(3),
      departWindowEnd: at(4),
      price: null,
      source,
      operatorConfirmedAt: null,
      expiresAt: at(3),
    },
    {
      id: "test-leg-2",
      operator: "Test Operator B (fictional)",
      operatorCertificate: null,
      aircraftType: "Light jet (test)",
      seats: 5,
      from: "PBI",
      to: "ASE",
      departWindowStart: at(6),
      departWindowEnd: at(6.5),
      price: null,
      source,
      operatorConfirmedAt: null,
      expiresAt: at(5),
    },
  ];
}
