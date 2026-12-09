/**
 * Multi-service orchestration: a journey as steps (flight, transfer, hotel,
 * dinner…) with dependencies, each carrying its own approval and booking
 * state. A generated plan is a proposal — it is confirmed step by step, only
 * when the member approves and the supplier confirms. The plan's overall
 * state is derived, never asserted.
 */
import type { AvailabilityClass, SupplierCategory } from "@/lib/suppliers/types";

export const STEP_STATES = [
  "proposed",
  "awaiting_member",
  "approved",
  "requested",
  "confirmed",
  "declined",
  "cancelled",
] as const;
export type StepState = (typeof STEP_STATES)[number];

export interface PlanStep {
  id: string;
  category: SupplierCategory;
  title: string;
  startsAt: string | null;
  endsAt: string | null;
  dependsOn: string[];
  state: StepState;
  /** How reliable this step's details are (see suppliers/types). */
  availabilityClass: AvailabilityClass;
  provider: string | null;
  confirmationNumber: string | null;
  /** Who approved, and when; required before anything is requested. */
  memberApprovedAt: string | null;
  /** Set when a step this one depends on changed, was cancelled or declined. */
  needsReview?: boolean;
  reviewReason?: string | null;
  /** Aviation: the carrier that flies it. Biluxr never operates aircraft. */
  operator?: { name: string; certificate: string; verifiedAt: string | null } | null;
  /** When the supplier's quote lapses; an expired quote cannot go further. */
  quoteExpiresAt?: string | null;
}

/** Why a step cannot go to the member or the supplier yet, or null. */
export function sourcingBlock(s: PlanStep, now = new Date()): string | null {
  if (s.quoteExpiresAt && new Date(s.quoteExpiresAt) <= now)
    return "This quote expired; ask the supplier for a fresh one.";
  if (s.category === "aviation" && !s.operator?.verifiedAt)
    return "Name and verify the operating carrier before this flight goes further.";
  return null;
}

export const STEP_TRANSITIONS: Record<StepState, readonly StepState[]> = {
  proposed: ["awaiting_member", "cancelled"],
  awaiting_member: ["approved", "proposed", "cancelled"],
  approved: ["requested", "cancelled"],
  requested: ["confirmed", "declined", "cancelled"],
  confirmed: ["cancelled"],
  declined: ["proposed", "cancelled"],
  cancelled: [],
};

export type PlanState =
  "draft" | "awaiting_member" | "in_progress" | "confirmed" | "needs_attention" | "cancelled";

export const PLAN_STATE_LABEL: Record<PlanState, string> = {
  draft: "Proposal — nothing is booked",
  awaiting_member: "Waiting for your approval",
  in_progress: "Being arranged",
  confirmed: "Confirmed",
  needs_attention: "Needs attention",
  cancelled: "Cancelled",
};

export class PlanError extends Error {}

/** A dependency cycle or an unknown dependency makes a plan invalid. */
export function validatePlan(steps: PlanStep[]): string[] {
  const problems: string[] = [];
  const ids = new Set(steps.map((s) => s.id));
  for (const s of steps)
    for (const d of s.dependsOn) if (!ids.has(d)) problems.push(`${s.id} depends on unknown ${d}`);
  const visiting = new Set<string>();
  const done = new Set<string>();
  const byId = new Map(steps.map((s) => [s.id, s]));
  const visit = (id: string, path: string[]): void => {
    if (done.has(id)) return;
    if (visiting.has(id)) {
      problems.push(`cycle: ${[...path, id].join(" → ")}`);
      return;
    }
    visiting.add(id);
    for (const d of byId.get(id)?.dependsOn ?? []) visit(d, [...path, id]);
    visiting.delete(id);
    done.add(id);
  };
  for (const s of steps) visit(s.id, []);
  for (const s of steps) {
    if (s.startsAt && s.endsAt && s.endsAt < s.startsAt)
      problems.push(`${s.id} ends before it starts`);
    for (const d of s.dependsOn) {
      const dep = byId.get(d);
      if (dep?.endsAt && s.startsAt && s.startsAt < dep.endsAt)
        problems.push(`${s.id} starts before ${d} ends`);
    }
  }
  return problems;
}

/** Steps in an order that respects dependencies. */
export function orderSteps(steps: PlanStep[]): PlanStep[] {
  if (validatePlan(steps).some((p) => p.startsWith("cycle") || p.includes("unknown")))
    throw new PlanError("The plan's dependencies are invalid.");
  const byId = new Map(steps.map((s) => [s.id, s]));
  const out: PlanStep[] = [];
  const seen = new Set<string>();
  const add = (s: PlanStep) => {
    if (seen.has(s.id)) return;
    for (const d of s.dependsOn) add(byId.get(d)!);
    seen.add(s.id);
    out.push(s);
  };
  [...steps].sort((a, b) => (a.startsAt ?? "").localeCompare(b.startsAt ?? "")).forEach(add);
  return out;
}

/**
 * Moves a step. A step is requested only after the member approved it and
 * every step it depends on is confirmed; confirmed needs a confirmation.
 */
