import { describe, expect, it } from "vitest";
import providers from "../../research/phase5/batch-one-providers.json";
import referrals from "../../research/phase5/batch-one-referrals.json";
import suppliers from "../../research/phase5/batch-one-suppliers.json";
import { BANNED_WORDS } from "@/lib/brand/banned-words";
import { DemoAiLedger } from "@/lib/demo/ops/launch";
import {
  CONCIERGE_HOURLY,
  MINIMUM_BUDGET,
  SERVICE_COMMITMENTS,
  budgetByCategory,
  cashFlow,
  correctedBreakEven,
  memberEconomics,
} from "@/lib/economics/corrected";
import { FOUNDING_OFFERS } from "@/lib/economics/launch";
import { ACTIVATION_ITEMS, activationView } from "@/lib/launch/activation";
import { DECISION_QUESTIONS, decisionAnswers, missingFacts } from "@/lib/launch/decisions";
import { normalizeDrafts } from "@/lib/outreach/prepared";
import { rateLimitKey } from "@/lib/rate-limit";

const OPT_OUT = "If you would rather not hear from us, reply and we will not write again.";

describe("corrected launch economics", () => {
  it("costs the founder's time and every service hour, and keeps them apart from cash", () => {
    const { cash, imputed, totals } = budgetByCategory();
    expect(cash).toBeGreaterThan(5_000);
    expect(imputed).toBeGreaterThan(cash);
    expect(totals.get("founder")?.cash).toBe(0);
    expect(MINIMUM_BUDGET.every((l) => l.amount > 0)).toBe(true);
    expect(CONCIERGE_HOURLY).toBeGreaterThan(30);
  });

  it("no longer reports a one-member break-even as the business break-even", () => {
    const plan = correctedBreakEven("plan");
    expect(plan.cash).toBe(1);
    expect(plan.economic).toBeGreaterThan(5);
    expect(correctedBreakEven("high").economicWithinFounder).toBe(false);
    expect(plan.economicWithConcierge).toBeGreaterThan(plan.economic);
  });

  it("defines every service commitment an offer implies", () => {
    for (const offer of FOUNDING_OFFERS) {
      const c = SERVICE_COMMITMENTS.find((s) => s.slug === offer.slug)!;
      expect(c, offer.slug).toBeTruthy();
      for (const field of [
        c.availability,
        c.acknowledgement,
        c.owner,
        c.household,
        c.afterHours,
        c.emergency,
        c.coverage,
        c.exposure,
        c.prerequisite,
      ])
        expect(field.length).toBeGreaterThan(3);
      expect(c.charged.length).toBeGreaterThan(0);
      expect(c.hours.low).toBeLessThan(c.hours.plan);
      expect(c.hours.plan).toBeLessThan(c.hours.high);
      expect(offer.serviceHours).toBe(c.hours.plan);
      const m = memberEconomics(offer);
      expect(m.economicContribution).toBeLessThan(m.cashContribution);
    }
  });

  it("keeps cash collected, revenue recognized and service still owed separate", () => {
    const rows = cashFlow();
    const collected = rows.reduce((s, r) => s + r.cashIn, 0);
    const recognized = rows.reduce((s, r) => s + r.recognized, 0);
    const last = rows.at(-1)!;
    expect(recognized).toBeLessThan(collected);
    expect(Math.abs(collected - recognized - last.deferred)).toBeLessThanOrEqual(12);
    expect(rows[0]!.cashIn).toBe(0);
    expect(rows[0]!.cumulativeCash).toBeLessThan(0);
  });
});

describe("activation desk as ten questions", () => {
  it("every item carries the facts the questions need", () => {
    expect(missingFacts()).toEqual([]);
    expect(DECISION_QUESTIONS).toHaveLength(10);
  });

  it("answers from recorded status, and names one next action", () => {
    const view = activationView([]);
    const a = decisionAnswers(view);
    expect(a.next).not.toBeNull();
    expect(a.next!.waitingOn).toEqual([]);
    expect(a.deployment.map((i) => i.id)).toContain("production-database");
    expect(a.counsel.map((i) => i.id)).toContain("seller-of-travel");
    expect(a.free.every((i) => i.waitingOn.length === 0)).toBe(true);
    const done = activationView(
      ACTIVATION_ITEMS.map((i) => ({
        itemId: i.id,
        status: "done" as const,
        note: null,
        evidence: "x",
        updatedAt: null,
        updatedBy: null,
      })),
    );
    expect(decisionAnswers(done).next).toBeNull();
  });

  it("the logo no longer blocks commercial work or launch", () => {
    const brand = ACTIVATION_ITEMS.find((i) => i.id === "brand-mark")!;
    expect(brand.blocksLaunch).toBe(false);
    expect(ACTIVATION_ITEMS.filter((i) => i.dependsOn.includes("brand-mark"))).toEqual([]);
  });
});

