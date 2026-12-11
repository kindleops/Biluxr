/**
 * The budget read by the moment money must be spent (Phase VI §15). Pure.
 *
 * Every line is either one of the minimum-budget lines (same amounts) or a
 * cost deliberately left out of it, so the founder sees what is deferred and
 * why. Nothing necessary is dropped to make the first number smaller: legal
 * review, insurance and registration stay before the first paying member.
 */
import costs from "../../../research/phase4/launch-costs.json";
import { CONCIERGE_LOADED_ANNUAL, MINIMUM_BUDGET } from "./corrected";

export const GATES = [
  { id: "before-launch", label: "Before launch (production, outreach, entity)" },
  { id: "before-first-member", label: "Before the first paying member" },
  { id: "before-category", label: "Before opening a category" },
  { id: "after-revenue", label: "After revenue" },
  { id: "optional", label: "Optional" },
  { id: "unnecessary", label: "Unnecessary now" },
] as const;
export type Gate = (typeof GATES)[number]["id"];

export interface GatedLine {
  gate: Gate;
  label: string;
  /** Annual or one-time USD; null when unpublished. */
  amount: number | null;
  cash: boolean;
  why: string;
}

type CostItem = (typeof costs.items)[number];
const item = (id: string) => (costs.items as CostItem[]).find((i) => i.id === id);
const low = (id: string) => item(id)?.low ?? null;

/** Which gate each minimum-budget line belongs to, by its label. */
const MINIMUM_GATE: Record<string, Gate> = {
  "Entity: formation, annual report, registered agent": "before-launch",
  "Miami-Dade local business tax": "before-first-member",
  "Database, hosting, email, workspace, domain": "before-launch",
  "Counsel: formation, membership agreement, 10 hours of regulatory review": "before-first-member",
  "Florida Seller of Travel registration and bond premium": "before-first-member",
  "General liability, professional (E&O), cyber": "before-first-member",
  "Host agency annual fee (Fora)": "before-category",
  "AI usage cap": "optional",
  "Two founding dinners (12 guests), 40 invitations, 12 cards": "before-first-member",
  "Founder commercial time: sales, partners, counsel": "before-launch",
};

export function gateOf(label: string): Gate {
  const g = MINIMUM_GATE[label];
  if (!g) throw new Error(`No budget gate for "${label}"`);
  return g;
}

const DEFERRED: GatedLine[] = [
  {
    gate: "before-category",
    label: "Aviation counsel (Part 295 referral structure)",
    amount: null,
    cash: true,
    why: "Before any aviation referral terms are signed; not automatically exempt",
  },
  {
    gate: "after-revenue",
    label: "First concierge (loaded salary)",
    amount: CONCIERGE_LOADED_ANNUAL,
    cash: true,
    why: "When Founding members exceed the founder's service hours (labor model hiring threshold)",
  },
  {
    gate: "after-revenue",
    label: "Workers' compensation",
    amount: low("ins-workers-comp"),
    cash: true,
    why: "With the first employee",
  },
  {
    gate: "after-revenue",
    label: "Database point-in-time recovery",
    amount: (low("supabase-pitr") ?? 0) * 12,
    cash: true,
    why: "When member records justify recovery beyond daily backups",
  },
  {
    gate: "optional",
    label: "Error monitoring (Sentry Team)",
    amount: (low("sentry-team") ?? 0) * 12,
    cash: true,
    why: "Hosting logs suffice for a small founding group",
  },
  {
    gate: "unnecessary",
    label: "IATAN, ARC, CLIA accreditation",
    amount: (low("iatan-head-office-application") ?? 0) + (low("arc-accreditation") ?? 0),
    cash: true,
    why: "Booking runs through the host agency; Biluxr issues no tickets",
  },
  {
    gate: "unnecessary",
    label: "California, Washington, Hawaii seller-of-travel registrations",
    amount: (low("ca-sot-registration") ?? 0) + (low("wa-sot-license") ?? 0),
    cash: true,
    why: "Only if Biluxr sells to residents there; counsel decides",
  },
  {
    gate: "unnecessary",
    label: "A second hosting subscription (Cloudflare Workers Paid)",
    amount: 60,
    cash: true,
    why: "Vercel Pro already covers production; Cloudflare only after a proven migration",
  },
];

export function gatedBudget(): GatedLine[] {
  const fromMinimum: GatedLine[] = MINIMUM_BUDGET.map((l) => ({
    gate: gateOf(l.label),
    label: l.label,
    amount: Math.round(l.amount),
    cash: l.cash,
    why: l.basis,
  }));
  return [...fromMinimum, ...DEFERRED];
}

export function totalsByGate(lines: GatedLine[] = gatedBudget()) {
  return GATES.map((g) => {
    const of = lines.filter((l) => l.gate === g.id);
    return {
      ...g,
      lines: of,
      cash: of.filter((l) => l.cash).reduce((s, l) => s + (l.amount ?? 0), 0),
      imputed: of.filter((l) => !l.cash).reduce((s, l) => s + (l.amount ?? 0), 0),
      unpriced: of.filter((l) => l.amount === null).length,
    };
  });
}
