import costs from "../../../research/phase4/launch-costs.json";

/**
 * Launch economics for the founding cohort. Three things are kept apart on
 * purpose, because confusing them is the most common way a launch plan lies:
 *
 *  - **Cash collected**: money that has reached the bank. Only the payments
 *    ledger knows it; this module never computes it.
 *  - **Recognized revenue**: a fee earned over the term it covers (an annual
 *    fee paid in January is one twelfth earned each month).
 *  - **Annualized run rate**: members × annual fee. A modelled number.
 *
 * Every cost line cites a row in research/phase4/launch-costs.json. Supplier
 * commission is excluded from break-even: no partner agreement exists, so no
 * commission can be assumed.
 */

type CostItem = (typeof costs.items)[number];
const ITEMS = new Map<string, CostItem>(costs.items.map((i) => [i.id, i]));
export const COSTS_VERIFIED_ON = costs.verified_on;

function item(id: string): CostItem {
  const found = ITEMS.get(id);
  if (!found) throw new Error(`Unknown launch-cost item: ${id}`);
  return found;
}

/** Low or high end of a sourced range. Unknown amounts are reported, not filled. */
function amount(id: string, end: "low" | "high"): number | null {
  const i = item(id);
  const v = end === "low" ? i.low : i.high;
  return typeof v === "number" ? v : null;
}

// ── Founding offers ────────────────────────────────────────────────────────

export interface FoundingOffer {
  slug: string;
  name: string;
  annualFee: number;
  initiationFee: number;
  /** Seats offered in the founding cohort. */
  seats: number;
  /** Concierge hours per member per year the offer implies. */
  serviceHours: number;
  term: string;
  includes: string[];
  /** What the offer must not be sold as. */
  limits: string[];
}

/**
 * Proposals for the founder's decision. None is published, invoiced or quoted
 * until the founder records the decision on the Activation Desk. Fees sit
 * below the internal tier hypotheses (Select $25,000 / Black $100,000 /
 * Private $250,000) in exchange for joining before the service is proven.
 */
export const FOUNDING_OFFERS: FoundingOffer[] = [
  {
    slug: "founding",
    name: "Founding Membership",
    annualFee: 15_000,
    initiationFee: 0,
    seats: 20,
    // Phase V planning hours (src/lib/economics/corrected.ts); Phase IV assumed 40.
    serviceHours: 80,
    term: "12 months; the founding fee held for two renewals",
    includes: [
      "A named concierge and the South Florida categories that are ready at launch",
      "Founding designation and permanent member number",
      "A standing say in how the service develops during the founding period",
    ],
    limits: [
      "No partner benefit is promised until it is confirmed in writing",
      "Supplier costs are separate and quoted per request",
    ],
  },
  {
    slug: "black",
    name: "Biluxr Black (founding)",
    annualFee: 60_000,
    initiationFee: 0,
    seats: 4,
    serviceHours: 220,
    term: "12 months; the founding fee held for two renewals",
    includes: [
      "A dedicated lifestyle manager",
      "Up to four household members and two delegates",
      "Aviation and residence coordination through disclosed licensed operators",
    ],
    limits: ["Biluxr does not operate aircraft", "Not a payment card"],
  },
  {
    slug: "private",
    name: "Biluxr Private (founding)",
    annualFee: 180_000,
    initiationFee: 0,
    seats: 1,
    serviceHours: 650,
    term: "12 months",
    includes: [
      "A dedicated team for the household or family office",
      "Staff delegates and private-office reporting",
    ],
    limits: ["Accepted only once a second lifestyle manager is hired"],
  },
];

// ── Launch budgets ─────────────────────────────────────────────────────────

export type BudgetScenarioId = "lean" | "moderate" | "accelerated";

export interface BudgetLine {
  label: string;
  /** First-year cash cost; null when the research found no published price. */
  amount: number | null;
  basis: string;
  sources: string[];
}

export interface BudgetScenario {
  id: BudgetScenarioId;
  name: string;
  note: string;
  lines: BudgetLine[];
  /** Fully loaded cost of one service hour in this scenario. */
  costPerServiceHour: number;
  serviceCapacityHours: number;
  /** Card share of fee payments; the rest by ACH. */
  cardShare: number;
}

const line = (
  label: string,
  amountValue: number | null,
  basis: string,
  sources: string[],
): BudgetLine => ({ label, amount: amountValue, basis, sources });

