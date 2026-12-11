/**
 * Commercial prioritization of batch one (Phase VI §03).
 *
 * Every score is a judgement, 1 (worst) to 5 (best), made from the evidence in
 * research/phase5 (published programmes, contact routes, terms). "Cost" and
 * "regulatory" are scored so that 5 means cheapest and simplest. Nothing here
 * predicts a reply; it decides where the founder's time goes first.
 */

export const PRIORITY_CRITERIA = [
  { key: "response", label: "Likelihood of a meaningful response", weight: 15 },
  { key: "speed", label: "Speed to an operational relationship", weight: 15 },
  { key: "memberValue", label: "Member value", weight: 15 },
  { key: "compatibility", label: "Commercial compatibility", weight: 15 },
  { key: "cost", label: "Initial cost (5 = none)", weight: 5 },
  { key: "leverage", label: "Long-term strategic leverage", weight: 10 },
  { key: "regulatory", label: "Regulatory simplicity (5 = simple)", weight: 10 },
  { key: "revenue", label: "Potential revenue", weight: 5 },
  { key: "reliability", label: "Operational reliability", weight: 10 },
] as const;

export type CriterionKey = (typeof PRIORITY_CRITERIA)[number]["key"];
export type Scores = Record<CriterionKey, 1 | 2 | 3 | 4 | 5>;
export type Coverage = "hotels" | "aviation" | "villas" | "chauffeur" | "experiences" | "dining";

export interface Opportunity {
  /** Matches the prepared draft's organization (prefix match). */
  organization: string;
  set: "suppliers" | "providers" | "referrals";
  coverage?: Coverage;
  scores: Scores;
  basis: string;
}

const s = (
  response: number,
  speed: number,
  memberValue: number,
  compatibility: number,
  cost: number,
  leverage: number,
  regulatory: number,
  revenue: number,
  reliability: number,
) =>
  ({
    response,
    speed,
    memberValue,
    compatibility,
    cost,
    leverage,
    regulatory,
    revenue,
    reliability,
  }) as Scores;

