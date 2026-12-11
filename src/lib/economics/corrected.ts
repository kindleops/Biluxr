import costs from "../../../research/phase4/launch-costs.json";
import { FOUNDING_OFFERS, paymentFee, type FoundingOffer } from "./launch";

/**
 * Phase V correction of the launch economics.
 *
 * The Phase IV lean scenario broke even at one member because it counted
 * neither the founder's time nor any per-member fulfilment cost nor a
 * reserve. That is a true statement about cash in year one and a misleading
 * one about the business. This module keeps every cost category apart:
 *
 *   fixed operating · legal and registration · insurance · supplier fees ·
 *   AI usage · member acquisition · payment processing · variable fulfilment ·
 *   service-recovery reserve · concierge labour · founder labour (imputed)
 *
 * and reports three break-evens: cash (founder unpaid), economic (founder's
 * time costed at a market proxy) and capacity (hours a person can serve).
 *
 * Sourced amounts cite research/phase4/launch-costs.json. Amounts marked
 * `assumption` have no source: they are planning inputs for the founder to
 * change, never facts. Supplier commission is excluded: no agreement exists.
 */

type CostItem = (typeof costs.items)[number];
const ITEMS = new Map<string, CostItem>(costs.items.map((i) => [i.id, i]));
function amt(id: string, end: "low" | "high"): number {
  const i = ITEMS.get(id);
  if (!i) throw new Error(`Unknown launch-cost item: ${id}`);
  const v = end === "low" ? i.low : i.high;
  if (typeof v !== "number") throw new Error(`Unpriced launch-cost item: ${id}`);
  return v;
}

// ── Labour rates (proxies) ─────────────────────────────────────────────────

/** Productive service hours a full-time concierge delivers in a year (assumption). */
export const PRODUCTIVE_HOURS = 1_400;

/** Concierge labour per service hour: Miami executive-assistant wage, low end, × 1.3 on-cost. */
export const CONCIERGE_HOURLY = Math.round(
  (amt("wage-executive-assistant", "low") * 1.3) / PRODUCTIVE_HOURS,
);
export const CONCIERGE_LOADED_ANNUAL = Math.round(amt("wage-executive-assistant", "low") * 1.3);

/** Founder's commercial time (sales, partners, counsel): EA wage high end × 1.43 ÷ 1,600 h. A proxy for replacement cost. */
export const FOUNDER_COMMERCIAL_HOURLY = Math.round(
  (amt("wage-executive-assistant", "high") * (1 + amt("employer-on-cost", "high") / 100)) / 1_600,
);

/** Founder's year one, in hours (assumption): most of it is not service. */
export const FOUNDER_YEAR = { serviceHours: 900, commercialHours: 1_100 };

// ── Service commitments ────────────────────────────────────────────────────

export interface ServiceCommitment {
  slug: FoundingOffer["slug"];
  availability: string;
  acknowledgement: string;
  proposal: string;
  owner: string;
  household: string;
  complexity: string;
  travel: string;
  included: string[];
  charged: string[];
  afterHours: string;
  emergency: string;
  coverage: string;
  exposure: string;
  /** Service hours per member per year (assumption): low, plan, high. */
  hours: { low: number; plan: number; high: number };
  /** Variable fulfilment cost per member per year (assumption). */
  fulfilment: number;
  /** Staffing that must exist before this offer is sold. */
  prerequisite: string;
}

