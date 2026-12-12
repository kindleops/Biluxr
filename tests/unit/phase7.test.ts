import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { deliveryComparison, DELIVERY, LAYERS } from "@/lib/economics/delivery";
import { capitalSummary, gatedBudget, totalsByGate } from "@/lib/economics/gates";
import { activationView } from "@/lib/launch/activation";
import { categoryOf, founderSheet, SHEET_CATEGORIES } from "@/lib/launch/decisions";
import { operatingScorecard, type ScorecardInputs } from "@/lib/launch/scorecard";
import { firstWave, RESPONSE_PLAYBOOK } from "@/lib/outreach/first-wave";
import { founderLedEligible, FOUNDER_LED_POLICY, messageVersion } from "@/lib/outreach/founder-led";
import { reviewChecks } from "@/lib/outreach/review";
import { complianceStatus } from "@/lib/outreach/compliance";
import { BANNED_WORDS } from "@/lib/brand/banned-words";

describe("founder-led route", () => {
  it("fingerprints the exact subject and body the database recomputes", () => {
    const v = messageVersion("Subject", "Body");
    expect(v).toBe(createHash("sha256").update("Subject\n\nBody").digest("hex"));
    expect(messageVersion("Subject", "Body ")).not.toBe(v);
  });

  it("offers the route only to the founder, for their own draft introductions, once adopted", () => {
    const founder = { id: "f", isAdmin: true };
    const m = { status: "draft" as const, purpose: "introduction" as const, createdBy: "f" };
    expect(founderLedEligible(m, founder, true)).toBe(true);
    expect(founderLedEligible(m, founder, false)).toBe(false);
    expect(founderLedEligible(m, { id: "f", isAdmin: false }, true)).toBe(false);
    expect(founderLedEligible({ ...m, createdBy: "s" }, founder, true)).toBe(false);
    expect(founderLedEligible({ ...m, purpose: "follow_up" }, founder, true)).toBe(false);
    expect(founderLedEligible({ ...m, purpose: "proposal" }, founder, true)).toBe(false);
    expect(founderLedEligible({ ...m, status: "approved" }, founder, true)).toBe(false);
  });

  it("keeps agent-driven outreach under independent review in its own text", () => {
    expect(FOUNDER_LED_POLICY.excludes.join(" ")).toMatch(/agent/i);
    expect(FOUNDER_LED_POLICY.requires.join(" ")).toMatch(/15 minutes/);
  });
});

