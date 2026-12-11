/**
 * Concierge labour economics (Phase VI §09). Pure and deterministic.
 *
 * What is measured and what is not:
 * - Every minute below is a planning assumption written from how a request
 *   moves through Biluxr's lifecycle. No live, timed AI run has been made:
 *   the production AI key is not activated, and no member request exists.
 * - The simulation draws from those assumptions with a fixed seed, so the
 *   same inputs give the same outputs. It shows the shape of the work (where
 *   time goes, how much is waiting), not a measurement of it.
 * - The 25 %, 50 % and 75 % reductions are hypotheses about how much
 *   person-time AI drafting could remove from the stages it can touch. None
 *   is a demonstrated saving. MEASUREMENT_PROTOCOL says how to replace them
 *   with observed numbers once real requests flow.
 */
import costs from "../../../research/phase4/launch-costs.json";
import { CONCIERGE_HOURLY, FOUNDER_YEAR, memberEconomics, PRODUCTIVE_HOURS } from "./corrected";
import { FOUNDING_OFFERS } from "./launch";

/**
 * - `ai-draft`: AI prepares a draft; a person reviews, edits and decides.
 * - `ai-assist`: a person does the work; AI summarises or checks.
 * - `human`: people only (supplier systems with no automation permission,
 *   payments, judgement, the member relationship).
 * - `waiting`: waiting on a member or supplier; no labour.
 */
export type StageClass = "ai-draft" | "ai-assist" | "human" | "waiting";

export interface Stage {
  key: string;
  label: string;
  cls: StageClass;
  why: string;
}

export const STAGES: Stage[] = [
  {
    key: "intake",
    label: "Intake",
    cls: "ai-assist",
    why: "AI turns the message into a structured brief; the concierge confirms it.",
  },
  {
    key: "clarify",
    label: "Clarifying questions",
    cls: "ai-draft",
    why: "AI drafts the questions; the concierge sends them.",
  },
  {
    key: "preferences",
    label: "Preferences and history",
    cls: "ai-assist",
    why: "Staff-only recall of the member's record; never shared with an agent outside Biluxr.",
  },
  {
    key: "research",
    label: "Research options",
    cls: "ai-draft",
    why: "Public sources and the research library; a person checks every fact.",
  },
  {
    key: "supplier",
    label: "Supplier enquiries",
    cls: "ai-assist",
    why: "Relationships are personal; AI drafts the note, a person sends it.",
  },
  {
    key: "supplier_wait",
    label: "Waiting for suppliers",
    cls: "waiting",
    why: "Availability and quotes come back on the supplier's time.",
  },
  {
    key: "compare",
    label: "Compare and price",
    cls: "ai-assist",
    why: "AI tabulates quotes; the concierge judges fit.",
  },
  {
    key: "proposal",
    label: "Proposal to the member",
    cls: "ai-draft",
    why: "AI drafts; the concierge edits and sends in their own voice.",
  },
  { key: "member_wait", label: "Member decision", cls: "waiting", why: "The member chooses." },
  {
    key: "booking",
    label: "Booking",
    cls: "human",
    why: "Booked by hand in the supplier's or host's system; no automation permission exists.",
  },
  {
    key: "payment",
    label: "Payment coordination",
    cls: "human",
    why: "The member pays the supplier or hosted checkout; Biluxr never advances money.",
  },
  {
    key: "confirmation",
    label: "Confirmation check",
    cls: "ai-assist",
    why: "AI compares the supplier's confirmation with the request; a person signs off.",
  },
  {
    key: "itinerary",
    label: "Itinerary",
    cls: "ai-draft",
    why: "AI assembles; the concierge checks every time and address.",
  },
  {
    key: "changes",
    label: "Changes and pre-trip",
    cls: "ai-assist",
    why: "Changes go back to suppliers by a person.",
  },
  {
    key: "support",
    label: "In-trip support and close",
    cls: "human",
    why: "Disruptions and the follow-up call are the relationship.",
  },
];