const sum = (ids: string[], end: "low" | "high", times = 1) =>
  ids.reduce((s, id) => s + (amount(id, end) ?? 0) * times, 0);

function staff(roles: { id: string; end: "low" | "high"; count: number }[], onCost: number) {
  return roles.reduce((s, r) => s + (amount(r.id, r.end) ?? 0) * r.count, 0) * onCost;
}

function common(end: "low" | "high"): BudgetLine[] {
  return [
    line(
      "Florida LLC, annual report, local business tax",
      sum(["fl-llc-articles", "fl-llc-annual-report", "miami-dade-lbt"], end),
      "Statutory fees; City of Miami receipt amount unpublished",
      ["fl-llc-articles", "fl-llc-annual-report", "miami-dade-lbt", "city-of-miami-btr"],
    ),
    line(
      "Seller of Travel registration and bond premium",
      sum(["fl-sot-registration", "fl-sot-bond-premium"], end),
      "Registration plus the surety premium; the $25,000 bond is security, not spend",
      ["fl-sot-registration", "fl-sot-bond-premium", "fl-sot-bond-amount"],
    ),
    line(
      "IATAN head-office application and first year",
      sum(["iatan-head-office-application", "iatan-annual-service"], end),
      "Only if the host-agency route needs it",
      ["iatan-head-office-application", "iatan-annual-service"],
    ),
    line(
      "Software (database, hosting, email, monitoring, workspace, domain)",
      sum(
        ["supabase-pro", "vercel-pro", "postmark", "sentry-team", "google-workspace-standard"],
        end,
        12,
      ) + sum(["domain-com"], end),
      "Monthly list prices × 12",
      [
        "supabase-pro",
        "vercel-pro",
        "postmark",
        "sentry-team",
        "google-workspace-standard",
        "domain-com",
      ],
    ),
  ];
}

const LEGAL_HOURLY = amount("legal-fl-avg-hourly", "low") ?? 378;