export const SERVICE_COMMITMENTS: ServiceCommitment[] = [
  {
    slug: "founding",
    availability: "Weekdays 9:00–19:00 Eastern; Saturdays by message",
    acknowledgement: "Within 2 business hours",
    proposal: "Options within 1 business day for ordinary requests; complex itineraries within 3",
    owner: "A named concierge (the founder at launch)",
    household: "The member and one partner",
    complexity: "Up to 8 open requests at a time; a multi-country trip counts as one project",
    travel:
      "Hotels worldwide through the host agency; transport, villas and experiences where a route is open",
    included: [
      "Research, options and booking coordination",
      "Itinerary management and changes",
      "Dining and event requests",
      "Travel disruption handling during covered hours",
    ],
    charged: [
      "Every supplier cost, paid by the member to the supplier or through hosted checkout",
      "Private aviation, quoted and contracted by the broker",
      "Event production, relocation or projects over 10 hours (quoted first)",
    ],
    afterHours: "Active-trip disruptions only, best effort within 60 minutes (founder on call)",
    emergency:
      "Disruption: rebook through the supplier or broker. Medical or security: Biluxr is not an assistance provider and directs the member to emergency services and their own assistance cover",
    coverage: "South Florida categories open at launch; no promise outside them",
    exposure:
      "Biluxr never advances supplier money; unearned fee refundable per the membership agreement",
    hours: { low: 40, plan: 80, high: 120 },
    fulfilment: 600,
    prerequisite: "None beyond the founder",
  },
  {
    slug: "black",
    availability: "07:00–01:00 Eastern, seven days",
    acknowledgement: "Within 30 minutes during covered hours",
    proposal: "Same day for ordinary requests",
    owner: "A dedicated lifestyle manager (a hire, not the founder)",
    household: "Up to four household members and two delegates",
    complexity: "No set limit on open requests; projects over 20 hours quoted",
    travel:
      "As Founding, plus residence and aviation coordination through disclosed licensed operators",
    included: [
      "Everything in Founding",
      "Household and delegate requests",
      "Proactive trip planning across the year",
    ],
    charged: ["Every supplier cost", "Aviation through the broker", "Projects over 20 hours"],
    afterHours: "24/7 on-call line for active trips, 30 minutes",
    emergency: "As Founding; Biluxr coordinates, it does not provide medical or security services",
    coverage: "As Founding",
    exposure: "As Founding; a larger refund liability per member",
    hours: { low: 150, plan: 220, high: 320 },
    fulfilment: 2_500,
    prerequisite:
      "A rota covering 07:00–01:00 seven days (about four people; src/lib/economics/labor.ts) hired and trained; no more than 5 Black members per manager",
  },
  {
    slug: "private",
    availability: "24/7",
    acknowledgement: "Within 15 minutes",
    proposal: "Same day; urgent within hours",
    owner: "A dedicated two-person team",
    household: "The household, family office staff and named delegates",
    complexity: "Agreed annually with the family office",
    travel: "As Black, with private-office reporting",
    included: ["Everything in Black", "Monthly reporting to the family office"],
    charged: ["Every supplier cost", "Aviation through the broker"],
    afterHours: "24/7 on-call, 15 minutes",
    emergency: "As Black",
    coverage: "As Founding",
    exposure:
      "The largest single refund liability; accept only with a pro-rata clause counsel approves",
    hours: { low: 450, plan: 650, high: 900 },
    fulfilment: 6_000,
    prerequisite:
      "A 24/7 rota (about five people; src/lib/economics/labor.ts) hired; accepted only after the founding cohort is served well",
  },
];

export function commitmentFor(slug: string): ServiceCommitment {
  const c = SERVICE_COMMITMENTS.find((s) => s.slug === slug);
  if (!c) throw new Error(`No service commitment for ${slug}`);
  return c;
}

/** Service-recovery reserve held from each fee for credits and refunds (assumption, a policy). */
export const RESERVE_RATE = 0.05;
/** Card share of fee payments; the rest by ACH (assumption). */
export const CARD_SHARE = 0.25;

// ── Per-member economics ───────────────────────────────────────────────────

export interface MemberEconomics {
  slug: string;
  fee: number;
  paymentProcessing: number;
  fulfilment: number;
  reserve: number;
  serviceHours: number;
  labour: number;
  /** Fee minus every per-member cost except labour (founder unpaid). */
  cashContribution: number;
  /** Fee minus every per-member cost including labour at the concierge rate. */
  economicContribution: number;
  /** Members of this offer one full-time concierge can serve at plan hours. */
  perConcierge: number;
}

export function memberEconomics(
  offer: FoundingOffer,
  hoursEnd: "low" | "plan" | "high" = "plan",
): MemberEconomics {
  const c = commitmentFor(offer.slug);
  const fee = offer.annualFee + offer.initiationFee;
  const paymentProcessing =
    CARD_SHARE * paymentFee(fee, "card") + (1 - CARD_SHARE) * paymentFee(fee, "ach");
  const reserve = fee * RESERVE_RATE;
  const serviceHours = c.hours[hoursEnd];
  const labour = serviceHours * CONCIERGE_HOURLY;
  const card = amt("metal-card-nfc", "high");
  const cashContribution = fee - paymentProcessing - c.fulfilment - reserve - card;
  return {
    slug: offer.slug,
    fee,
    paymentProcessing: Math.round(paymentProcessing),
    fulfilment: c.fulfilment,
    reserve: Math.round(reserve),
    serviceHours,
    labour,
    cashContribution: Math.round(cashContribution),
    economicContribution: Math.round(cashContribution - labour),
    perConcierge: Math.floor(PRODUCTIVE_HOURS / serviceHours),
  };
}

// ── The realistic minimum launch budget ────────────────────────────────────

export type CostCategory =
  "fixed" | "legal" | "insurance" | "supplier" | "ai" | "acquisition" | "founder" | "concierge";

export interface CostLine {
  category: CostCategory;
  label: string;
  amount: number;
  /** Cash leaves the bank (true) or the cost is imputed (founder time). */
  cash: boolean;
  basis: string;
  sources: string[];
}