/** Share of baseline person-minutes the hypothesis removes, by stage class. */
const ADDRESSABLE: Record<StageClass, number> = {
  "ai-draft": 1,
  "ai-assist": 0.5,
  human: 0,
  waiting: 0,
};

export interface Archetype {
  key: string;
  label: string;
  /** Person-minutes per stage without AI, in STAGES order (assumption). */
  minutes: number[];
  /** Hours waiting on suppliers and on the member (assumption). */
  waitHours: { supplier: number; member: number };
  /** Probability a request needs rework: a decline, a change, a sold-out option (assumption). */
  exceptionRate: number;
  /** Requests per member per year, by tier (assumption). */
  perYear: Record<"founding" | "black" | "private", number>;
}

export const ARCHETYPES: Archetype[] = [
  {
    key: "dining",
    label: "Dinner reservation",
    minutes: [5, 5, 3, 15, 10, 0, 5, 5, 0, 10, 0, 3, 0, 5, 5],
    waitHours: { supplier: 6, member: 2 },
    exceptionRate: 0.25,
    perYear: { founding: 12, black: 30, private: 80 },
  },
  {
    key: "transfer",
    label: "Chauffeured transfer",
    minutes: [3, 3, 2, 5, 5, 0, 3, 3, 0, 10, 5, 3, 2, 3, 5],
    waitHours: { supplier: 2, member: 1 },
    exceptionRate: 0.1,
    perYear: { founding: 10, black: 30, private: 90 },
  },
  {
    key: "hotel",
    label: "Hotel stay",
    minutes: [5, 8, 5, 40, 15, 0, 15, 15, 0, 20, 5, 5, 10, 10, 10],
    waitHours: { supplier: 24, member: 12 },
    exceptionRate: 0.2,
    perYear: { founding: 6, black: 15, private: 40 },
  },
  {
    key: "villa",
    label: "Villa week",
    minutes: [10, 15, 5, 90, 40, 0, 30, 30, 0, 30, 15, 10, 20, 20, 20],
    waitHours: { supplier: 48, member: 48 },
    exceptionRate: 0.3,
    perYear: { founding: 0.5, black: 2, private: 6 },
  },
  {
    key: "aviation",
    label: "Charter flight (broker)",
    minutes: [10, 15, 5, 30, 30, 0, 20, 20, 0, 20, 10, 10, 15, 20, 20],
    waitHours: { supplier: 6, member: 6 },
    exceptionRate: 0.3,
    perYear: { founding: 1, black: 4, private: 12 },
  },
  {
    key: "trip",
    label: "Multi-city journey",
    minutes: [20, 30, 10, 240, 90, 0, 60, 90, 0, 90, 20, 20, 60, 45, 45],
    waitHours: { supplier: 72, member: 72 },
    exceptionRate: 0.4,
    perYear: { founding: 1, black: 4, private: 10 },
  },
  {
    key: "event",
    label: "Event access",
    minutes: [5, 10, 3, 30, 20, 0, 15, 10, 0, 15, 5, 5, 5, 10, 10],
    waitHours: { supplier: 48, member: 12 },
    exceptionRate: 0.35,
    perYear: { founding: 2, black: 5, private: 12 },
  },
];

/** Rework adds this share of the research, supplier and booking minutes again. */
const REWORK_SHARE = 0.5;
const REWORK_STAGES = new Set(["research", "supplier", "compare", "booking"]);

// ── AI cost per stage (Opus 5.5 list prices from launch-costs.json) ─────────
type CostItem = (typeof costs.items)[number];
const price = (id: string) => (costs.items as CostItem[]).find((i) => i.id === id)?.high ?? 0;
const INPUT_PER_TOKEN = price("claude-opus-5-5-input") / 1_000_000;
const OUTPUT_PER_TOKEN = price("claude-opus-5-5-output") / 1_000_000;
const SEARCH_EACH = price("claude-web-search") / 1_000;

