import type {
  AdapterDescriptor,
  Offering,
  Provenance,
  Quote,
  Reservation,
  SupplierAdapter,
  SupplierCategory,
} from "../types";

/**
 * A labelled test implementation of the full supplier contract, over
 * fictional inventory. It exists to exercise the gateway, the orchestration
 * and the screens end to end. Every result is marked `test: true`; the
 * gateway refuses it in production. Nothing here describes a real supplier.
 */
export const TEST_ADAPTER_ID = "test-fixture";

const FIXTURES: Offering[] = [
  {
    id: "tf-hotel-1",
    supplierRef: "TEST-H1",
    title: "Test Hotel One — sea-view suite",
    category: "hotel",
    location: "Test City",
    availabilityClass: "bookable",
    price: { money: { amountMinor: 185_000, currency: "USD" }, basis: "quoted" },
    benefits: ["Test benefit: breakfast for two"],
  },
  {
    id: "tf-car-1",
    supplierRef: "TEST-M1",
    title: "Test Chauffeur — airport transfer",
    category: "mobility",
    location: "Test City",
    availabilityClass: "bookable",
    price: { money: { amountMinor: 32_000, currency: "USD" }, basis: "quoted" },
  },
  {
    id: "tf-dine-1",
    supplierRef: "TEST-D1",
    title: "Test Restaurant — chef's counter",
    category: "dining",
    location: "Test City",
    availabilityClass: "request",
  },
];

export function testFixtureAdapter(
  overrides: Partial<AdapterDescriptor> = {},
  opts: { failTimes?: number; delayMs?: number } = {},
): SupplierAdapter {
  const d: AdapterDescriptor = {
    id: TEST_ADAPTER_ID,
    name: "Test fixture supplier",
    categories: ["hotel", "mobility", "dining"],
    method: "api",
    capabilities: [
      "search",
      "availability",
      "quote",
      "rates",
      "benefits",
      "reservation",
      "confirmation",
      "cancellation",
      "refund",
      "change",
      "messaging",
      "documents",
    ],
    status: "test_only",
    requirements: ["Never connected to a real supplier."],
    credentialKeys: [],
    test: true,
    timeoutMs: 2_000,
    rateLimitPerMinute: 600,
    cacheTtlSeconds: 60,
    ...overrides,
  };
  let failures = opts.failTimes ?? 0;
  const reservations = new Map<string, Reservation>();
  const quotes = new Map<string, Quote>();
  const prov = (cls: Provenance["availabilityClass"]): Provenance => ({
    adapterId: d.id,
    method: d.method,
    source: "Test fixture (fictional)",
    retrievedAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    availabilityClass: cls,
    test: true,
  });
  const maybeFail = async () => {
    if (opts.delayMs) await new Promise((r) => setTimeout(r, opts.delayMs));
    if (failures > 0) {
      failures--;
      return {
        ok: false as const,
        error: { code: "upstream_error" as const, message: "Test failure", retryable: true },
      };
    }
    return null;
  };
  const find = (id: string) => FIXTURES.find((o) => o.id === id);

  return {
    descriptor: d,
    async search(q) {
      const f = await maybeFail();
      if (f) return f;
      return {
        ok: true,
        data: FIXTURES.filter((o) => o.category === (q.category as SupplierCategory)),
        provenance: prov("indicative"),
      };
    },
    async availability(q) {
      const f = await maybeFail();
      if (f) return f;
      const o = find(q.offeringId);
      return {
        ok: true,
        data: {
          offeringId: q.offeringId,
          status: !o ? "unknown" : o.availabilityClass === "request" ? "on_request" : "available",
          checkedAt: new Date().toISOString(),
        },
        provenance: prov(o?.availabilityClass === "bookable" ? "verified" : "request"),
      };
    },
    async quote(q) {
      const o = find(q.offeringId);
      if (!o?.price) {
        return {
          ok: false,
          error: { code: "requires_human", message: "Priced on request.", retryable: false },
        };
      }
      const quote: Quote = {
        id: `tq-${q.idempotencyKey}`,
        offeringId: o.id,
        total: o.price.money,
        cancellationPolicy: "Test policy: free cancellation until 48 hours before.",
        validUntil: new Date(Date.now() + 3_600_000).toISOString(),
        terms: null,
      };
      quotes.set(quote.id, quote);
      return { ok: true, data: quote, provenance: prov("verified") };
    },
    async rates(offeringId) {
      const o = find(offeringId);
      return {
        ok: true,
        data: o?.price
          ? [
              {
                id: `tr-${o.id}`,
                offeringId: o.id,
                total: o.price.money,
                cancellationPolicy: null,
                validUntil: null,
                terms: null,
              },
            ]
          : [],
        provenance: prov("indicative"),
      };
    },
    async benefits(offeringId) {
      return {
        ok: true,
        data: find(offeringId)?.benefits ?? [],
        provenance: prov("member_benefit"),
      };
    },
    async reserve(r) {
      const q = quotes.get(r.quoteId);
      if (!q) {
        return {
          ok: false,
          error: {
            code: "invalid_request",
            message: "Unknown or expired quote.",
            retryable: false,
          },
        };
      }
      const res: Reservation = {
        id: `tres-${r.idempotencyKey}`,
        supplierRef: "TEST",
        status: "confirmed",
        confirmationNumber: `TEST-${reservations.size + 1}`,
        total: q.total,
        cancellationPolicy: q.cancellationPolicy,
      };
      reservations.set(res.id, res);
      return { ok: true, data: res, provenance: prov("bookable") };
    },
    async confirmation(id) {
      const r = reservations.get(id);
      return r
        ? { ok: true, data: r, provenance: prov("verified") }
        : {
            ok: false,
            error: { code: "invalid_request", message: "Unknown reservation.", retryable: false },
          };
    },
    async cancel(c) {
      const r = reservations.get(c.reservationId);
      if (r) reservations.set(r.id, { ...r, status: "cancelled" });
      return {
        ok: true,
        data: { reservationId: c.reservationId, status: r ? "cancelled" : "refused", fee: null },
        provenance: prov("verified"),
      };
    },
    async refund(rf) {
      return {
        ok: true,
        data: { reservationId: rf.reservationId, status: "requested", amount: rf.amount },
        provenance: prov("verified"),
      };
    },
    async change(ch) {
      const r = reservations.get(ch.reservationId);
      return r
        ? { ok: true, data: r, provenance: prov("verified") }
        : {
            ok: false,
            error: { code: "invalid_request", message: "Unknown reservation.", retryable: false },
          };
    },
    async message(m) {
      return { ok: true, data: { id: `tm-${m.idempotencyKey}` }, provenance: prov("request") };
    },
    async documents() {
      return { ok: true, data: [], provenance: prov("request") };
    },
  };
}
