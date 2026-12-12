/**
 * The capital sequence (Phase VII §12): every cost placed at the milestone
 * that makes it necessary, so money is spent only when a milestone needs it.
 * Pure.
 *
 * Amounts are the same sourced figures as the minimum budget
 * (research/phase4/launch-costs.json via corrected.ts); a line split here
 * (counsel, hosting) adds back to the same total, which a unit test checks.
 * Nothing necessary is dropped: counsel, registration and insurance stay
 * before membership fees are accepted. What moves is discretionary brand
 * spending (founding dinners, printed invitations, metal cards), which is no
 * longer treated as required before commercial validation.
 */
import costs from "../../../research/phase4/launch-costs.json";
import { CONCIERGE_LOADED_ANNUAL, FOUNDER_COMMERCIAL_HOURLY, FOUNDER_YEAR } from "./corrected";

export const GATES = [
  {
    id: "before-discussions",
    label: "Before commercial discussions",
    milestone: "Supplier, provider and referral conversations; member discovery",
  },
  {
    id: "before-formation",
    label: "Before legal formation",
    milestone: "Counsel decides structure and state; the entity is formed",
  },
  {
    id: "before-fees",
    label: "Before accepting membership fees",
    milestone: "First invoice to a qualified prospect who has agreed terms",
  },
  {
    id: "before-regulated",
    label: "Before selling regulated services",
    milestone: "First hotel booking through a host agency; first aviation referral under terms",
  },
  {
    id: "before-sensitive-data",
    label: "Before handling sensitive member data",
    milestone: "A member's requests, household details and preferences enter production",
  },
  {
    id: "after-revenue",
    label: "After revenue",
    milestone: "Paying members whose service hours exceed the founder's",
  },
  {
    id: "discretionary",
    label: "Discretionary brand and marketing",
    milestone: "Only when evidence says it converts, or never",
  },
] as const;
export type Gate = (typeof GATES)[number]["id"];

/** The milestones that must all be passed before the first paying member. */
export const BEFORE_FIRST_MEMBER: readonly Gate[] = [
  "before-discussions",
  "before-formation",
  "before-fees",
  "before-sensitive-data",
];

export interface GatedLine {
  gate: Gate;
  label: string;
  /** Annual or one-time USD; null when unpublished. */
  amount: number | null;
  cash: boolean;
  why: string;
}

type CostItem = (typeof costs.items)[number];
const ITEMS = new Map<string, CostItem>((costs.items as CostItem[]).map((i) => [i.id, i]));
function amt(id: string, end: "low" | "high" = "low"): number {
  const v = ITEMS.get(id)?.[end];
  if (typeof v !== "number") throw new Error(`Unpriced launch-cost item: ${id}`);
  return v;
}
const LEGAL_HOURLY = amt("legal-fl-business-corporate-hourly");

/** Hours of counsel's regulatory review, split between formation and fees (10 in all). */
export const COUNSEL_HOURS = { formation: 3, fees: 7 } as const;