/** Tokens and seconds per AI step (assumption), and searches for research. */
const AI_STEP: Record<
  "ai-draft" | "ai-assist",
  { input: number; output: number; seconds: number }
> = {
  "ai-draft": { input: 20_000, output: 2_000, seconds: 60 },
  "ai-assist": { input: 8_000, output: 800, seconds: 20 },
};
const RESEARCH_SEARCHES = 5;

export function aiCostPerRequest(): number {
  let usd = 0;
  for (const s of STAGES) {
    if (s.cls !== "ai-draft" && s.cls !== "ai-assist") continue;
    const step = AI_STEP[s.cls];
    usd += step.input * INPUT_PER_TOKEN + step.output * OUTPUT_PER_TOKEN;
    if (s.key === "research") usd += RESEARCH_SEARCHES * SEARCH_EACH;
  }
  return usd;
}

// ── Seeded simulation ──────────────────────────────────────────────────────

/** Mulberry32: a tiny deterministic generator. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export const SCENARIOS = [0, 0.25, 0.5, 0.75] as const;
export type Reduction = (typeof SCENARIOS)[number];

export interface SimResult {
  archetype: string;
  label: string;
  reduction: Reduction;
  runs: number;
  /** Mean person-minutes per request. */
  humanMinutes: number;
  /** 90th-percentile person-minutes. */
  humanP90: number;
  /** Machine seconds per request (AI steps only). */
  aiSeconds: number;
  /** Mean hours waiting on suppliers and the member. */
  waitingHours: number;
  /** Mean elapsed hours: waiting plus person and machine time, end to end. */
  elapsedHours: number;
  /** Share of runs that needed rework. */
  exceptionShare: number;
  /** Person-minutes spent reviewing AI output (never zero while AI drafts). */
  reviewMinutes: number;
}

/** Minutes a person spends on a stage under a reduction hypothesis. */
export function stageMinutes(stage: Stage, baseline: number, reduction: Reduction) {
  const removed = baseline * reduction * ADDRESSABLE[stage.cls];
  // A person always reviews what AI drafted: at least a fifth of the baseline stays.
  const floor = stage.cls === "ai-draft" ? baseline * 0.2 : 0;
  const minutes = Math.max(baseline - removed, floor);
  return {
    minutes,
    review: stage.cls === "ai-draft" && reduction > 0 ? Math.min(minutes, floor) : 0,
  };
}

export function simulate(a: Archetype, reduction: Reduction, runs = 500, seed = 6): SimResult {
  const rand = seeded(seed + a.key.length * 101);
  const spread = () => 0.7 + rand() * 0.8; // 0.7× to 1.5× the assumption
  const humans: number[] = [];
  let ai = 0;
  let waiting = 0;
  let exceptions = 0;
  let review = 0;
  for (let r = 0; r < runs; r++) {
    let minutes = 0;
    const exception = rand() < a.exceptionRate;
    if (exception) exceptions++;
    STAGES.forEach((s, i) => {
      const base = (a.minutes[i] ?? 0) * spread();
      const m = stageMinutes(s, base, reduction);
      minutes += m.minutes;
      review += m.review;
      if (exception && REWORK_STAGES.has(s.key)) minutes += m.minutes * REWORK_SHARE;
      if (reduction > 0 && (s.cls === "ai-draft" || s.cls === "ai-assist"))
        ai += AI_STEP[s.cls].seconds;
    });
    waiting += (a.waitHours.supplier + a.waitHours.member) * spread() * (exception ? 1.5 : 1);
    humans.push(minutes);
  }
  humans.sort((x, y) => x - y);
  const mean = humans.reduce((s, m) => s + m, 0) / runs;
  const wait = waiting / runs;
  const aiSeconds = ai / runs;
  return {
    archetype: a.key,
    label: a.label,
    reduction,
    runs,
    humanMinutes: Math.round(mean),
    humanP90: Math.round(humans[Math.floor(runs * 0.9)] ?? mean),
    aiSeconds: Math.round(aiSeconds),
    waitingHours: Math.round(wait * 10) / 10,
    elapsedHours: Math.round((wait + mean / 60 + aiSeconds / 3600) * 10) / 10,
    exceptionShare: Math.round((exceptions / runs) * 100) / 100,
    reviewMinutes: Math.round(review / runs),
  };
}

