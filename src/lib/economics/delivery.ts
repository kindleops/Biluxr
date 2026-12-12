import {
  CONCIERGE_HOURLY,
  CONCIERGE_LOADED_ANNUAL,
  FOUNDER_YEAR,
  commitmentFor,
  memberEconomics,
} from "./corrected";
import { FOUNDING_OFFERS } from "./launch";
import { COVERAGE_HOURS, SHIFT_HOURS } from "./labor";

/**
 * Phase VII membership architecture: one membership, three layers, compared
 * under four ways of delivering the service.
 *
 * Every fee here is an internal hypothesis ($15,000 / $60,000 / $180,000):
 * never published, never quoted first, never an offer until the founder
 * approves one. Supplier commission is excluded because no agreement exists.
 */

export const LAYERS = [
  {
    id: "access",
    title: "Access",
    holds: "Membership itself: the relationship, the member record, the founding designation.",
    rule: "Paid by the membership fee. Never sold per request.",
  },
  {
    id: "service",
    title: "Concierge service depth",
    holds:
      "How fast, how many hours, how many household members, when the line is answered. This is what separates the tiers.",
    rule: "Ordinary requests are never held back to push an upgrade: every tier gets the same care on what it covers.",
  },
  {
    id: "contracted",
    title: "Separately contracted services",
    holds:
      "Hotels, villas, chauffeurs, aviation, events: each priced and contracted per request, by the supplier or licensed operator.",
    rule: "Paid by the member to the supplier or through hosted checkout. Never bundled into the fee.",
  },
] as const;

export type DeliveryId = "founder" | "employed-load" | "employed-rota" | "contractor";

export const DELIVERY: { id: DeliveryId; title: string; basis: string }[] = [
  {
    id: "founder",
    title: "Founder delivers",
    basis: `The founder serves members in ${FOUNDER_YEAR.serviceHours} service hours a year, unpaid. Cash cost of labour is zero; capacity is the limit.`,
  },
  {
    id: "employed-load",
    title: "Employed concierge, paid by the hour of work",
    basis: `Service hours × $${CONCIERGE_HOURLY} an hour (loaded). Assumes the concierge is shared across enough members to stay busy.`,
  },
  {
    id: "employed-rota",
    title: "Employed rota, paid for the promised hours",
    basis: `The people the promised coverage needs (${SHIFT_HOURS} h shifts) at $${CONCIERGE_LOADED_ANNUAL.toLocaleString("en-US")} loaded each, spread over the members actually served.`,
  },
  {
    id: "contractor",
    title: "Contracted concierge",
    basis:
      "No sourced contractor rate exists, so no cost is shown. Shown instead: the most Biluxr could pay a contractor per service hour before the membership loses money.",
  },
];

export interface DeliveryRow {
  slug: "founding" | "black" | "private";
  hypothesisFee: number;
  serviceHours: number;
  /** Fee minus payment processing, fulfilment, reserve and card. */
  beforeLabour: number;
  founder: { contribution: number; capacity: number } | null;
  employedLoad: number;
  rota: { staff: number; cost: number; membersToCover: number; atSeats: number; seats: number };
  contractorCeilingHourly: number;
}

export function deliveryComparison(): DeliveryRow[] {
  return FOUNDING_OFFERS.map((offer) => {
    const slug = offer.slug as DeliveryRow["slug"];
    const m = memberEconomics(offer);
    const hours = commitmentFor(slug).hours.plan;
    const staff = Math.ceil(COVERAGE_HOURS[slug] / SHIFT_HOURS);
    const rotaCost = staff * CONCIERGE_LOADED_ANNUAL;
    return {
      slug,
      hypothesisFee: m.fee,
      serviceHours: hours,
      beforeLabour: m.cashContribution,
      // Only Founding is served by the founder alone; the others promise coverage one person cannot give.
      founder:
        slug === "founding"
          ? {
              contribution: m.cashContribution,
              capacity: Math.floor(FOUNDER_YEAR.serviceHours / hours),
            }
          : null,
      employedLoad: m.economicContribution,
      rota: {
        staff,
        cost: rotaCost,
        membersToCover: Math.ceil(rotaCost / m.cashContribution),
        seats: offer.seats,
        atSeats: Math.round(m.cashContribution - rotaCost / offer.seats),
      },
      contractorCeilingHourly: Math.floor(m.cashContribution / hours),
    };
  });
}
