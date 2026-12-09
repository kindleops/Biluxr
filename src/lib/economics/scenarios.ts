/**
 * The financial scenario engine. Every output is a modelled annual run rate
 * from stated assumptions — not a forecast, not revenue. Members' private
 * financial information is never an input: spend per member is an
 * assumption Biluxr sets, not a figure about anyone.
 */

export interface TierAssumption {
  slug: string;
  name: string;
  annualFee: number;
  /** Share of the member base on this tier, 0–1. */
  mix: number;
  /** Assumed annual spend booked through Biluxr per member, in dollars. */
  bookedSpend: number;
  /** Concierge hours per member per year. */
  serviceHours: number;
}

export interface Assumptions {
  members: number;
  tiers: TierAssumption[];
  /** Blended commission Biluxr earns on booked spend, 0–1. */
  commissionRate: number;
  /** Share of booked spend that actually earns commission (many bookings pay none). */
  commissionableShare: number;
  /** Fully loaded cost of a concierge hour. */
  costPerServiceHour: number;
  /** Hours one concierge can deliver in a year. */
  hoursPerConcierge: number;
  /** Payment processing on fees, 0–1. */
  paymentCostRate: number;
  /** Fixed annual platform, insurance, compliance and overhead. */
  fixedCosts: number;
  /** Annual share of members who do not renew, 0–1. */
  churn: number;
}

export interface ScenarioResult {
  membershipRevenue: number;
  commissionRevenue: number;
  totalRunRate: number;
  serviceCost: number;
  paymentCost: number;
  fixedCosts: number;
  contribution: number;
  contributionMargin: number;
  conciergesNeeded: number;
  revenuePerMember: number;
  membersToReplace: number;
  byTier: {
    slug: string;
    members: number;
    fees: number;
    commission: number;
    serviceCost: number;
  }[];
  warnings: string[];
}

export function runScenario(a: Assumptions): ScenarioResult {
  const warnings: string[] = [];
  const mixTotal = a.tiers.reduce((s, t) => s + t.mix, 0);
  if (Math.abs(mixTotal - 1) > 0.001)
    warnings.push(`Tier mix sums to ${Math.round(mixTotal * 100)}%, not 100%; normalized.`);
  const norm = mixTotal > 0 ? mixTotal : 1;
  let fees = 0;
  let commission = 0;
  let hours = 0;
  const byTier = a.tiers.map((t) => {
    const members = a.members * (t.mix / norm);
    const f = members * t.annualFee;
    const c = members * t.bookedSpend * a.commissionableShare * a.commissionRate;
    const h = members * t.serviceHours;
    fees += f;
    commission += c;
    hours += h;
    return {
      slug: t.slug,
      members: Math.round(members),
      fees: f,
      commission: c,
      serviceCost: h * a.costPerServiceHour,
    };
  });
  const serviceCost = hours * a.costPerServiceHour;
  const paymentCost = fees * a.paymentCostRate;
  const total = fees + commission;
  const contribution = total - serviceCost - paymentCost - a.fixedCosts;
  if (a.commissionRate > 0.15)
    warnings.push("Commission above 15% is uncommon in published programmes.");
  if (a.commissionableShare > 0.8)
    warnings.push("Assumes most spend earns commission; dining and many direct bookings pay none.");
  return {
    membershipRevenue: fees,
    commissionRevenue: commission,
    totalRunRate: total,
    serviceCost,
    paymentCost,
    fixedCosts: a.fixedCosts,
    contribution,
    contributionMargin: total > 0 ? contribution / total : 0,
    conciergesNeeded: a.hoursPerConcierge > 0 ? Math.ceil(hours / a.hoursPerConcierge) : 0,
    revenuePerMember: a.members > 0 ? total / a.members : 0,
    membersToReplace: Math.round(a.members * a.churn),
    byTier,
    warnings,
  };
}

/** One-variable sensitivity: the run rate as an assumption moves ±. */
export function sensitivity(
  a: Assumptions,
  field: "members" | "commissionRate" | "commissionableShare" | "churn" | "costPerServiceHour",
  factors: number[] = [0.5, 0.75, 1, 1.25, 1.5],
): { factor: number; value: number; totalRunRate: number; contribution: number }[] {
  return factors.map((f) => {
    const value = a[field] * f;
    const r = runScenario({ ...a, [field]: value });
    return { factor: f, value, totalRunRate: r.totalRunRate, contribution: r.contribution };
  });
}

/**
 * The brief's reference case: $25,000 membership and 8% on $150,000 booked
 * per member. Shown as stated, alongside more conservative cases, because
 * the commissionable share is the assumption most likely to be wrong.
 */
const TIERS = (
  fees: [number, number, number, number],
  spend: [number, number, number, number],
): TierAssumption[] => [
  {
    slug: "select",
    name: "Select",
    annualFee: fees[0],
    mix: 0.45,
    bookedSpend: spend[0],
    serviceHours: 30,
  },
  {
    slug: "reserve",
    name: "Reserve",
    annualFee: fees[1],
    mix: 0.35,
    bookedSpend: spend[1],
    serviceHours: 55,
  },
  {
    slug: "black",
    name: "Black",
    annualFee: fees[2],
    mix: 0.17,
    bookedSpend: spend[2],
    serviceHours: 110,
  },
  {
    slug: "private",
    name: "Private",
    annualFee: fees[3],
    mix: 0.03,
    bookedSpend: spend[3],
    serviceHours: 300,
  },
];

const BASE: Omit<
  Assumptions,
  "members" | "tiers" | "commissionRate" | "commissionableShare" | "churn"
> = {
  costPerServiceHour: 85,
  hoursPerConcierge: 1_600,
  paymentCostRate: 0.029,
  fixedCosts: 1_200_000,
};

export const SCENARIOS: { id: string; name: string; note: string; a: Assumptions }[] = [
  {
    id: "brief",
    name: "Brief reference",
    note: "One tier at $25,000, 8% on $150,000 per member, all spend commissionable. The upper bound.",
    a: {
      ...BASE,
      members: 500,
      tiers: [
        {
          slug: "single",
          name: "Single tier",
          annualFee: 25_000,
          mix: 1,
          bookedSpend: 150_000,
          serviceHours: 60,
        },
      ],
      commissionRate: 0.08,
      commissionableShare: 1,
      churn: 0.15,
    },
  },
  {
    id: "conservative",
    name: "Conservative",
    note: "Lower fees and spend; a third of spend earns commission.",
    a: {
      ...BASE,
      members: 150,
      tiers: TIERS([7_500, 15_000, 30_000, 75_000], [40_000, 80_000, 150_000, 400_000]),
      commissionRate: 0.08,
      commissionableShare: 0.35,
      churn: 0.25,
    },
  },
  {
    id: "base",
    name: "Base",
    note: "Pricing scenario fees; half of spend earns commission.",
    a: {
      ...BASE,
      members: 300,
      tiers: TIERS([10_000, 25_000, 50_000, 100_000], [60_000, 120_000, 220_000, 600_000]),
      commissionRate: 0.09,
      commissionableShare: 0.5,
      churn: 0.18,
    },
  },
  {
    id: "aggressive",
    name: "Aggressive",
    note: "Higher fees, more volume, most spend commissionable.",
    a: {
      ...BASE,
      members: 500,
      tiers: TIERS([12_500, 30_000, 60_000, 150_000], [80_000, 160_000, 300_000, 900_000]),
      commissionRate: 0.1,
      commissionableShare: 0.65,
      churn: 0.12,
    },
  },
];
