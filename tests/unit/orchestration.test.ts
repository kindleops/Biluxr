import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PlanError,
  STEP_STATES,
  STEP_TRANSITIONS,
  affectedBy,
  nextActions,
  orderSteps,
  planState,
  transitionStep,
  validatePlan,
  type PlanStep,
} from "@/lib/orchestration/plan";

const step = (id: string, over: Partial<PlanStep> = {}): PlanStep => ({
  id,
  category: "hotel",
  title: id,
  startsAt: null,
  endsAt: null,
  dependsOn: [],
  state: "proposed",
  availabilityClass: "request",
  provider: null,
  confirmationNumber: null,
  memberApprovedAt: null,
  ...over,
});

const at = "2026-12-10T10:00:00Z";

describe("orchestration", () => {
  const plan = [
    step("hotel", { startsAt: "2027-05-22T15:00:00Z", dependsOn: ["flight"] }),
    step("flight", {
      category: "aviation",
      startsAt: "2027-05-22T09:00:00Z",
      endsAt: "2027-05-22T12:00:00Z",
    }),
    step("transfer", {
      category: "mobility",
      startsAt: "2027-05-22T12:30:00Z",
      dependsOn: ["flight"],
    }),
  ];

  it("a generated plan is a proposal, not a confirmation", () => {
    expect(planState(plan)).toBe("draft");
  });

  it("orders by dependencies and detects cycles", () => {
    expect(orderSteps(plan).map((s) => s.id)[0]).toBe("flight");
    const cyc = [step("a", { dependsOn: ["b"] }), step("b", { dependsOn: ["a"] })];
    expect(validatePlan(cyc).some((p) => p.startsWith("cycle"))).toBe(true);
    expect(() => orderSteps(cyc)).toThrow(PlanError);
    expect(validatePlan([step("x", { dependsOn: ["nope"] })])[0]).toMatch(/unknown/);
  });

  it("requests nothing without member approval or before dependencies confirm", () => {
    let p = transitionStep(plan, "hotel", "awaiting_member", { at });
    expect(planState(p)).toBe("awaiting_member");
    expect(() => transitionStep(p, "hotel", "requested", { at })).toThrow(PlanError);
    p = transitionStep(p, "hotel", "approved", { at });
    expect(() => transitionStep(p, "hotel", "requested", { at })).toThrow(/Confirm flight first/);
    expect(
      nextActions(p).some(
        (a) => a.stepId === "hotel" && a.who === "concierge" && a.what.startsWith("Request"),
      ),
    ).toBe(false);
  });

  it("confirms only with a supplier reference, and the plan follows its steps", () => {
    let p = plan;
    for (const id of ["flight", "transfer", "hotel"]) {
      p = transitionStep(p, id, "awaiting_member", { at });
      p = transitionStep(p, id, "approved", { at });
    }
    p = transitionStep(p, "flight", "requested", { at });
    expect(() => transitionStep(p, "flight", "confirmed", { at })).toThrow(/reference/);
    p = transitionStep(p, "flight", "confirmed", { at, confirmationNumber: "OP-123" });
    expect(p.find((s) => s.id === "flight")?.availabilityClass).toBe("verified");
    expect(planState(p)).toBe("in_progress");
    p = transitionStep(p, "hotel", "requested", { at });
    p = transitionStep(p, "hotel", "declined", { at });
    expect(planState(p)).toBe("needs_attention");
    expect(nextActions(p).some((a) => a.what.startsWith("Find an alternative"))).toBe(true);
  });
});

describe("orchestration in the database", () => {
  it("keeps STEP_TRANSITIONS and plan_step_transition_allowed identical", () => {
    const sql = readFileSync("supabase/migrations/20261212000100_phase3_experience.sql", "utf8");
    const body = sql.slice(
      sql.indexOf("function public.plan_step_transition_allowed"),
      sql.indexOf("create or replace function public.request_plan_steps_guard"),
    );
    for (const from of STEP_STATES) {
      const match = body.match(new RegExp(`when '${from}' then to_state in \\(([^)]*)\\)`));
      const dbTargets = match
        ? [...match[1]!.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort()
        : [];
      expect([...STEP_TRANSITIONS[from]].sort(), `transitions from ${from}`).toEqual(dbTargets);
    }
  });

  it("finds every step a change affects, transitively", () => {
    const steps = [
      step("flight"),
      step("transfer", { dependsOn: ["flight"] }),
      step("checkin", { dependsOn: ["transfer"] }),
      step("dinner", { dependsOn: ["checkin"] }),
      step("spa"),
    ];
    expect(affectedBy(steps, "flight").sort()).toEqual(["checkin", "dinner", "transfer"]);
    expect(affectedBy(steps, "spa")).toEqual([]);
  });

  it("a step flagged for review puts the plan in need of attention", () => {
    const steps = [
      step("a", {
        state: "approved",
        memberApprovedAt: at,
        needsReview: true,
        reviewReason: "x was cancelled",
      }),
    ];
    expect(planState(steps)).toBe("needs_attention");
    expect(nextActions(steps).some((n) => n.what.startsWith("Review a"))).toBe(true);
  });
});