export function transitionStep(
  steps: PlanStep[],
  id: string,
  to: StepState,
  detail: { at: string; confirmationNumber?: string },
): PlanStep[] {
  const step = steps.find((s) => s.id === id);
  if (!step) throw new PlanError("Unknown step.");
  if (!STEP_TRANSITIONS[step.state].includes(to))
    throw new PlanError(`A step cannot move from ${step.state} to ${to}.`);
  if (to === "requested") {
    if (!step.memberApprovedAt) throw new PlanError("The member has not approved this step.");
    const waiting = step.dependsOn.filter(
      (d) => steps.find((s) => s.id === d)?.state !== "confirmed",
    );
    if (waiting.length) throw new PlanError(`Confirm ${waiting.join(", ")} first.`);
  }
  if (to === "confirmed" && !detail.confirmationNumber?.trim())
    throw new PlanError("A confirmation needs the supplier's reference.");
  return steps.map((s) =>
    s.id !== id
      ? s
      : {
          ...s,
          state: to,
          memberApprovedAt:
            to === "approved" ? detail.at : to === "proposed" ? null : s.memberApprovedAt,
          confirmationNumber:
            to === "confirmed" ? detail.confirmationNumber!.trim() : s.confirmationNumber,
          availabilityClass: to === "confirmed" ? "verified" : s.availabilityClass,
        },
  );
}

/**
 * Every step affected by a change to `id`: its dependents, and theirs. A new
 * arrival airport means the transfer, the check-in and that evening's dinner
 * all need another look.
 */
export function affectedBy(steps: PlanStep[], id: string): string[] {
  const out: string[] = [];
  const queue = [id];
  while (queue.length) {
    const current = queue.shift()!;
    for (const s of steps)
      if (s.dependsOn.includes(current) && !out.includes(s.id) && s.id !== id) {
        out.push(s.id);
        queue.push(s.id);
      }
  }
  return out;
}

/** The plan's state, derived from its steps. */
export function planState(steps: PlanStep[]): PlanState {
  const live = steps.filter((s) => s.state !== "cancelled");
  if (steps.length > 0 && live.length === 0) return "cancelled";
  if (live.length === 0) return "draft";
  if (live.some((s) => s.state === "declined" || s.needsReview)) return "needs_attention";
  if (live.every((s) => s.state === "confirmed")) return "confirmed";
  if (
    live.some((s) => s.state === "requested" || s.state === "approved" || s.state === "confirmed")
  )
    return "in_progress";
  if (live.some((s) => s.state === "awaiting_member")) return "awaiting_member";
  return "draft";
}

/** Steps a person must act on next, and who. */
export function nextActions(
  steps: PlanStep[],
): { stepId: string; who: "member" | "concierge"; what: string }[] {
  const out: { stepId: string; who: "member" | "concierge"; what: string }[] = [];
  for (const s of orderSteps(steps)) {
    if (s.state === "awaiting_member")
      out.push({ stepId: s.id, who: "member", what: `Approve ${s.title}` });
    if (s.state === "proposed")
      out.push({ stepId: s.id, who: "concierge", what: `Send ${s.title} for approval` });
    if (s.state === "approved") {
      const ready = s.dependsOn.every((d) => steps.find((x) => x.id === d)?.state === "confirmed");
      if (ready)
        out.push({ stepId: s.id, who: "concierge", what: `Request ${s.title} from the provider` });
    }
    if (s.state === "declined")
      out.push({ stepId: s.id, who: "concierge", what: `Find an alternative to ${s.title}` });
    if (s.needsReview && s.state !== "cancelled")
      out.push({
        stepId: s.id,
        who: "concierge",
        what: `Review ${s.title}: ${s.reviewReason ?? "a step it depends on changed"}`,
      });
  }
  return out;
}

export const STEP_CATEGORY_LABEL: Record<SupplierCategory, string> = {
  hotel: "Stay",
  aviation: "Flight",
  yacht: "Yacht",
  residence: "Residence",
  mobility: "Driver",
  experience: "Experience",
  dining: "Dining",
  wellness: "Wellness",
};

export const STEP_STATE_STAFF_LABEL: Record<StepState, string> = {
  proposed: "Proposal",
  awaiting_member: "With the member",
  approved: "Approved by the member",
  requested: "Requested from the provider",
  confirmed: "Confirmed",
  declined: "Declined by the provider",
  cancelled: "Cancelled",
};

export const STEP_STATE_MEMBER_LABEL: Record<StepState, string> = {
  proposed: "Being revised by your concierge",
  awaiting_member: "Waiting for your approval",
  approved: "Approved — being requested",
  requested: "Requested from the provider",
  confirmed: "Confirmed",
  declined: "Unavailable — your concierge is finding an alternative",
  cancelled: "Cancelled",
};

export const STEP_TONE: Record<
  StepState,
  "neutral" | "attention" | "active" | "positive" | "muted" | "negative"
> = {
  proposed: "neutral",
  awaiting_member: "attention",
  approved: "active",
  requested: "active",
  confirmed: "positive",
  declined: "negative",
  cancelled: "muted",
};
