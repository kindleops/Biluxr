import { describe, expect, it } from "vitest";
import { manualAdapter } from "@/lib/suppliers/adapters/manual";
import { programAdapter } from "@/lib/suppliers/adapters/program";
import { testFixtureAdapter } from "@/lib/suppliers/adapters/test-fixture";
import { descriptors, effectiveStatus, hasCredentials } from "@/lib/suppliers/registry";
import { SupplierGateway, type Clock } from "@/lib/suppliers/resilience";
import type { CallContext, SupplierAdapter } from "@/lib/suppliers/types";

const ctx: CallContext = { actorId: "staff-1", env: "test" };

function fakeClock(): Clock & { t: number } {
  const c = {
    t: 1_000_000,
    now: () => c.t,
    sleep: async (ms: number) => {
      c.t += ms;
    },
  };
  return c;
}

const search = (g: SupplierGateway, a: SupplierAdapter, c = ctx) =>
  g.call(a, "search", "hotel", c, (cx) => a.search?.({ category: "hotel" }, cx));

describe("supplier gateway", () => {
  it("refuses a test implementation in production", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const r = await search(g, testFixtureAdapter(), { ...ctx, env: "production" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.code).toBe("not_authorized");
    expect(g.audit[0]?.outcome).toBe("not_authorized");
  });

  it("marks every test result as test, with provenance", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const r = await search(g, testFixtureAdapter());
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.provenance.test).toBe(true);
      expect(r.provenance.availabilityClass).toBe("indicative");
    }
  });

  it("refuses an undeclared capability", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const a = testFixtureAdapter({ capabilities: ["search"] });
    const r = await g.call(a, "refund", "k1", ctx, (cx) =>
      a.refund?.(
        {
          reservationId: "x",
          idempotencyKey: "k1",
          amount: { amountMinor: 1, currency: "USD" },
          authorizedBy: "s",
        },
        cx,
      ),
    );
    expect(!r.ok && r.error.code).toBe("not_supported");
  });

  it("retries reads on retryable failures, then succeeds", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const r = await search(g, testFixtureAdapter({}, { failTimes: 2 }));
    expect(r.ok).toBe(true);
    expect(g.audit.at(-1)?.attempts).toBe(3);
  });

  it("never retries a state change", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    let calls = 0;
    const a = testFixtureAdapter();
    const r = await g.call(a, "reservation", "idem-1", ctx, async () => {
      calls++;
      return {
        ok: false,
        error: { code: "upstream_error", message: "boom", retryable: true },
      };
    });
    expect(r.ok).toBe(false);
    expect(calls).toBe(1);
  });

  it("requires and honours idempotency keys for state changes", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const a = testFixtureAdapter();
    const q = await g.call(a, "quote", "q1", ctx, (cx) =>
      a.quote?.({ offeringId: "tf-hotel-1", startDate: "2027-01-10", idempotencyKey: "q1" }, cx),
    );
    expect(q.ok).toBe(true);
    const quoteId = q.ok ? q.data.id : "";
    const reserve = () =>
      g.call(a, "reservation", "r1", ctx, (cx) =>
        a.reserve?.(
          {
            quoteId,
            idempotencyKey: "r1",
            guest: { name: "Test Guest", partySize: 2 },
            authorizedBy: "staff-1",
            memberApprovalRef: "approval-1",
          },
          cx,
        ),
      );
    const first = await reserve();
    const second = await reserve();
    expect(first.ok && second.ok && first.data.id === second.data.id).toBe(true);
    expect(g.audit.at(-1)?.cached).toBe(true);
    const missing = await g.call(a, "reservation", "", ctx, () => undefined);
    expect(!missing.ok && missing.error.code).toBe("invalid_request");
  });

  it("caches reads, never beyond the fact's expiry", async () => {
    const clock = fakeClock();
    const g = new SupplierGateway({ clock });
    const a = testFixtureAdapter({ cacheTtlSeconds: 60 });
    await search(g, a);
    const hit = await search(g, a);
    expect(hit.ok && hit.provenance.cached).toBe(true);
    clock.t += 61_000;
    const miss = await search(g, a);
    expect(miss.ok && miss.provenance.cached).toBeFalsy();
  });

  it("times out a slow supplier", async () => {
    const g = new SupplierGateway({ maxRetries: 0 });
    const r = await search(g, testFixtureAdapter({ timeoutMs: 20 }, { delayMs: 200 }));
    expect(!r.ok && r.error.code).toBe("timeout");
  });

  it("rate-limits per adapter", async () => {
    const g = new SupplierGateway({ clock: fakeClock(), maxRetries: 0 });
    const a = testFixtureAdapter({ rateLimitPerMinute: 2, cacheTtlSeconds: 0 });
    await search(g, a);
    await search(g, a);
    const third = await search(g, a);
    expect(!third.ok && third.error.code).toBe("rate_limited");
  });

  it("discards results with malformed money", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    const a = testFixtureAdapter();
    const r = await g.call(a, "rates", "x", ctx, async () => ({
      ok: true,
      data: [{ total: { amountMinor: 100, currency: "usd" } }],
      provenance: {
        adapterId: "test-fixture",
        method: "api",
        source: "t",
        retrievedAt: new Date().toISOString(),
        expiresAt: null,
        availabilityClass: "indicative",
        test: true,
      },
    }));
    expect(!r.ok && r.error.code).toBe("upstream_error");
  });

  it("keeps guest details out of the audit trail", async () => {
    const g = new SupplierGateway({ clock: fakeClock() });
    await search(g, testFixtureAdapter());
    expect(Object.keys(g.audit[0]!).sort()).toEqual(
      [
        "actorId",
        "adapterId",
        "at",
        "attempts",
        "cached",
        "capability",
        "durationMs",
        "outcome",
        "test",
      ].sort(),
    );
  });
});

