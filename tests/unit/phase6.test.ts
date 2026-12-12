import Anthropic from "@anthropic-ai/sdk";
import { afterEach, describe, expect, it } from "vitest";
import { mayHaveBilled, reservationMicros } from "@/lib/ai/service";
import { MODEL_PRICES, priceFor } from "@/lib/ai/pricing";
import {
  FAIL_CLOSED_SCOPES,
  failsClosed,
  rateLimitMessage,
  setSharedRateLimitStoreForTests,
  takeRateLimit,
  UNAVAILABLE_MESSAGE,
} from "@/lib/rate-limit";

import batchOneSuppliers from "../../research/phase5/batch-one-suppliers.json";
import batchOneProviders from "../../research/phase5/batch-one-providers.json";
import batchOneReferrals from "../../research/phase5/batch-one-referrals.json";
import { normalizeDrafts } from "@/lib/outreach/prepared";
import { reviewChecks } from "@/lib/outreach/review";
import {
  OPPORTUNITIES,
  PRIORITY_CRITERIA,
  REFERRAL_PLAYS,
  SUPPLIER_PLAYS,
  opportunityFor,
  priorityScore,
  ranked,
} from "@/lib/outreach/priorities";
import { ITEM_PERMISSIONS, PERMISSION_KINDS } from "@/lib/outreach/permissions";
import { ACTIVATION_ITEMS } from "@/lib/launch/activation";

import {
  ALTERNATIVE_HOST,
  evaluateFora,
  FORA_QUESTIONS,
  parseForaAnswers,
  type AnswerClass,
} from "@/lib/outreach/fora-evaluation";

import { findInRegistry, registryKey } from "@/lib/outreach/registry";

import {
  ARCHETYPES,
  hiringThresholds,
  SCENARIOS,
  simulate,
  STAGES,
  stageMinutes,
  tierLabor,
} from "@/lib/economics/labor";
import { gatedBudget, totalsByGate } from "@/lib/economics/gates";
import { MINIMUM_BUDGET } from "@/lib/economics/corrected";

import { activationView } from "@/lib/launch/activation";
import { decisionSheet } from "@/lib/launch/decisions";

describe("shared rate limiter failure policy", () => {
  let restore: (() => void) | null = null;
  afterEach(() => {
    restore?.();
    restore = null;
  });
  const unique = (scope: string) => `${scope}:${Math.random().toString(36).slice(2)}`;

  it("treats every sensitive endpoint's scope as fail-closed", () => {
    for (const scope of [
      "signin",
      "invitation",
      "verify",
      "agent",
      "checkout",
      "apply",
      "credential-issue",
      "credential-redeem",
    ])
      expect(FAIL_CLOSED_SCOPES.has(scope), scope).toBe(true);
    expect(failsClosed("contact:1.2.3.4")).toBe(false);
    expect(failsClosed("request:user")).toBe(false);
  });

  it("refuses a sensitive request as unavailable when the shared store errors", async () => {
    restore = setSharedRateLimitStoreForTests(async () => {
      throw new Error("connection refused");
    });
    const result = await takeRateLimit(unique("signin"), 5);
    expect(result).toEqual({ ok: false, reason: "unavailable" });
    expect(rateLimitMessage(result)).toBe(UNAVAILABLE_MESSAGE);
  });

  it("refuses a sensitive request when the shared store is not configured", async () => {
    restore = setSharedRateLimitStoreForTests(null);
    expect(await takeRateLimit(unique("agent"), 120, 60_000)).toEqual({
      ok: false,
      reason: "unavailable",
    });
  });

  it("lets a non-sensitive request through on the local limit when the store errors", async () => {
    restore = setSharedRateLimitStoreForTests(async () => {
      throw new Error("timeout");
    });
    expect(await takeRateLimit(unique("contact"), 5)).toEqual({ ok: true });
  });

  it("obeys the shared store when it answers", async () => {
    let calls = 0;
    restore = setSharedRateLimitStoreForTests(async () => ++calls <= 2);
    const key = unique("apply");
    expect((await takeRateLimit(key, 10)).ok).toBe(true);
    expect((await takeRateLimit(key, 10)).ok).toBe(true);
    const third = await takeRateLimit(key, 10);
    expect(third).toEqual({ ok: false, reason: "limited" });
    expect(rateLimitMessage(third)).toMatch(/Too many attempts/);
  });

  it("never reaches the shared store once the local limit is spent", async () => {
    let calls = 0;
    restore = setSharedRateLimitStoreForTests(async () => {
      calls += 1;
      return true;
    });
    const key = unique("verify");
    for (let i = 0; i < 3; i++) await takeRateLimit(key, 3);
    expect(await takeRateLimit(key, 3)).toEqual({ ok: false, reason: "limited" });
    expect(calls).toBe(3);
  });
});

