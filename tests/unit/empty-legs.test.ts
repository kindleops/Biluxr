import { describe, expect, it } from "vitest";
import {
  matchEmptyLegs,
  testEmptyLegs,
  type EmptyLeg,
  type FlightPreferences,
} from "@/lib/aviation/empty-legs";

const now = new Date("2026-12-10T12:00:00Z");
const legs = testEmptyLegs(now);
const member = (over: Partial<FlightPreferences> = {}): FlightPreferences => ({
  memberId: "m1",
  consent: true,
  homeAirports: ["MIA"],
  routes: [{ from: "JFK", to: "MIA" }],
  flexibilityDays: 1,
  minSeats: 2,
  ...over,
});

describe("empty-leg matching", () => {
  it("matches across nearby airports and explains why", () => {
    const m = matchEmptyLegs(legs, [member()], now);
    const ny = m.find((x) => x.legId === "test-leg-1");
    expect(ny).toBeDefined();
    expect(ny!.reasons.join(" ")).toMatch(/near JFK \(TEB\)/);
    expect(ny!.next).toBe("staff_review");
  });

  it("never matches a member who has not opted in", () => {
    expect(matchEmptyLegs(legs, [member({ consent: false })], now)).toHaveLength(0);
  });

  it("respects seats and expiry", () => {
    expect(matchEmptyLegs(legs, [member({ minSeats: 9 })], now)).toHaveLength(0);
    const later = new Date(now.getTime() + 10 * 86_400_000);
    expect(matchEmptyLegs(legs, [member()], later)).toHaveLength(0);
  });

  it("keeps test and unconfirmed legs away from members", () => {
    for (const m of matchEmptyLegs(legs, [member()], now)) expect(m.memberVisible).toBe(false);
    const confirmed: EmptyLeg = {
      ...legs[0]!,
      id: "real",
      source: { kind: "operator_email", name: "Operator", receivedAt: now.toISOString() },
      operatorConfirmedAt: now.toISOString(),
    };
    const m = matchEmptyLegs([confirmed], [member()], now);
    expect(m[0]?.memberVisible).toBe(true);
  });
});