// ── Tier economics ─────────────────────────────────────────────────────────

/** Hours a week each tier promises coverage (from the service commitments). */
export const COVERAGE_HOURS: Record<"founding" | "black" | "private", number> = {
  founding: 55, // weekdays 9–19, Saturdays by message
  black: 126, // 07:00–01:00, seven days (plus on-call for active trips)
  private: 168, // 24/7
};
/** Hours a week one concierge is on shift (assumption). */
export const SHIFT_HOURS = 40;

export interface TierLabor {
  slug: "founding" | "black" | "private";
  reduction: Reduction;
  requestsPerYear: number;
  hoursPerMember: number;
  membersPerConcierge: number;
  aiCostPerMember: number;
  labourPerMember: number;
  /** Fee minus every per-member cost, labour and AI included. */
  contribution: number;
  /** People needed to staff the promised hours, whatever the load. */
  coverageStaff: number;
  /** Members the founder alone can serve (900 service hours a year). */
  founderCapacity: number;
}

export function tierLabor(slug: TierLabor["slug"], reduction: Reduction): TierLabor {
  let minutes = 0;
  let requests = 0;
  for (const a of ARCHETYPES) {
    const n = a.perYear[slug];
    requests += n;
    minutes += n * simulate(a, reduction).humanMinutes;
  }
  const hours = minutes / 60;
  const offer = FOUNDING_OFFERS.find((o) => o.slug === slug)!;
  const m = memberEconomics(offer);
  const ai = reduction > 0 ? requests * aiCostPerRequest() : 0;
  const labour = hours * CONCIERGE_HOURLY;
  return {
    slug,
    reduction,
    requestsPerYear: Math.round(requests * 10) / 10,
    hoursPerMember: Math.round(hours),
    membersPerConcierge: Math.floor(PRODUCTIVE_HOURS / hours),
    aiCostPerMember: Math.round(ai),
    labourPerMember: Math.round(labour),
    contribution: Math.round(m.cashContribution - labour - ai),
    coverageStaff: Math.ceil(COVERAGE_HOURS[slug] / SHIFT_HOURS),
    founderCapacity: Math.floor(FOUNDER_YEAR.serviceHours / hours),
  };
}

export function laborTable() {
  return (["founding", "black", "private"] as const).flatMap((slug) =>
    SCENARIOS.map((r) => tierLabor(slug, r)),
  );
}

/**
 * Hiring thresholds at a given hypothesis: when service hours, not coverage,
 * call for the next person. Coverage for Black and Private needs staff before
 * the first sale, whatever the load (see each tier's prerequisite).
 */
export function hiringThresholds(reduction: Reduction = 0) {
  const f = tierLabor("founding", reduction);
  return {
    firstConciergeAtFoundingMembers: f.founderCapacity + 1,
    foundingPerConcierge: f.membersPerConcierge,
    blackRequiresStaffBeforeSale: tierLabor("black", reduction).coverageStaff,
    privateRequiresStaffBeforeSale: tierLabor("private", reduction).coverageStaff,
  };
}

export const MEASUREMENT_PROTOCOL = [
  "Record start and end of every stage on each real request (person-minutes, waiting, machine seconds) for the first 30 requests; no estimates.",
  "Alternate requests with and without AI drafting for the same archetype, the concierge blind to which is being compared afterwards.",
  "Score quality on each: facts correct, member preferences honoured, supplier confirmation matches, rework needed (yes or no).",
  "Count AI tokens and searches from the usage ledger, not from estimates.",
  "Replace the assumptions in ARCHETYPES with medians once an archetype has 10 observations; keep the hypothesis labels until then.",
  "A reduction counts as demonstrated only if quality is no worse and the difference holds over at least 10 pairs.",
];