export const CATEGORY_LABEL: Record<CostCategory, string> = {
  fixed: "Fixed operating",
  legal: "Legal and registration",
  insurance: "Insurance",
  supplier: "Supplier fees",
  ai: "AI usage",
  acquisition: "Member acquisition",
  founder: "Founder labour (imputed)",
  concierge: "Concierge labour",
};

const LEGAL_BUSINESS_HOURLY = amt("legal-fl-business-corporate-hourly", "low");

/**
 * The least the business can responsibly spend in year one while it validates
 * demand: no hire, no Sentry, no CLIA or IATAN, two dinners. Seller of Travel
 * is budgeted at full registration: the $50 independent-agent filing does not
 * allow taking fees directly from the purchaser, which a membership does.
 */
export const MINIMUM_BUDGET: CostLine[] = [
  {
    category: "fixed",
    label: "Entity: formation, annual report, registered agent",
    amount:
      amt("fl-llc-articles", "low") +
      amt("fl-llc-annual-report", "low") +
      amt("registered-agent-service", "low"),
    cash: true,
    basis: "Florida LLC figures as a placeholder; the formation state is a counsel decision",
    sources: ["fl-llc-articles", "fl-llc-annual-report", "registered-agent-service"],
  },
  {
    category: "fixed",
    label: "Miami-Dade local business tax",
    amount: amt("miami-dade-lbt", "high"),
    cash: true,
    basis: "City of Miami receipt not published; add it when known",
    sources: ["miami-dade-lbt", "city-of-miami-btr"],
  },
  {
    category: "fixed",
    label: "Database, hosting, email, workspace, domain",
    amount: Math.round(
      12 *
        (amt("supabase-pro", "low") +
          amt("vercel-pro", "low") +
          amt("resend", "low") +
          amt("google-workspace-starter", "high")) +
        amt("domain-com", "low"),
    ),
    cash: true,
    basis:
      "Supabase Pro (backups), Vercel Pro (commercial use), Resend free tier, one Workspace seat",
    sources: ["supabase-pro", "vercel-pro", "resend", "google-workspace-starter", "domain-com"],
  },
  {
    category: "legal",
    label: "Counsel: formation, membership agreement, 10 hours of regulatory review",
    amount:
      amt("legal-llc-formation-flat", "low") +
      amt("legal-membership-agreement", "low") +
      10 * LEGAL_BUSINESS_HOURLY,
    cash: true,
    basis: "Flat-fee low ends; a written regulatory opinion is not priced and may cost more",
    sources: [
      "legal-llc-formation-flat",
      "legal-membership-agreement",
      "legal-fl-business-corporate-hourly",
      "legal-regulatory-opinion",
    ],
  },
  {
    category: "legal",
    label: "Florida Seller of Travel registration and bond premium",
    amount: amt("fl-sot-registration", "low") + amt("fl-sot-bond-premium", "high"),
    cash: true,
    basis:
      "Full registration: collecting membership fees directly rules out the $50 independent-agent filing (Fla. Stat. 559.928(3)); counsel to confirm",
    sources: ["fl-sot-registration", "fl-sot-bond-premium", "fl-sot-independent-agent"],
  },
  {
    category: "insurance",
    label: "General liability, professional (E&O), cyber",
    amount:
      amt("ins-general-liability", "low") +
      amt("ins-professional-eo", "high") +
      amt("ins-cyber", "low"),
    cash: true,
    basis: "Small travel-agency quotes; a concierge with aviation referrals may cost more",
    sources: ["ins-general-liability", "ins-professional-eo", "ins-cyber"],
  },
  {
    category: "supplier",
    label: "Host agency annual fee (Fora)",
    amount: 299,
    cash: true,
    basis:
      "Fora's published $299 a year (research/phase4/hospitality-distribution.md); Blacklane agency account has no fee",
    sources: [],
  },
  {
    category: "ai",
    label: "AI usage cap",
    amount: 50 * 12,
    cash: true,
    basis: "$50 monthly cap, fully spent; enforced by the database",
    sources: ["claude-opus-5-5-input", "claude-opus-5-5-output"],
  },
  {
    category: "acquisition",
    label: "Two founding dinners (12 guests), 40 invitations, 12 cards",
    amount: Math.round(
      2 * 12 * amt("event-private-dining-pp", "high") +
        40 * amt("invitation-letterpress", "high") +
        12 * amt("metal-card-nfc", "high"),
    ),
    cash: true,
    basis: "High-end per-person rates before tax and service",
    sources: ["event-private-dining-pp", "invitation-letterpress", "metal-card-nfc"],
  },
  {
    category: "founder",
    label: "Founder commercial time: sales, partners, counsel",
    amount: FOUNDER_YEAR.commercialHours * FOUNDER_COMMERCIAL_HOURLY,
    cash: false,
    basis: `${FOUNDER_YEAR.commercialHours} hours at $${FOUNDER_COMMERCIAL_HOURLY}/h (senior assistant wage, loaded): what replacing it would cost`,
    sources: ["wage-executive-assistant", "employer-on-cost"],
  },
];