export const OPPORTUNITIES: Opportunity[] = [
  // ── Distribution (11) ──
  {
    organization: "Fora",
    set: "suppliers",
    coverage: "hotels",
    scores: s(4, 4, 5, 4, 4, 5, 3, 4, 4),
    basis:
      "Highest compatibility score (70/100); $299, minutes to apply; hotel programmes are the core member benefit.",
  },
  {
    organization: "Gifted Travel Network",
    set: "suppliers",
    coverage: "hotels",
    scores: s(4, 2, 5, 3, 2, 4, 3, 4, 4),
    basis:
      "Widest programme list and published Florida registration; cohort start and unpublished tuition slow it.",
  },
  {
    organization: "Departure Lounge",
    set: "suppliers",
    coverage: "hotels",
    scores: s(3, 3, 5, 2, 3, 4, 3, 4, 4),
    basis:
      "Published $250–500k first-year expectation and host-owned leads conflict with the model.",
  },
  {
    organization: "Blacklane",
    set: "suppliers",
    coverage: "chauffeur",
    scores: s(5, 5, 4, 4, 5, 3, 4, 2, 5),
    basis:
      "Self-serve agency account, approval in 1–3 business days, no fee, Miami covered; 10% commission.",
  },
  {
    organization: "Linear Air",
    set: "suppliers",
    coverage: "aviation",
    scores: s(4, 4, 4, 4, 5, 3, 2, 4, 4),
    basis:
      "Published partner programme, 5–8%, no fees, operator documents checked per trip; Part 295 questions remain.",
  },
  {
    organization: "Wheels Up",
    set: "suppliers",
    coverage: "aviation",
    scores: s(3, 3, 4, 3, 5, 3, 2, 3, 4),
    basis: "No upfront fees; quote route by email; capacity disclosure per quote.",
  },
  {
    organization: "Air Charter Service",
    set: "suppliers",
    coverage: "aviation",
    scores: s(3, 3, 3, 3, 5, 3, 2, 3, 4),
    basis: "Groups, large cabins and empty-leg alerts; compensation unpublished.",
  },
  {
    organization: "Le Collectionist",
    set: "suppliers",
    coverage: "villas",
    scores: s(4, 3, 4, 3, 5, 3, 4, 4, 4),
    basis: "Travel-partner form; own teams on site in Europe; commission terms to confirm.",
  },
  {
    organization: "Villas of Distinction",
    set: "suppliers",
    coverage: "villas",
    scores: s(4, 3, 4, 3, 5, 3, 4, 4, 4),
    basis: "Named partner contact; Caribbean and Mexico villas a short flight from Miami.",
  },
  {
    organization: "F1 Experiences",
    set: "suppliers",
    coverage: "experiences",
    scores: s(3, 3, 4, 3, 5, 2, 4, 3, 4),
    basis:
      "Reseller programme names concierge services; Miami Grand Prix is an early likely request.",
  },
  {
    organization: "Context Travel",
    set: "suppliers",
    coverage: "experiences",
    scores: s(4, 5, 3, 4, 5, 2, 5, 2, 5),
    basis:
      "Online advisor sign-up with published commission and pricing; bookable the day an account exists.",
  },
  // ── Direct providers (10) ──
  {
    organization: "The Setai",
    set: "providers",
    coverage: "hotels",
    scores: s(3, 2, 5, 3, 5, 4, 5, 3, 4),
    basis: "Benchmark Miami Beach address; benefits likely need the host affiliation first.",
  },
  {
    organization: "Acqualina",
    set: "providers",
    coverage: "hotels",
    scores: s(3, 2, 4, 3, 5, 3, 5, 3, 4),
    basis: "Named group-sales contact; leisure partnership may sit elsewhere.",
  },
  {
    organization: "The Boca Raton",
    set: "providers",
    coverage: "hotels",
    scores: s(4, 3, 4, 4, 5, 3, 5, 3, 4),
    basis: "Publishes a practical travel-advisor page and a leisure-sales route.",
  },
  {
    organization: "Faena",
    set: "providers",
    coverage: "hotels",
    scores: s(2, 2, 4, 3, 5, 3, 5, 3, 4),
    basis: "Only an events inbox is published; may not reach leisure sales.",
  },
  {
    organization: "Pier Sixty-Six",
    set: "providers",
    coverage: "hotels",
    scores: s(3, 2, 3, 3, 5, 3, 5, 3, 4),
    basis: "Marina is distinctive; general inbox.",
  },
  {
    organization: "The Breakers",
    set: "providers",
    coverage: "hotels",
    scores: s(3, 2, 4, 3, 5, 4, 5, 3, 5),
    basis: "Family-owned, events in-house; general inbox.",
  },
  {
    organization: "Villazzo",
    set: "providers",
    coverage: "villas",
    scores: s(4, 4, 4, 4, 5, 3, 4, 4, 3),
    basis: "Miami Beach villas with hotel service; referral commission is a normal arrangement.",
  },
  {
    organization: "Groot Hospitality",
    set: "providers",
    coverage: "dining",
    scores: s(3, 4, 4, 4, 5, 4, 5, 1, 3),
    basis:
      "One relationship covers many of the city's most requested tables; no contract needed for a named contact.",
  },
  {
    organization: "L'Atelier",
    set: "providers",
    coverage: "dining",
    scores: s(4, 4, 4, 4, 5, 3, 5, 1, 4),
    basis: "Dedicated coordinator per private booking; jet and yacht catering.",
  },
  {
    organization: "Tropic Ocean Airways",
    set: "providers",
    coverage: "aviation",
    scores: s(4, 3, 4, 3, 5, 3, 2, 3, 4),
    basis: "Invites Preferred Partners publicly; operator keeps operational control.",
  },
  // ── Referral relationships (10) ──
  {
    organization: "Related Group",
    set: "referrals",
    scores: s(2, 2, 5, 3, 4, 5, 4, 5, 3),
    basis: "Several towers handing over; a general condominium inbox and a large organisation.",
  },
  {
    organization: "Cipriani Residences",
    set: "referrals",
    scores: s(3, 3, 5, 4, 5, 4, 4, 4, 3),
    basis:
      "397 residences with summer 2027 occupancy: a dated, concentrated arrival of new households.",
  },
  {
    organization: "Four Seasons Private Residences",
    set: "referrals",
    scores: s(3, 3, 5, 4, 5, 4, 4, 4, 3),
    basis: "70 waterfront homes; small owner group, many new to the Grove.",
  },
  {
    organization: "ONE Sotheby",
    set: "referrals",
    scores: s(3, 3, 4, 4, 5, 4, 3, 3, 3),
    basis:
      "Relocation team publishes a settling-in stage; unpaid introductions only (brokerage referral rules).",
  },
  {
    organization: "Bessemer Trust",
    set: "referrals",
    scores: s(2, 1, 5, 3, 5, 5, 3, 4, 3),
    basis: "Ideal households, but gift and referral policies make it slow; long-term relationship.",
  },
  {
    organization: "Northrop & Johnson",
    set: "referrals",
    scores: s(3, 3, 4, 4, 5, 3, 3, 3, 3),
    basis: "Reciprocal shore-side introductions; yacht broker rules apply to any terms.",
  },
  {
    organization: "Jet Linx",
    set: "referrals",
    scores: s(3, 3, 4, 3, 5, 3, 2, 3, 3),
    basis: "Base teams know clients personally; charter rules constrain any terms.",
  },
  {
    organization: "Chief of Staff Network",
    set: "referrals",
    scores: s(4, 4, 4, 4, 4, 4, 5, 3, 3),
    basis:
      "Published partnership form; members handle principals' logistics; a practical session costs only time.",
  },
  {
    organization: "The Collection",
    set: "referrals",
    scores: s(3, 3, 4, 4, 5, 3, 5, 3, 3),
    basis: "Showroom teams meet newly arrived owners; reciprocal, unpaid.",
  },
  {
    organization: "The Bath Club",
    set: "referrals",
    scores: s(3, 3, 5, 4, 5, 4, 5, 3, 3),
    basis: "Members are exactly the households Biluxr serves; quiet, unpaid, reciprocal.",
  },
];