const LINES: GatedLine[] = [
  // ── Before commercial discussions ─────────────────────────────────────────
  {
    gate: "before-discussions",
    label: "Domain and one business mailbox",
    amount: Math.round(amt("domain-com") + 12 * amt("google-workspace-starter", "high")),
    cash: true,
    why: "Introductions come from a Biluxr address. The postal address can be an existing business address; a virtual mailbox is unpriced",
  },
  {
    gate: "before-discussions",
    label: "Founder commercial time (imputed, not cash)",
    amount: FOUNDER_YEAR.commercialHours * FOUNDER_COMMERCIAL_HOURLY,
    cash: false,
    why: "What replacing the founder's selling and partnership time would cost; no cash leaves",
  },
  // ── Before legal formation ────────────────────────────────────────────────
  {
    gate: "before-formation",
    label: `Counsel: formation and ${COUNSEL_HOURS.formation} hours on structure, state and Seller of Travel`,
    amount: amt("legal-llc-formation-flat") + COUNSEL_HOURS.formation * LEGAL_HOURLY,
    cash: true,
    why: "Decides jurisdiction, ownership (standalone or under a holding company, if one exists) and the travel-seller route before anything is filed",
  },
  {
    gate: "before-formation",
    label: "Entity: formation, annual report, registered agent",
    amount: Math.round(
      amt("fl-llc-articles") + amt("fl-llc-annual-report") + amt("registered-agent-service"),
    ),
    cash: true,
    why: "Florida figures as a placeholder; the state is counsel's decision",
  },
  // ── Before accepting membership fees ──────────────────────────────────────
  {
    gate: "before-fees",
    label: `Counsel: membership agreement and ${COUNSEL_HOURS.fees} hours of regulatory review`,
    amount: amt("legal-membership-agreement") + COUNSEL_HOURS.fees * LEGAL_HOURLY,
    cash: true,
    why: "Auto-renewal, refunds of unearned fees, liability, privacy; aviation and referral boundaries",
  },
  {
    gate: "before-fees",
    label: "Florida Seller of Travel registration and bond premium",
    amount: amt("fl-sot-registration") + amt("fl-sot-bond-premium", "high"),
    cash: true,
    why: "Planning assumption while Biluxr collects fees directly; counsel confirms",
  },
  {
    gate: "before-fees",
    label: "General liability and professional (E&O) insurance",
    amount: amt("ins-general-liability") + amt("ins-professional-eo", "high"),
    cash: true,
    why: "Biluxr's own cover; a host agency's E&O likely excludes an independently marketed company",
  },
  {
    gate: "before-fees",
    label: "Miami-Dade local business tax",
    amount: amt("miami-dade-lbt", "high"),
    cash: true,
    why: "City of Miami receipt unpublished; add when known",
  },
  {
    gate: "before-fees",
    label: "Production hosting and database (Vercel Pro, Supabase Pro)",
    amount: 12 * (amt("vercel-pro") + amt("supabase-pro")),
    cash: true,
    why: "Members sign in and pay through the platform. Can be brought forward to publish the pre-launch site",
  },
  // ── Before selling regulated services ─────────────────────────────────────
  {
    gate: "before-regulated",
    label: "Host agency annual fee (Fora)",
    amount: 299,
    cash: true,
    why: "Only after Fora's written answers pass the evaluator; joining accepts its contract",
  },
  {
    gate: "before-regulated",
    label: "Aviation counsel (Part 295 referral structure)",
    amount: null,
    cash: true,
    why: "Before any aviation referral terms are signed; not automatically exempt",
  },
  // ── Before handling sensitive member data ─────────────────────────────────
  {
    gate: "before-sensitive-data",
    label: "Cyber insurance",
    amount: amt("ins-cyber"),
    cash: true,
    why: "Member requests carry travel plans, households and preferences",
  },
  {
    gate: "before-sensitive-data",
    label: "Independent security review (auth, RLS, webhook, tokens)",
    amount: null,
    cash: true,
    why: "No external test has occurred; scope and quote from the reviewer",
  },
  // ── After revenue ─────────────────────────────────────────────────────────
  {
    gate: "after-revenue",
    label: "AI usage cap",
    amount: 50 * 12,
    cash: true,
    why: "Spent only as members make requests; the database enforces the cap",
  },
  {
    gate: "after-revenue",
    label: "First concierge (loaded salary)",
    amount: CONCIERGE_LOADED_ANNUAL,
    cash: true,
    why: "When Founding members exceed the founder's service hours (labor model)",
  },
  {
    gate: "after-revenue",
    label: "Workers' compensation",
    amount: amt("ins-workers-comp"),
    cash: true,
    why: "With the first employee",
  },
  {
    gate: "after-revenue",
    label: "Database point-in-time recovery",
    amount: amt("supabase-pitr") * 12,
    cash: true,
    why: "When member records justify recovery beyond daily backups",
  },
  // ── Discretionary ─────────────────────────────────────────────────────────
  {
    gate: "discretionary",
    label: "Two founding dinners (12 guests), 40 invitations, 12 cards",
    amount: Math.round(
      2 * 12 * amt("event-private-dining-pp", "high") +
        40 * amt("invitation-letterpress", "high") +
        12 * amt("metal-card-nfc", "high"),
    ),
    cash: true,
    why: "Not required to validate demand. Founder conversations come first; a dinner only for prospects already qualified",
  },
  {
    gate: "discretionary",
    label: "AI benchmark in staging (one run, capped)",
    amount: 25,
    cash: true,
    why: "Measures real model latency, tokens and quality; scripts/ai-benchmark.mjs stops at the cap",
  },
  {
    gate: "discretionary",
    label: "Error monitoring (Sentry Team)",
    amount: amt("sentry-team") * 12,
    cash: true,
    why: "Hosting logs suffice for a small founding group",
  },
  {
    gate: "discretionary",
    label:
      "Not needed: IATAN, ARC, CLIA; other states' registrations; a second hosting subscription",
    amount: Math.round(
      amt("iatan-head-office-application") +
        amt("arc-accreditation") +
        amt("ca-sot-registration") +
        amt("wa-sot-license") +
        60,
    ),
    cash: true,
    why: "Booking runs through the host agency; registrations only if counsel says so; Vercel already hosts",
  },
];

export function gatedBudget(): GatedLine[] {
  return LINES;
}

export function totalsByGate(lines: GatedLine[] = gatedBudget()) {
  return GATES.map((g) => {
    const of = lines.filter((l) => l.gate === g.id);
    return {
      ...g,
      lines: of,
      cash: Math.round(of.filter((l) => l.cash).reduce((s, l) => s + (l.amount ?? 0), 0)),
      imputed: Math.round(of.filter((l) => !l.cash).reduce((s, l) => s + (l.amount ?? 0), 0)),
      unpriced: of.filter((l) => l.amount === null).length,
    };
  });
}

/** Cash needed before the first paying member, and before the first conversation. */
export function capitalSummary(lines: GatedLine[] = gatedBudget()) {
  const totals = totalsByGate(lines);
  const sum = (ids: readonly Gate[]) =>
    totals.filter((t) => ids.includes(t.id)).reduce((s, t) => s + t.cash, 0);
  return {
    beforeDiscussions: sum(["before-discussions"]),
    beforeFirstMember: sum(BEFORE_FIRST_MEMBER),
    unpricedBeforeFirstMember: totals
      .filter((t) => BEFORE_FIRST_MEMBER.includes(t.id))
      .reduce((s, t) => s + t.unpriced, 0),
    discretionary: sum(["discretionary"]),
  };
}