describe("decision sheet in six categories", () => {
  const view = activationView([]);
  const sheet = founderSheet(view);

  it("places every open item exactly once", () => {
    const ids = sheet.sections.flatMap((s) => s.rows.map((r) => r.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(sheet.total);
    expect(sheet.sections.map((s) => s.id)).toEqual(SHEET_CATEGORIES.map((c) => c.id));
  });

  it("lists only free, ready items to do today, and every launch blocker before a member", () => {
    for (const r of sheet.doNow) {
      expect(r.needs).toEqual([]);
      expect(categoryOf(r)).toBe("free");
    }
    expect(sheet.doNow.some((r) => r.id === "approval-route")).toBe(true);
    expect(sheet.doNow.some((r) => r.id === "sender-identity")).toBe(true);
    expect(sheet.beforeFirstMember.every((r) => r.blocksLaunch)).toBe(true);
    // Heaviest need wins: counsel before spending before commitments.
    const legal = sheet.sections.find((s) => s.id === "legal")!.rows.map((r) => r.id);
    expect(legal).toContain("seller-of-travel");
    const spending = sheet.sections.find((s) => s.id === "spending")!.rows.map((r) => r.id);
    expect(spending).toContain("insurance");
  });
});

describe("capital sequence", () => {
  it("costs $113 before the first conversation and keeps dinners discretionary", () => {
    const c = capitalSummary();
    expect(c.beforeDiscussions).toBe(113);
    const dinners = gatedBudget().find((l) => l.label.includes("founding dinners"))!;
    expect(dinners.gate).toBe("discretionary");
    // Counsel, registration and insurance are never deferred past fees.
    const fees = totalsByGate().find((t) => t.id === "before-fees")!;
    for (const k of ["Counsel", "Seller of Travel", "insurance"])
      expect(fees.lines.some((l) => l.label.includes(k))).toBe(true);
    expect(c.beforeFirstMember).toBe(8708);
    expect(c.unpricedBeforeFirstMember).toBe(1); // the independent security review
  });
});

describe("first wave", () => {
  const wave = firstWave();
  const today = "2026-12-12";

  it("is the five Phase VI supplier plays, informational, with nothing to pay or sign", () => {
    expect(wave.map((w) => w.organization)).toEqual([
      "Blacklane",
      "Fora",
      "Context Travel",
      "Villazzo",
      "Linear Air",
    ]);
    for (const w of wave) {
      expect(w.draft.track).toBe("informational");
      expect(w.commitmentNow).toMatch(/no payment, no terms/);
      expect(w.method.length).toBeGreaterThan(20);
      expect(w.draft.recipientEmail).toMatch(/@/);
      expect(complianceStatus(reviewChecks(w.draft, today))).not.toBe("blocked");
      for (const word of BANNED_WORDS)
        expect(w.draft.body.toLowerCase()).not.toMatch(new RegExp(`\\b${word}\\b`));
    }
  });

  it("does not presume the legal form of the entity in the Fora questions", () => {
    const fora = wave.find((w) => w.organization === "Fora")!;
    expect(fora.draft.body).not.toMatch(/\bLLC\b/);
  });

  it("never treats a reply as acceptance", () => {
    const text = RESPONSE_PLAYBOOK.map((r) => r.action).join(" ");
    expect(text).toMatch(/never accepted/);
    expect(text).toMatch(/Do not apply from the reply/);
  });
});

describe("operating scorecard", () => {
  const base: ScorecardInputs = {
    outreach: [],
    prospects: [],
    agreements: [],
    benefits: [],
    introductions: [],
    applications: [],
    inquiries: [],
    invoices: [],
    requests: [],
    activation: activationView([]),
    aiSpentMicros: 0,
    aiModelCalls: 0,
    agentsEnabled: false,
    integrations: [],
    founderCapacity: 11,
    now: new Date("2026-12-12T00:00:00Z"),
  };

  it("shows 'no record' rather than zero where nothing records the measure", () => {
    const card = operatingScorecard(base);
    const responses = card.supply.find((r) => r.label === "Actual responses")!;
    expect(responses.value).toBeNull();
    const cash = card.economics.find((r) => r.label === "Actual cash spent")!;
    expect(cash.value).toBeNull();
  });

  it("counts only live, paid invoices and keeps collected apart from recognized", () => {
    const card = operatingScorecard({
      ...base,
      invoices: [
        {
          kind: "annual",
          status: "paid",
          mode: "test",
          amountMinor: 1_500_000,
          refundedMinor: 0,
          paidAt: "2026-06-12T00:00:00Z",
        },
        {
          kind: "annual",
          status: "paid",
          mode: "live",
          amountMinor: 1_460_000,
          refundedMinor: 0,
          paidAt: "2026-06-14T00:00:00Z",
        },
        {
          kind: "annual",
          status: "open",
          mode: "live",
          amountMinor: 1_500_000,
          refundedMinor: 0,
          paidAt: null,
        },
      ],
    });
    const v = (label: string) => card.economics.find((r) => r.label === label)!.value;
    expect(v("Revenue collected")).toBe("$14,600");
    expect(v("Recognized revenue")).toBe("$7,240"); // 181 of 365 days earned
    expect(card.demand.find((r) => r.label === "Paying members")!.value).toBe(1);
  });
});

describe("membership delivery structures", () => {
  const rows = deliveryComparison();
  const row = (slug: string) => rows.find((r) => r.slug === slug)!;

  it("keeps the three fees as hypotheses and the founder as the only Founding delivery at launch", () => {
    expect(rows.map((r) => r.hypothesisFee)).toEqual([15_000, 60_000, 180_000]);
    expect(row("founding").founder?.capacity).toBe(11);
    expect(row("black").founder).toBeNull();
    expect(row("private").founder).toBeNull();
  });

  it("shows Black and Private lose money if a full rota is hired for the founding seats", () => {
    expect(row("black").rota.atSeats).toBeLessThan(0);
    expect(row("private").rota.atSeats).toBeLessThan(0);
    expect(row("black").rota.membersToCover).toBeGreaterThan(row("black").rota.seats);
  });

  it("separates access, service depth and contracted services, and never restricts ordinary requests", () => {
    expect(LAYERS.map((l) => l.id)).toEqual(["access", "service", "contracted"]);
    expect(LAYERS[1]!.rule).toMatch(/never held back/);
    expect(DELIVERY.find((d) => d.id === "contractor")!.basis).toMatch(
      /No sourced contractor rate/,
    );
  });
});
