import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import distribution from "../../research/phase4/distribution-drafts.json";
import foundational from "../../research/phase4/foundational-drafts.json";
import providers from "../../research/phase4/provider-drafts.json";
import referrals from "../../research/phase4/referral-drafts.json";
import { costMicros, priceFor, worstCaseMicros } from "@/lib/ai/pricing";
import { loadCandidates } from "@/lib/brand/candidates";
import {
  BUDGET_SCENARIOS,
  FOUNDING_OFFERS,
  breakEven,
  budgetTotal,
  feeSensitivity,
  firstYearTiming,
  paymentFee,
} from "@/lib/economics/launch";
import { ACTIVATION_ITEMS, founderSequence } from "@/lib/launch/activation";
import { OPT_OUT_PATTERN, complianceChecks, complianceStatus } from "@/lib/outreach/compliance";
import { normalizeDrafts } from "@/lib/outreach/prepared";
import {
  assertModeAllowed,
  checkoutParams,
  readEvent,
  signStripePayload,
  stripeModeOf,
  verifyStripeSignature,
} from "@/lib/payments/stripe";

const GOOD_BODY = `Dear Ms Rivera,

I am writing from Biluxr, a private membership concierge founded in Miami. We are pre-launch and
opening with a small founding cohort in South Florida. Your team's work on private dining for
small groups is exactly what our first members ask about, and I would value a short conversation
about how an introduction from us could work for you, on terms you set. There is no commitment and
nothing to sign; we would simply like to understand how you prefer to receive guests who arrive
with their preferences already understood, so that the first request is a good one.

If this is not a fit, reply and we will not write again.

{{sender_name}}`;

describe("outreach compliance", () => {
  it("a specific, honest draft needs only the sender to be assigned", () => {
    const items = complianceChecks({
      subject: "An introduction from Biluxr",
      body: GOOD_BODY,
      recipientEmail: "events@example.com",
      evidenceCount: 2,
      senderApproved: false,
    });
    const blockers = items.filter((i) => !i.ok && i.severity === "blocker").map((i) => i.key);
    expect(blockers).toEqual(["sender"]);
    expect(complianceStatus(items)).toBe("blocked");
  });

  it("banned words, missing opt-out, invented members and suppression all block", () => {
    const items = complianceChecks({
      subject: "Exclusive access",
      body: "Our members include several families. {{first_name}}, let us talk.",
      recipientEmail: "x@example.com",
      senderApproved: true,
      suppressed: "Asked not to be contacted",
    });
    const blocked = new Set(
      items.filter((i) => !i.ok && i.severity === "blocker").map((i) => i.key),
    );
    for (const key of ["banned_words", "opt_out", "placeholders", "claims", "suppression"])
      expect(blocked.has(key), key).toBe(true);
  });
});

describe("prepared outreach drafts", () => {
  it("every research draft normalizes, with unique references and an opt-out line", () => {
    const sets = { distribution, foundational, provider: providers, referral: referrals };
    const counts: Record<string, number> = {};
    for (const [set, raw] of Object.entries(sets)) {
      const drafts = normalizeDrafts(set, raw);
      counts[set] = drafts.length;
      expect(new Set(drafts.map((d) => d.key)).size).toBe(drafts.length);
      for (const d of drafts) expect(OPT_OUT_PATTERN.test(d.body), d.key).toBe(true);
    }
    expect(counts).toEqual({ distribution: 5, foundational: 5, provider: 25, referral: 30 });
  });
});

describe("activation sequence", () => {
  it("orders every item after its dependencies, with no cycle", () => {
    const seq = founderSequence();
    expect(seq).toHaveLength(ACTIVATION_ITEMS.length);
    const at = new Map(seq.map((i, n) => [i.id, n]));
    for (const item of seq)
      for (const dep of item.dependsOn) {
        expect(at.has(dep), `${item.id} depends on unknown ${dep}`).toBe(true);
        expect(at.get(dep)!).toBeLessThan(at.get(item.id)!);
      }
  });

  it("detects a cycle", () => {
    const a = { ...ACTIVATION_ITEMS[0]!, id: "a", dependsOn: ["b"] };
    const b = { ...ACTIVATION_ITEMS[0]!, id: "b", dependsOn: ["a"] };
    expect(() => founderSequence([a, b])).toThrow(/cycle/);
  });

  it("anything that spends money, signs or sends says it needs authorization", () => {
    for (const id of [
      "payments-live",
      "batch-providers",
      "batch-referrals",
      "batch-distribution",
    ]) {
      const item = ACTIVATION_ITEMS.find((i) => i.id === id);
      expect(item?.needsAuthorization, id).toBeTruthy();
    }
  });
});