export function priorityScore(scores: Scores): number {
  const total = PRIORITY_CRITERIA.reduce((sum, c) => sum + scores[c.key] * c.weight, 0);
  return Math.round(total / 5); // out of 100
}

export function opportunityFor(organization: string): Opportunity | undefined {
  return OPPORTUNITIES.find((o) => organization.startsWith(o.organization));
}

export function ranked(set?: Opportunity["set"]) {
  return OPPORTUNITIES.filter((o) => !set || o.set === set)
    .map((o) => ({ ...o, score: priorityScore(o.scores) }))
    .sort((a, b) => b.score - a.score || a.organization.localeCompare(b.organization));
}

export interface Play {
  organization: string;
  nextAction: string;
  outcome: string;
  negotiation: string;
  alternative: string;
  followUp: string;
  owner: string;
}

/**
 * The five relationships that establish legitimate supplier coverage fastest:
 * the best-scored option in each of the five service categories a founding
 * member uses first, in score order (dining tables are booked direct
 * meanwhile).
 */
export const SUPPLIER_PLAYS: Play[] = [
  {
    organization: "Blacklane",
    nextAction:
      "Send the informational inquiry; after counsel reads the arbitration clause and the entity exists, register the agency account (a separate authorization).",
    outcome:
      "An approved agency account and one internal test ride, Miami International to Miami Beach.",
    negotiation:
      "Confirm the agency may add its own service fee and that passengers receive no Blacklane marketing.",
    alternative:
      "A licensed Miami car service paid directly by the member, booked by the concierge.",
    followUp: "Day 7, then day 14; stop after the second.",
    owner: "Founder (sends); Compliance reviewer (terms)",
  },
  {
    organization: "Fora",
    nextAction:
      "Send the 14-question inquiry; classify every answer with the Fora evaluation framework.",
    outcome:
      "Written answers that permit the entity brand, a membership fee and member ownership; then an application.",
    negotiation:
      "Biluxr contracts under its own name, keeps member relationships on exit, and may hold several advisor accounts below the Agencies threshold.",
    alternative: "Gifted Travel Network (inquiry sent the same day); Departure Lounge third.",
    followUp: "Day 7, then day 14.",
    owner: "Founder; Hospitality & Residences specialist (analysis)",
  },
  {
    organization: "Context Travel",
    nextAction:
      "Send the advisor question; open the advisor account once the host affiliation decision is made.",
    outcome: "A working advisor account for private guided days in Rome, Paris and elsewhere.",
    negotiation: "Commission on added car and boat services; route for custom requests.",
    alternative:
      "Book at the published price on the member's behalf without commission, disclosed.",
    followUp: "Day 7, then day 14.",
    owner: "Concierge Operations specialist",
  },
  {
    organization: "Villazzo",
    nextAction: "Send the note asking how Villazzo works with concierge partners.",
    outcome:
      "A written referral arrangement for Miami Beach villa stays with hotel-style service, the member paying Villazzo directly.",
    negotiation:
      "Commission terms in writing, protection if a member later books direct, and a named contact for short-notice requests.",
    alternative: "Villas of Distinction for the Caribbean; Le Collectionist for Europe.",
    followUp: "Day 7, then day 18.",
    owner: "Founder; Hospitality & Residences specialist",
  },
  {
    organization: "Linear Air",
    nextAction:
      "Send the Travel Partner inquiry; take the Part 295 questions to aviation counsel before signing anything.",
    outcome:
      "A Travel Partner Agreement in which Linear contracts with and takes payment from the member.",
    negotiation:
      "Commission on cancellations converted to credit; approved wording for introducing Linear to members.",
    alternative:
      "Wheels Up agency route for the same request; Air Charter Service for groups and international trips.",
    followUp: "Day 7, then day 14.",
    owner: "Founder; Aviation & Mobility specialist (comparison)",
  },
];