describe("AI cost policy", () => {
  it("charges an unknown model at the most expensive rate", () => {
    const highest = Math.max(...Object.values(MODEL_PRICES).map((p) => p.output));
    expect(priceFor("claude-unknown-9").output).toBeGreaterThanOrEqual(highest);
    expect(reservationMicros("claude-unknown-9", 1000)).toBeGreaterThan(
      reservationMicros("claude-opus-5-5", 1000),
    );
  });

  it("settles at zero only for failures the provider rejects before any work", () => {
    const headers = new Headers();
    const bad = new Anthropic.BadRequestError(400, undefined, "bad", headers);
    const auth = new Anthropic.AuthenticationError(401, undefined, "auth", headers);
    const limited = new Anthropic.RateLimitError(429, undefined, "slow", headers);
    const server = new Anthropic.InternalServerError(500, undefined, "boom", headers);
    expect(mayHaveBilled(bad)).toBe(false);
    expect(mayHaveBilled(auth)).toBe(false);
    expect(mayHaveBilled(limited)).toBe(false);
    expect(mayHaveBilled(server)).toBe(true);
    expect(mayHaveBilled(new Anthropic.APIConnectionTimeoutError())).toBe(true);
    expect(mayHaveBilled(new Error("socket hang up"))).toBe(true);
  });
});

// ── Phase VI §02–03: batch one review, priorities and permissions ──

const batchOne = [
  ...normalizeDrafts("batch1-suppliers", batchOneSuppliers),
  ...normalizeDrafts("batch1-providers", batchOneProviders),
  ...normalizeDrafts("batch1-referrals", batchOneReferrals),
];