export const BUDGET_SCENARIOS: BudgetScenario[] = [
  {
    id: "lean",
    name: "Lean",
    note: "The founder serves the first members personally; no hires until revenue. Founder time is unpaid and not counted.",
    costPerServiceHour: 0,
    serviceCapacityHours: 1_200,
    cardShare: 0.2,
    lines: [
      ...common("low"),
      line(
        "Insurance (general liability, professional, cyber)",
        sum(["ins-general-liability", "ins-professional-eo", "ins-cyber"], "low"),
        "Small travel-agency quotes; concierge cover will cost more",
        ["ins-general-liability", "ins-professional-eo", "ins-cyber"],
      ),
      line(
        "Counsel: formation, membership agreement, 8 hours of regulatory review",
        sum(["legal-llc-formation-flat", "legal-membership-agreement"], "low") + 8 * LEGAL_HOURLY,
        "Flat-fee low ends plus hours at the Florida average rate",
        ["legal-llc-formation-flat", "legal-membership-agreement", "legal-fl-avg-hourly"],
      ),
      line("AI usage cap", 50 * 12, "The default $50 monthly cap, fully spent", [
        "claude-opus-5-5-input",
        "claude-opus-5-5-output",
      ]),
      line(
        "Two founding dinners (12 guests) and 60 letterpress invitations",
        2 * 12 * (amount("event-private-dining-pp", "low") ?? 0) +
          60 * (amount("invitation-letterpress", "low") ?? 0),
        "Marketplace per-person rates before tax and service",
        ["event-private-dining-pp", "invitation-letterpress"],
      ),
      line(
        "Member cards (25, NFC metal)",
        25 * (amount("metal-card-nfc", "high") ?? 0),
        "Small-run price",
        ["metal-card-nfc"],
      ),
    ],
  },
  {
    id: "moderate",
    name: "Moderate",
    note: "One experienced lifestyle manager from launch (executive-assistant wage as the proxy), founder leads sales.",
    costPerServiceHour: Math.round(
      ((amount("wage-executive-assistant", "low") ?? 0) * 1.3) / 1_600,
    ),
    serviceCapacityHours: 1_600 + 800,
    cardShare: 0.3,
    lines: [
      ...common("high"),
      line(
        "One lifestyle manager, loaded",
        staff([{ id: "wage-executive-assistant", end: "low", count: 1 }], 1.3),
        "Miami executive-assistant wage, low end, × 1.3 employer on-cost",
        ["wage-executive-assistant", "employer-on-cost"],
      ),
      line(
        "Insurance (general liability, professional, cyber, workers' compensation)",
        sum(
          ["ins-general-liability", "ins-professional-eo", "ins-cyber", "ins-workers-comp"],
          "high",
        ),
        "High ends of small-agency quotes; aviation broker cover unpriced",
        [
          "ins-general-liability",
          "ins-professional-eo",
          "ins-cyber",
          "ins-workers-comp",
          "ins-charter-non-owned-aircraft",
        ],
      ),
      line(
        "Counsel: formation, membership agreement, 20 hours of regulatory review",
        sum(["legal-llc-formation-flat", "legal-membership-agreement"], "high") + 20 * LEGAL_HOURLY,
        "Flat-fee high ends plus hours",
        ["legal-llc-formation-flat", "legal-membership-agreement", "legal-fl-avg-hourly"],
      ),
      line("AI usage cap", 150 * 12, "A $150 monthly cap", ["claude-opus-5-5-input"]),
      line(
        "Four founding dinners (14 guests) and 150 invitations",
        4 * 14 * (amount("event-private-dining-pp", "high") ?? 0) +
          150 * (amount("invitation-letterpress", "high") ?? 0),
        "Marketplace per-person rates, high end",
        ["event-private-dining-pp", "invitation-letterpress"],
      ),
      line("Member cards (50, NFC metal)", 50 * (amount("metal-card-nfc", "high") ?? 0), "", [
        "metal-card-nfc",
      ]),
    ],
  },
  {
    id: "accelerated",
    name: "Accelerated",
    note: "Two lifestyle managers and an operations coordinator from launch; more events; CLIA membership.",
    costPerServiceHour: Math.round(
      ((amount("wage-executive-assistant", "high") ?? 0) * 1.35) / 1_600,
    ),
    serviceCapacityHours: 3 * 1_600,
    cardShare: 0.4,
    lines: [
      ...common("high"),
      line(
        "Two lifestyle managers and one coordinator, loaded",
        staff(
          [
            { id: "wage-executive-assistant", end: "high", count: 2 },
            { id: "wage-travel-agent", end: "low", count: 1 },
          ],
          1.35,
        ),
        "Miami wages × 1.35 employer on-cost",
        ["wage-executive-assistant", "wage-travel-agent", "employer-on-cost"],
      ),
      line(
        "Insurance (all lines, high end)",
        sum(
          ["ins-general-liability", "ins-professional-eo", "ins-cyber", "ins-workers-comp"],
          "high",
        ),
        "Aviation broker cover unpriced",
        [
          "ins-general-liability",
          "ins-professional-eo",
          "ins-cyber",
          "ins-workers-comp",
          "ins-charter-non-owned-aircraft",
        ],
      ),
      line(
        "Counsel: 40 hours of regulatory review plus agreements",
        sum(["legal-llc-formation-flat", "legal-membership-agreement"], "high") + 40 * LEGAL_HOURLY,
        "",
        ["legal-membership-agreement", "legal-fl-avg-hourly"],
      ),
      line("CLIA agency membership", amount("clia-agency-membership", "high"), "", [
        "clia-agency-membership",
      ]),
      line("AI usage cap", 400 * 12, "A $400 monthly cap", ["claude-opus-5-5-input"]),
      line(
        "Eight events with venue minimums",
        8 * (amount("event-minimum-spend", "low") ?? 0) * 2,
        "Twice the lowest published minimum per event",
        ["event-minimum-spend"],
      ),
      line("Member cards (100, NFC metal)", 100 * (amount("metal-card-nfc", "low") ?? 0), "", [
        "metal-card-nfc",
      ]),
    ],
  },
];

export function budgetTotal(s: BudgetScenario): { known: number; unpriced: string[] } {
  // A cited source with no published price is listed, never counted as $0.
  const unpriced = new Set<string>();
  for (const l of s.lines)
    for (const id of l.sources)
      if (amount(id, "low") === null || amount(id, "high") === null) unpriced.add(item(id).item);
  return { known: s.lines.reduce((t, l) => t + (l.amount ?? 0), 0), unpriced: [...unpriced] };
}

// ── Unit economics ─────────────────────────────────────────────────────────

/** Stripe fee on one payment: card or ACH (0.8%, capped at $5). */
export function paymentFee(total: number, method: "card" | "ach"): number {
  if (total <= 0) return 0;
  if (method === "ach") return Math.min(total * 0.008, 5);
  return total * 0.029 + 0.3;
}

export interface MemberContribution {
  fee: number;
  paymentCost: number;
  serviceCost: number;
  cardCost: number;
  contribution: number;
}