describe("adapters that are not connected", () => {
  it("answer with what is missing, never with data", async () => {
    const d = descriptors().find((x) => x.id === "expedia-rapid")!;
    const a = programAdapter({ ...d, hasCredentials: false });
    const r = await a.search!({ category: "hotel" }, ctx);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.code).toBe("credentials_required");
      expect(r.error.requirements?.length).toBeGreaterThan(0);
    }
    const withKeys = programAdapter({ ...d, hasCredentials: true });
    const r2 = await withKeys.search!({ category: "hotel" }, ctx);
    expect(!r2.ok && r2.error.code).toBe("agreement_required");
  });

  it("report a status no stronger than the code supports", () => {
    const d = descriptors().find((x) => x.id === "hotelbeds")!;
    expect(effectiveStatus(d, {})).toBe("credentials_required");
    const env = Object.fromEntries(d.credentialKeys.map((k) => [k, "x"]));
    expect(hasCredentials(d, env)).toBe(true);
    expect(effectiveStatus(d, env)).toBe("agreement_required");
    expect(descriptors().some((x) => effectiveStatus(x, {}) === "operational")).toBe(false);
  });
});

describe("manual fulfilment", () => {
  const desk = {
    offerings: async () => [
      {
        id: "p1",
        supplierRef: "prov-1",
        title: "A provider",
        category: "hotel" as const,
        availabilityClass: "bookable" as const,
        price: { money: { amountMinor: 1, currency: "USD" }, basis: "quoted" as const },
      },
    ],
    recordedConfirmation: async (id: string) =>
      id === "known"
        ? {
            id,
            supplierRef: "prov-1",
            status: "confirmed" as const,
            confirmationNumber: "ABC",
            total: null,
            cancellationPolicy: null,
          }
        : null,
  };
  const d = descriptors().find((x) => x.id === "desk-hotel")!;
  const a = manualAdapter(d, desk);

  it("never presents staff records as stronger than on-request, or priced", async () => {
    const r = await a.search!({ category: "hotel" }, ctx);
    expect(r.ok && r.data[0]?.availabilityClass).toBe("request");
    expect(r.ok && r.data[0]?.price).toBeUndefined();
  });

  it("hands state changes to a person", async () => {
    const r = await a.quote!(
      { offeringId: "p1", startDate: "2027-01-01", idempotencyKey: "k" },
      ctx,
    );
    expect(!r.ok && r.error.code).toBe("requires_human");
  });

  it("verifies only what staff recorded from the supplier", async () => {
    const known = await a.confirmation!("known", ctx);
    expect(known.ok && known.provenance.availabilityClass).toBe("verified");
    const unknown = await a.confirmation!("other", ctx);
    expect(!unknown.ok && unknown.error.code).toBe("requires_human");
  });
});