describe("stripe boundary", () => {
  const secret = "whsec_test_secret";
  const payload = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });

  it("accepts a correctly signed, recent payload and nothing else", () => {
    const t = 1_800_000_000;
    const now = t * 1000;
    const header = signStripePayload(payload, secret, t);
    expect(verifyStripeSignature(payload, header, secret, { now })).toBe(true);
    expect(verifyStripeSignature(`${payload} `, header, secret, { now })).toBe(false);
    expect(verifyStripeSignature(payload, header, "whsec_other", { now })).toBe(false);
    expect(verifyStripeSignature(payload, header, secret, { now: now + 301_000 })).toBe(false);
    expect(verifyStripeSignature(payload, null, secret, { now })).toBe(false);
  });

  it("live keys are refused unless production and authorized", () => {
    expect(stripeModeOf("sk_test_abc")).toBe("test");
    expect(stripeModeOf("sk_live_abc")).toBe("live");
    expect(stripeModeOf("pk_live_abc")).toBeNull();
    expect(() => assertModeAllowed(null, { production: false, liveAuthorized: false })).toThrow();
    expect(() => assertModeAllowed("live", { production: true, liveAuthorized: false })).toThrow(
      /not authorized/,
    );
    expect(() => assertModeAllowed("live", { production: false, liveAuthorized: true })).toThrow();
    expect(assertModeAllowed("live", { production: true, liveAuthorized: true })).toBe("live");
    expect(assertModeAllowed("test", { production: true, liveAuthorized: false })).toBe("test");
  });

  it("hosted checkout carries the invoice id and no card data", () => {
    const id = "6f1c1f9e-9a0b-4f53-8c1e-1b2a3c4d5e6f";
    const p = checkoutParams(
      { id, description: "Founding Membership", amountMinor: 1_500_000, currency: "USD" },
      { success: "https://x/s", cancel: "https://x/c" },
    );
    expect(p.get("metadata[invoice_id]")).toBe(id);
    expect(p.get("line_items[0][price_data][currency]")).toBe("usd");
    expect([...p.keys()].some((k) => /card|number|cvc/.test(k))).toBe(false);
    const event = readEvent({
      id: "evt_9",
      type: "checkout.session.completed",
      livemode: false,
      data: {
        object: {
          metadata: { invoice_id: id },
          amount_total: 1_500_000,
          currency: "usd",
          payment_intent: "pi_9",
        },
      },
    });
    expect(event).toMatchObject({
      mode: "test",
      invoiceId: id,
      amountMinor: 1_500_000,
      reference: "pi_9",
    });
    expect(
      readEvent({ id: "evt", type: "x", data: { object: { metadata: { invoice_id: "nope" } } } })
        ?.invoiceId,
    ).toBeNull();
  });
});

describe("AI pricing", () => {
  it("charges per token at list price and unknown models at the ceiling", () => {
    expect(costMicros("claude-opus-5-5", { input: 1_000, output: 500 })).toBe(14_000);
    expect(costMicros("claude-haiku-5-5", { input: 1_000_000, output: 0 })).toBe(100_000);
    expect(priceFor("some-future-model").output).toBeGreaterThanOrEqual(
      priceFor("claude-fable-5-2").output,
    );
    expect(worstCaseMicros("claude-opus-5-5", 3_000, 8_000)).toBeGreaterThan(160_000);
  });
});

describe("launch economics", () => {
  it("each budget totals its sourced lines and lists what it could not price", () => {
    for (const s of BUDGET_SCENARIOS) {
      const t = budgetTotal(s);
      expect(t.known).toBeGreaterThan(0);
      for (const l of s.lines) expect(l.sources.length, l.label).toBeGreaterThan(0);
    }
    expect(budgetTotal(BUDGET_SCENARIOS[0]!).unpriced.join(" ")).toMatch(/City of Miami/);
    const [lean, moderate, accelerated] = BUDGET_SCENARIOS.map((s) => budgetTotal(s).known);
    expect(lean!).toBeLessThan(moderate!);
    expect(moderate!).toBeLessThan(accelerated!);
  });

  it("break-even rises as the fee falls and with the larger budgets", () => {
    const members = BUDGET_SCENARIOS.map((s) => breakEven(s).members!);
    expect(members[0]!).toBeLessThanOrEqual(members[1]!);
    expect(members[1]!).toBeLessThanOrEqual(members[2]!);
    const sens = feeSensitivity(BUDGET_SCENARIOS[2]!);
    expect(sens[0]!.members!).toBeGreaterThanOrEqual(sens.at(-1)!.members!);
    expect(FOUNDING_OFFERS.every((o) => o.limits.length > 0)).toBe(true);
  });

  it("ACH is capped and cards are not; cash, recognized revenue and run rate differ", () => {
    expect(paymentFee(15_000, "ach")).toBe(5);
    expect(paymentFee(15_000, "card")).toBeCloseTo(435.3, 1);
    const t = firstYearTiming(25, 15_000, 14);
    expect(t.cash).toBe(25 * 15_000);
    expect(t.recognized).toBeLessThan(t.cash);
    expect(t.runRate).toBe(25 * 15_000);
  });
});

describe("external brand candidates", () => {
  it("is empty without a manifest, and reports problems instead of showing bad files", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "cand-"));
    expect(loadCandidates(dir)).toEqual({ candidates: [], problems: [] });
    writeFileSync(
      path.join(dir, "good.svg"),
      '<svg viewBox="0 0 48 48"><path d="M0 0h1v1z"/></svg>',
    );
    writeFileSync(path.join(dir, "bad.svg"), "<html><script>alert(1)</script></html>");
    const entry = (file: string) => ({
      file,
      name: file,
      source: "Claude Fable session",
      submittedBy: "Founder",
      submittedOn: "2026-12-10",
    });
    writeFileSync(
      path.join(dir, "manifest.json"),
      JSON.stringify({ candidates: [entry("good.svg"), entry("bad.svg"), entry("missing.svg")] }),
    );
    const { candidates, problems } = loadCandidates(dir);
    expect(candidates.map((c) => c.file)).toEqual(["good.svg"]);
    expect(candidates[0]!.dataUrl).toMatch(/^data:image\/svg\+xml;base64,/);
    expect(problems.map((p) => p.file).sort()).toEqual(["bad.svg", "missing.svg"]);
  });
});