/** First-year contribution of one member on an offer, before fixed costs. */
export function contributionPerMember(
  offer: FoundingOffer,
  scenario: Pick<BudgetScenario, "costPerServiceHour" | "cardShare">,
  overrides: { fee?: number; serviceHours?: number } = {},
): MemberContribution {
  const fee = (overrides.fee ?? offer.annualFee) + offer.initiationFee;
  const hours = overrides.serviceHours ?? offer.serviceHours;
  const paymentCost =
    scenario.cardShare * paymentFee(fee, "card") +
    (1 - scenario.cardShare) * paymentFee(fee, "ach");
  const serviceCost = hours * scenario.costPerServiceHour;
  const cardCost = amount("metal-card-nfc", "high") ?? 0;
  return {
    fee,
    paymentCost,
    serviceCost,
    cardCost,
    contribution: fee - paymentCost - serviceCost - cardCost,
  };
}

export interface BreakEven {
  scenario: BudgetScenarioId;
  fixedCosts: number;
  /** Marginal first-year contribution of one Founding Membership. */
  foundingContribution: number;
  /** Members needed if every member takes the Founding Membership: the headline. */
  members: number | null;
  /** Members needed if the cohort fills in the proportions of its seats. */
  membersOnCohortMix: number | null;
  /** Whether the founding seats alone can reach it. */
  withinCohort: boolean;
  seats: number;
  serviceHoursAtBreakEven: number | null;
  capacityHours: number;
}

/**
 * Members needed for first-year contribution to cover the scenario's fixed
 * costs. Service staff are already in the scenario's fixed lines, so the
 * per-member cost here is marginal (payment and card); whether the staff can
 * carry the hours is reported as a capacity check. The headline assumes every
 * member takes the lowest offer, because one large seat should not carry the plan.
 */
export function breakEven(
  scenario: BudgetScenario,
  offers: FoundingOffer[] = FOUNDING_OFFERS,
): BreakEven {
  const fixedCosts = budgetTotal(scenario).known;
  const seats = offers.reduce((s, o) => s + o.seats, 0);
  const marginal = { costPerServiceHour: 0, cardShare: scenario.cardShare };
  const lowest = [...offers].sort((a, b) => a.annualFee - b.annualFee)[0];
  const founding = lowest ? contributionPerMember(lowest, marginal).contribution : 0;
  const average =
    seats > 0
      ? offers.reduce((s, o) => s + contributionPerMember(o, marginal).contribution * o.seats, 0) /
        seats
      : 0;
  const members = founding > 0 ? Math.ceil(fixedCosts / founding) : null;
  return {
    scenario: scenario.id,
    fixedCosts,
    foundingContribution: founding,
    members,
    membersOnCohortMix: average > 0 ? Math.ceil(fixedCosts / average) : null,
    withinCohort: members !== null && members <= seats,
    seats,
    serviceHoursAtBreakEven: members !== null && lowest ? members * lowest.serviceHours : null,
    capacityHours: scenario.serviceCapacityHours,
  };
}

/** Break-even members as the average fee moves. */
export function feeSensitivity(
  scenario: BudgetScenario,
  factors: number[] = [0.75, 0.9, 1, 1.1, 1.25],
): { factor: number; members: number | null }[] {
  return factors.map((f) => ({
    factor: f,
    members: breakEven(
      scenario,
      FOUNDING_OFFERS.map((o) => ({ ...o, annualFee: Math.round(o.annualFee * f) })),
    ).members,
  }));
}

// ── Cash timing ────────────────────────────────────────────────────────────

/**
 * For members signing one per `cadenceDays` from day zero, each paying the
 * annual fee up front: cash collected in the first year versus revenue
 * recognized in it (ratably over each member's 12-month term), versus the
 * annualized run rate at year end. A model, never a record.
 */
export function firstYearTiming(
  members: number,
  annualFee: number,
  cadenceDays: number,
): { cash: number; recognized: number; runRate: number } {
  let cash = 0;
  let recognized = 0;
  for (let i = 0; i < members; i++) {
    const startDay = i * cadenceDays;
    if (startDay >= 365) break;
    cash += annualFee;
    recognized += annualFee * ((365 - startDay) / 365);
  }
  const signed = Math.min(members, Math.ceil(365 / Math.max(cadenceDays, 1)));
  return { cash, recognized: Math.round(recognized), runRate: signed * annualFee };
}