describe("commercial authorization batch one", () => {
  const sets = { suppliers, providers, referrals } as Record<string, Record<string, unknown>[]>;

  it("has the composition the brief asked for", () => {
    expect(suppliers).toHaveLength(11);
    expect(providers).toHaveLength(10);
    expect(referrals).toHaveLength(10);
    const cats = suppliers.map((s) => String(s.category).toLowerCase());
    expect(cats.filter((c) => /host agency|hotel/.test(c)).length).toBeGreaterThanOrEqual(3);
    expect(suppliers.some((s) => /blacklane/i.test(String(s.organization)))).toBe(true);
  });

  it("is informational only, honest, personalized and compliant", () => {
    const bodies = new Set<string>();
    for (const [name, records] of Object.entries(sets)) {
      for (const r of records) {
        const label = `${name}: ${r.organization}`;
        expect(r.track, label).toBe("informational");
        expect(String(r.financial_commitment), label).toMatch(/^None/);
        const body = String(r.body);
        expect(body, label).toContain(OPT_OUT);
        expect(body, label).toContain("{{sender_name}}");
        for (const w of BANNED_WORDS)
          expect(`${r.subject} ${body}`.toLowerCase(), `${label}: ${w}`).not.toMatch(
            new RegExp(`\\b${w}\\b`),
          );
        expect(body, label).not.toMatch(
          /our members (are|include)|\d+ members|(?<!no )signed partner/i,
        );
        const contact = r.contact as Record<string, unknown>;
        expect(contact.email || contact.channel, label).toBeTruthy();
        expect(String(contact.source_url), label).toMatch(/^https:\/\//);
        expect(bodies.has(body), `${label} duplicates another message`).toBe(false);
        bodies.add(body);
      }
    }
  });

  it("imports with its track and commitment, and no commitment rides on a message", () => {
    for (const records of Object.values(sets)) {
      const drafts = normalizeDrafts("batch1", records);
      expect(drafts).toHaveLength(records.length);
      expect(drafts.every((d) => d.track === "informational")).toBe(true);
      expect(drafts.every((d) => d.financialCommitment.startsWith("None"))).toBe(true);
    }
  });
});

describe("security hardening", () => {
  it("hashes rate-limit keys so no email or address is stored", () => {
    const k = rateLimitKey("signin:someone@example.com");
    expect(k.startsWith("signin:")).toBe(true);
    expect(k).not.toContain("example.com");
    expect(rateLimitKey("signin:someone@example.com")).toBe(k);
    expect(rateLimitKey("signin:other@example.com")).not.toBe(k);
  });

  it("the demo ledger reserves before a call and refuses what does not fit", async () => {
    (globalThis as { __biluxrDemoAi?: unknown }).__biluxrDemoAi = undefined;
    const ledger = new DemoAiLedger();
    const results = await Promise.all(
      Array.from({ length: 30 }, () => ledger.reserve("race", "claude-opus-5-5", 1_900_000)),
    );
    const granted = results.filter((r) => r !== null);
    expect(granted.length).toBe(26); // 26 × $1.90 ≤ $50 < 27 × $1.90
    expect(await ledger.reserve("big", "claude-opus-5-5", 2_000_001)).toBeNull();
    await ledger.settle(granted[0]!, {
      model: "claude-opus-5-5",
      inputTokens: 10,
      outputTokens: 10,
      costMicros: 240,
      outcome: "ok",
    });
    await expect(
      ledger.settle(granted[0]!, {
        model: "x",
        inputTokens: 0,
        outputTokens: 0,
        costMicros: 0,
        outcome: "ok",
      }),
    ).rejects.toThrow(/no open reservation/);
    (globalThis as { __biluxrDemoAi?: unknown }).__biluxrDemoAi = undefined;
  });
});
