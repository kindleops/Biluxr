import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  APPLICATION_TRANSITIONS,
  CARD_TRANSITIONS,
  MEMBERSHIP_TRANSITIONS,
  effectiveAnnualFee,
  foundingDesignation,
  normalizeSerial,
  CARD_SERIAL,
} from "@/lib/domain/membership";
import {
  APPLICATION_STATUSES,
  CARD_STATUSES,
  MEMBERSHIP_STATUSES,
  type Membership,
  type MembershipTier,
} from "@/lib/domain/types";

const MIGRATION = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261208000100_phase2_membership.sql"),
  "utf8",
);

function sqlGraph(fn: string): Record<string, string[]> {
  const start = MIGRATION.indexOf(`function public.${fn}(`);
  const body = MIGRATION.slice(start, MIGRATION.indexOf("else false", start));
  const graph: Record<string, string[]> = {};
  for (const m of body.matchAll(/when '([a-z_]+)' then to_status in \(([^)]*)\)/g)) {
    graph[m[1]!] = [...m[2]!.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!).sort();
  }
  return graph;
}

function expectParity(
  ts: Record<string, readonly string[]>,
  statuses: readonly string[],
  fn: string,
) {
  const sql = sqlGraph(fn);
  for (const s of statuses) {
    expect([...(ts[s] ?? [])].sort(), `${fn}: transitions from ${s}`).toEqual(sql[s] ?? []);
  }
}

describe("lifecycles match the database", () => {
  it("membership", () =>
    expectParity(MEMBERSHIP_TRANSITIONS, MEMBERSHIP_STATUSES, "membership_transition_allowed"));
  it("application", () =>
    expectParity(APPLICATION_TRANSITIONS, APPLICATION_STATUSES, "application_transition_allowed"));
  it("card", () => expectParity(CARD_TRANSITIONS, CARD_STATUSES, "card_transition_allowed"));
});

describe("membership helpers", () => {
  const tier = { annualFee: { amountMinor: 2500000, currency: "USD" } } as MembershipTier;
  it("prefers a negotiated fee over the tier's", () => {
    const m = { annualFee: { amountMinor: 2000000, currency: "USD" } } as Membership;
    expect(effectiveAnnualFee(m, tier)?.amountMinor).toBe(2000000);
    expect(effectiveAnnualFee({ annualFee: null } as Membership, tier)?.amountMinor).toBe(2500000);
  });
  it("names founding members by their founding number", () => {
    expect(foundingDesignation({ foundingNumber: 7 })).toBe("Founding member № 0007");
    expect(foundingDesignation({ foundingNumber: null })).toBeNull();
  });
  it("normalizes card serials as printed", () => {
    expect(CARD_SERIAL.test(normalizeSerial(" bx-0007-a1b2 "))).toBe(true);
  });
});