describe("batch one founder review", () => {
  it("holds 31 reviewed messages", () => {
    expect(batchOne).toHaveLength(31);
    for (const d of batchOne) expect(d.review?.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("clears every blocker on the day of review", () => {
    for (const d of batchOne) {
      const blocked = reviewChecks(d, "2026-12-11").filter(
        (c) => !c.ok && c.severity === "blocker",
      );
      expect(blocked.map((c) => `${d.organization}: ${c.key}`)).toEqual([]);
    }
  });

  it("states the stage once and is written to each organization", () => {
    for (const d of batchOne) {
      const checks = reviewChecks(d, "2026-12-11");
      for (const key of ["stage", "posture", "personalized", "follow_up"])
        expect(checks.find((c) => c.key === key)?.ok, `${d.organization}: ${key}`).toBe(true);
    }
  });

  it("blocks a stale contact", () => {
    const stale = reviewChecks(batchOne[0]!, "2027-03-01").find((c) => c.key === "contact_current");
    expect(stale?.ok).toBe(false);
  });
});

describe("priorities", () => {
  it("weights sum to 100 and every message is scored once", () => {
    expect(PRIORITY_CRITERIA.reduce((s, c) => s + c.weight, 0)).toBe(100);
    expect(OPPORTUNITIES).toHaveLength(31);
    for (const d of batchOne) expect(opportunityFor(d.organization), d.organization).toBeDefined();
    const names = OPPORTUNITIES.map((o) => o.organization);
    expect(new Set(names).size).toBe(names.length);
  });

  it("scores on a 0–100 scale", () => {
    for (const o of OPPORTUNITIES) {
      const s = priorityScore(o.scores);
      expect(s).toBeGreaterThanOrEqual(20);
      expect(s).toBeLessThanOrEqual(100);
    }
    const [first, second] = ranked("suppliers");
    expect(first!.score).toBeGreaterThanOrEqual(second!.score);
  });

  it("names five supplier and five referral plays drawn from batch one", () => {
    expect(SUPPLIER_PLAYS).toHaveLength(5);
    expect(REFERRAL_PLAYS).toHaveLength(5);
    for (const p of SUPPLIER_PLAYS)
      expect(opportunityFor(p.organization)?.set).not.toBe("referrals");
    for (const p of REFERRAL_PLAYS) expect(opportunityFor(p.organization)?.set).toBe("referrals");
    // Referral plays are the top five by score, in order.
    expect(REFERRAL_PLAYS.map((p) => p.organization)).toEqual(
      ranked("referrals")
        .slice(0, 5)
        .map((o) => o.organization),
    );
    // Supplier plays are the best-scored option per category, in score order.
    const scores = SUPPLIER_PLAYS.map((p) => priorityScore(opportunityFor(p.organization)!.scores));
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    for (const p of SUPPLIER_PLAYS) {
      const o = opportunityFor(p.organization)!;
      const best = Math.max(
        ...OPPORTUNITIES.filter((x) => x.set !== "referrals" && x.coverage === o.coverage).map(
          (x) => priorityScore(x.scores),
        ),
      );
      expect(priorityScore(o.scores), p.organization).toBe(best);
    }
    // Supplier plays cover five different service categories.
    const coverage = SUPPLIER_PLAYS.map((p) => opportunityFor(p.organization)?.coverage);
    expect(new Set(coverage).size).toBe(5);
    for (const p of [...SUPPLIER_PLAYS, ...REFERRAL_PLAYS])
      for (const v of Object.values(p)) expect(v.length).toBeGreaterThan(0);
  });
});

describe("permission kinds", () => {
  it("keeps six separate permissions, agents hold none", () => {
    expect(PERMISSION_KINDS.map((k) => k.id)).toEqual([
      "informational",
      "follow_up",
      "application",
      "terms",
      "spending",
      "signature",
    ]);
    for (const k of PERMISSION_KINDS) expect(["L3", "L4", "L5"]).toContain(k.level);
  });

  it("maps every Activation Desk item", () => {
    for (const i of ACTIVATION_ITEMS) expect(ITEM_PERMISSIONS[i.id], i.id).toBeDefined();
    expect(Object.keys(ITEM_PERMISSIONS).sort()).toEqual(ACTIVATION_ITEMS.map((i) => i.id).sort());
  });
});

describe("Fora reply evaluation", () => {
  const all = (c: AnswerClass) =>
    Object.fromEntries(FORA_QUESTIONS.map((q) => [q.n, c])) as Record<number, AnswerClass>;

  it("asks the same 14 questions as the message", () => {
    expect(FORA_QUESTIONS.map((q) => q.n)).toEqual([...Array(14)].map((_, i) => i + 1));
    expect(FORA_QUESTIONS.filter((q) => q.trigger).map((q) => q.n)).toEqual([1, 2, 3, 7, 13]);
    const fora = batchOne.find((d) => d.organization.startsWith("Fora"))!;
    expect(fora.body).toMatch(/\n14\. /);
  });

  it("waits while a deciding point is unanswered", () => {
    expect(evaluateFora({}).kind).toBe("awaiting");
    expect(evaluateFora({ ...all("compatible"), 7: "unanswered" }).kind).toBe("awaiting");
  });

  it("switches to the alternative host on any deciding incompatibility", () => {
    for (const n of [1, 2, 3, 7, 13]) {
      const v = evaluateFora({ ...all("compatible"), [n]: "incompatible" });
      expect(v.kind).toBe("switch");
      expect(v.detail).toContain(ALTERNATIVE_HOST);
    }
    // A non-deciding incompatibility does not.
    expect(evaluateFora({ ...all("compatible"), 6: "incompatible" }).kind).toBe("fit");
  });

  it("sends legal and negotiation points ahead of any application", () => {
    expect(evaluateFora({ ...all("compatible"), 10: "legal", 12: "negotiate" }).kind).toBe(
      "counsel",
    );
    expect(evaluateFora({ ...all("restricted"), 12: "negotiate" }).kind).toBe("negotiate");
    const fit = evaluateFora(all("restricted"));
    expect(fit.kind).toBe("fit");
    expect(fit.detail).toMatch(/separate application and spending authorization/);
  });

  it("ignores unknown values in the address", () => {
    expect(parseForaAnswers({ q1: "compatible", q2: "yes", q99: "compatible" })).toEqual({
      1: "compatible",
    });
  });
});

describe("opportunity registry", () => {
  it("matches organizations written differently", () => {
    expect(registryKey("Fora Travel")).toBe(registryKey("fora travel, inc."));
    expect(registryKey("ONE Sotheby's International Realty")).toBe(
      registryKey("ONE Sotheby’s International Realty"),
    );
    expect(registryKey("Blacklane (Blacklane GmbH, Berlin)")).toBe("blacklane");
    expect(registryKey("The Bath Club")).toBe("bath club");
    expect(registryKey("Northrop & Johnson")).toBe(registryKey("Northrop and Johnson"));
    expect(registryKey("Wheels Up")).not.toBe(registryKey("Linear Air"));
  });

  it("prefers the research reference, then the name", () => {
    const rows = [
      { id: "a", organization: "Fora", researchRef: null },
      { id: "b", organization: "Something else", researchRef: "ref-x" },
    ];
    expect(findInRegistry(rows, { prospectRef: "ref-x", organization: "Fora" })?.id).toBe("b");
    expect(findInRegistry(rows, { prospectRef: "ref-y", organization: "FORA" })?.id).toBe("a");
    expect(findInRegistry(rows, { prospectRef: "ref-y", organization: "GTN" })).toBeUndefined();
  });

  it("finds no duplicate organizations within batch one", () => {
    const keys = batchOne.map((d) => registryKey(d.organization));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("concierge labour model", () => {
  it("has fifteen classified stages and archetypes with a minute per stage", () => {
    expect(STAGES).toHaveLength(15);
    for (const a of ARCHETYPES) expect(a.minutes).toHaveLength(15);
    // Booking and payment stay with people: no automation permission exists.
    for (const k of ["booking", "payment"])
      expect(STAGES.find((s) => s.key === k)?.cls).toBe("human");
  });

  it("is deterministic", () => {
    const a = ARCHETYPES[0]!;
    expect(simulate(a, 0.5)).toEqual(simulate(a, 0.5));
  });

  it("never removes the person reviewing an AI draft", () => {
    const draft = STAGES.find((s) => s.cls === "ai-draft")!;
    expect(stageMinutes(draft, 100, 0.75).minutes).toBeGreaterThanOrEqual(20);
    const human = STAGES.find((s) => s.cls === "human")!;
    expect(stageMinutes(human, 100, 0.75).minutes).toBe(100);
  });

  it("baseline hours stay close to the Phase V plan hours", () => {
    const plan = { founding: 80, black: 220, private: 650 } as const;
    for (const slug of ["founding", "black", "private"] as const) {
      const h = tierLabor(slug, 0).hoursPerMember;
      expect(Math.abs(h - plan[slug]) / plan[slug]).toBeLessThan(0.15);
    }
  });

  it("reductions lower hours monotonically; coverage staff does not change", () => {
    const rows = SCENARIOS.map((r) => tierLabor("black", r));
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i]!.hoursPerMember).toBeLessThan(rows[i - 1]!.hoursPerMember);
      expect(rows[i]!.coverageStaff).toBe(rows[0]!.coverageStaff);
    }
    expect(hiringThresholds(0).blackRequiresStaffBeforeSale).toBeGreaterThanOrEqual(3);
  });

  it("waiting dominates elapsed time", () => {
    for (const a of ARCHETYPES) {
      const r = simulate(a, 0);
      expect(r.waitingHours).toBeGreaterThan(r.humanMinutes / 60);
    }
  });
});

describe("budget gates (Phase VII capital sequence)", () => {
  it("keeps every minimum-budget cash amount, split by milestone", () => {
    const lines = gatedBudget();
    const cash = (ls: { cash: boolean; amount: number | null }[]) =>
      Math.round(ls.filter((l) => l.cash).reduce((s, l) => s + (l.amount ?? 0), 0));
    // Same total as the minimum budget, plus the deferred and not-needed lines.
    const minimum = cash(MINIMUM_BUDGET);
    const extra = cash(
      lines.filter((l) =>
        [
          "First concierge",
          "Workers",
          "point-in-time",
          "Error monitoring",
          "Not needed",
          "AI benchmark",
        ].some((k) => l.label.includes(k)),
      ),
    );
    expect(Math.abs(cash(lines) - extra - minimum)).toBeLessThanOrEqual(2);
    const fees = totalsByGate().find((g) => g.id === "before-fees")!;
    for (const required of ["Counsel", "Seller of Travel", "General liability"])
      expect(fees.lines.some((l) => l.label.includes(required))).toBe(true);
  });
});

describe("decision sheet", () => {
  it("lists every open item once, split by whether it can be authorized now", () => {
    const view = activationView([]);
    const { now, needsInfo } = decisionSheet(view);
    expect(now.length + needsInfo.length).toBe(view.length);
    for (const r of now) expect(r.needs).toEqual([]);
    for (const r of needsInfo) expect(r.needs.length).toBeGreaterThan(0);
    // Outreach waits for the approval route and the sender.
    const batch = needsInfo.find((r) => r.id === "batch-distribution")!;
    expect(batch.needs.join(" ")).toMatch(/how outreach is approved/i);
    expect(now.some((r) => r.id === "approval-route")).toBe(true);
  });

  it("drops an item once it is recorded done", () => {
    const view = activationView([
      {
        itemId: "approval-route",
        status: "done",
        note: null,
        evidence: "invited",
        updatedAt: null,
        updatedBy: null,
      },
    ]);
    const { now, needsInfo } = decisionSheet(view);
    expect([...now, ...needsInfo].some((r) => r.id === "approval-route")).toBe(false);
  });
});