/** The five referral organizations most likely to produce qualified introductions: the top five by score. */
export const REFERRAL_PLAYS: Play[] = [
  {
    organization: "Chief of Staff Network",
    nextAction: "Submit the partnership form; offer the practical session for the Miami community.",
    outcome: "A scheduled session and a partnership conversation.",
    negotiation:
      "No sales pitch in the session; any sponsorship cost is a separate spending authorization.",
    alternative: "Local executive-assistant and family-office networks.",
    followUp: "Day 10, then day 28.",
    owner: "Founder; Membership & Growth specialist",
  },
  {
    organization: "The Bath Club",
    nextAction: "Send the note to the membership office.",
    outcome:
      "A quiet, reciprocal introduction arrangement with no fees and no marketing to club members.",
    negotiation: "Biluxr never markets to club members; introductions only when a member asks.",
    alternative: "Another Miami Beach private club with a membership office.",
    followUp: "Day 10, then day 24.",
    owner: "Founder",
  },
  {
    organization: "Cipriani Residences",
    nextAction:
      "Send the note asking for the person who plans buyer move-in; offer a meeting at the sales gallery.",
    outcome:
      "A conversation with the buyer-experience lead and a pilot for a few households arriving in 2027.",
    negotiation:
      "A developer-funded founding membership for qualified buyers; consent-based introductions both ways; no fee to Biluxr for referrals.",
    alternative: "Offer the same programme to Four Seasons Private Residences or Related Group.",
    followUp: "Day 7, then day 21.",
    owner: "Founder; Membership & Growth specialist",
  },
  {
    organization: "Four Seasons Private Residences",
    nextAction: "Send the note; request a short meeting at the sales gallery.",
    outcome: "An agreed way for the sales team to mention Biluxr to owners at closing.",
    negotiation:
      "Biluxr complements residence services, never duplicates them; introductions only with consent.",
    alternative: "A conversation with the brokerage handling resales in the building.",
    followUp: "Day 7, then day 21.",
    owner: "Founder",
  },
  {
    organization: "The Collection",
    nextAction: "Send the note to client relations at the Coral Gables showroom.",
    outcome: "Showroom teams mention Biluxr to newly arrived owners who ask, with their consent.",
    negotiation:
      "Reciprocal and unpaid; Biluxr never markets to their clients and sends introductions back.",
    alternative: "The client-relations teams of other Miami dealer groups.",
    followUp: "Day 7, then day 21.",
    owner: "Founder",
  },
];