export function budgetByCategory(lines: CostLine[] = MINIMUM_BUDGET) {
  const totals = new Map<CostCategory, { cash: number; imputed: number }>();
  for (const l of lines) {
    const t = totals.get(l.category) ?? { cash: 0, imputed: 0 };
    if (l.cash) t.cash += l.amount;
    else t.imputed += l.amount;
    totals.set(l.category, t);
  }
  const cash = lines.filter((l) => l.cash).reduce((s, l) => s + l.amount, 0);
  const imputed = lines.filter((l) => !l.cash).reduce((s, l) => s + l.amount, 0);
  return { totals, cash: Math.round(cash), imputed: Math.round(imputed) };
}

// ── Break-even and capacity ────────────────────────────────────────────────

export interface CorrectedBreakEven {
  /** Founding members to cover cash costs with the founder unpaid. */
  cash: number;
  /** Founding members to cover cash costs, founder time and every service hour. */
  economic: number;
  /** Founding members the founder alone can serve at plan hours. */
  founderCapacity: number;
  /** Whether the economic break-even fits in the founder's own capacity. */
  economicWithinFounder: boolean;
  /** Members at which the first concierge must be hired. */
  hireAt: number;
  /** Founding members needed to carry a loaded concierge's salary on top. */
  economicWithConcierge: number;
}

export function correctedBreakEven(
  hoursEnd: "low" | "plan" | "high" = "plan",
  offer: FoundingOffer = FOUNDING_OFFERS[0]!,
): CorrectedBreakEven {
  const { cash, imputed } = budgetByCategory();
  const m = memberEconomics(offer, hoursEnd);
  const founderCapacity = Math.floor(FOUNDER_YEAR.serviceHours / m.serviceHours);
  const economic = Math.ceil((cash + imputed) / m.economicContribution);
  return {
    cash: Math.ceil(cash / m.cashContribution),
    economic,
    founderCapacity,
    economicWithinFounder: economic <= founderCapacity,
    hireAt: founderCapacity + 1,
    economicWithConcierge: Math.ceil(
      (cash + imputed + CONCIERGE_LOADED_ANNUAL) / m.economicContribution,
    ),
  };
}

// ── Cash flow versus recognized revenue ────────────────────────────────────

export interface MonthRow {
  month: number;
  newMembers: number;
  members: number;
  cashIn: number;
  cashOut: number;
  cumulativeCash: number;
  /** Reserve set aside from fees for credits and refunds: held, not spent. */
  reserveHeld: number;
  recognized: number;
  /** Fees collected but not yet earned: a liability, refundable under the agreement. */
  deferred: number;
}

/**
 * Twelve months of an illustrative signing schedule (not a forecast): annual
 * fees paid up front by Founding members; costs paid when they fall due
 * (one-time legal and registration in months 1–2, the rest monthly). Cash and
 * recognized revenue are computed separately and never added together.
 */
export function cashFlow(
  schedule: number[] = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  offer: FoundingOffer = FOUNDING_OFFERS[0]!,
): MonthRow[] {
  const m = memberEconomics(offer);
  const lines = MINIMUM_BUDGET.filter((l) => l.cash);
  const upfront = lines
    .filter(
      (l) => l.category === "legal" || l.category === "insurance" || l.category === "supplier",
    )
    .reduce((s, l) => s + l.amount, 0);
  const monthly =
    lines
      .filter((l) => !["legal", "insurance", "supplier"].includes(l.category))
      .reduce((s, l) => s + l.amount, 0) / 12;
  const starts: number[] = [];
  const rows: MonthRow[] = [];
  let cumulative = 0;
  let collected = 0;
  let recognizedToDate = 0;
  let reserveHeld = 0;
  for (let month = 1; month <= 12; month++) {
    const newMembers = schedule[month - 1] ?? 0;
    for (let i = 0; i < newMembers; i++) starts.push(month);
    const cashIn = newMembers * m.fee;
    const perMemberMonthly = m.fulfilment / 12;
    const cashOut = Math.round(
      monthly +
        (month <= 2 ? upfront / 2 : 0) +
        newMembers * m.paymentProcessing +
        starts.length * perMemberMonthly,
    );
    cumulative += cashIn - cashOut;
    reserveHeld += newMembers * m.reserve;
    collected += cashIn;
    const recognized = starts.length * (m.fee / 12);
    recognizedToDate += recognized;
    rows.push({
      month,
      newMembers,
      members: starts.length,
      cashIn,
      cashOut,
      cumulativeCash: Math.round(cumulative),
      reserveHeld,
      recognized: Math.round(recognized),
      deferred: Math.round(collected - recognizedToDate),
    });
  }
  return rows;
}
