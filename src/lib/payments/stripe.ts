/**
 * Stripe, through its REST API and hosted Checkout only. Biluxr never sees or
 * stores card data: the member pays on Stripe's page, and Stripe tells us the
 * outcome in a signed webhook.
 *
 * Mode follows the secret key: `sk_test_…` is test mode. A live key is refused
 * unless the deployment is production AND the founder has authorized live
 * payments (the database refuses live invoices independently).
 *
 * Pure apart from `createCheckoutSession`, which takes its fetch and key as
 * arguments so it can be tested without the network.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type StripeMode = "test" | "live";

export function stripeModeOf(secretKey: string | undefined): StripeMode | null {
  if (!secretKey) return null;
  if (/^(sk|rk)_test_/.test(secretKey)) return "test";
  if (/^(sk|rk)_live_/.test(secretKey)) return "live";
  return null;
}

export class PaymentsRefused extends Error {}

export function assertModeAllowed(
  mode: StripeMode | null,
  opts: { production: boolean; liveAuthorized: boolean },
): StripeMode {
  if (!mode)
    throw new PaymentsRefused(
      "Payments are not configured. Set a Stripe test key to try checkout.",
    );
  if (mode === "live" && !(opts.production && opts.liveAuthorized))
    throw new PaymentsRefused(
      "Live payments are not authorized. Use a test key until the founder authorizes them.",
    );
  return mode;
}

export interface CheckoutInvoice {
  id: string;
  description: string;
  amountMinor: number;
  currency: string;
}

/** Form-encodes the Checkout Session request: one line item, the invoice id on every object. */
export function checkoutParams(
  invoice: CheckoutInvoice,
  urls: { success: string; cancel: string },
  customerEmail?: string | null,
): URLSearchParams {
  const p = new URLSearchParams();
  p.set("mode", "payment");
  p.set("success_url", urls.success);
  p.set("cancel_url", urls.cancel);
  p.set("client_reference_id", invoice.id);
  p.set("metadata[invoice_id]", invoice.id);
  p.set("payment_intent_data[metadata][invoice_id]", invoice.id);
  p.set("line_items[0][quantity]", "1");
  p.set("line_items[0][price_data][currency]", invoice.currency.toLowerCase());
  p.set("line_items[0][price_data][unit_amount]", String(invoice.amountMinor));
  p.set("line_items[0][price_data][product_data][name]", invoice.description.slice(0, 250));
  if (customerEmail) p.set("customer_email", customerEmail);
  return p;
}

export async function createCheckoutSession(
  invoice: CheckoutInvoice,
  urls: { success: string; cancel: string },
  opts: { secretKey: string; customerEmail?: string | null; fetch?: typeof fetch },
): Promise<{ id: string; url: string }> {
  const res = await (opts.fetch ?? fetch)("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${opts.secretKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": `checkout-${invoice.id}`,
    },
    body: checkoutParams(invoice, urls, opts.customerEmail),
  });
  const body = (await res.json().catch(() => ({}))) as {
    id?: string;
    url?: string;
    error?: { message?: string };
  };
  if (!res.ok || !body.id || !body.url)
    throw new Error(`Stripe refused the checkout: ${body.error?.message ?? res.status}`);
  return { id: body.id, url: body.url };
}

/**
 * Verifies a `Stripe-Signature` header: HMAC-SHA256 of `${t}.${payload}` with
 * the endpoint secret, compared in constant time, within `toleranceSec`.
 */
export function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
  opts: { toleranceSec?: number; now?: number } = {},
): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((kv) => kv.split("=", 2) as [string, string]);
  const t = Number(parts.find(([k]) => k === "t")?.[1]);
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!Number.isFinite(t) || signatures.length === 0) return false;
  const now = Math.floor((opts.now ?? Date.now()) / 1000);
  if (Math.abs(now - t) > (opts.toleranceSec ?? 300)) return false;
  const expected = Buffer.from(
    createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex"),
  );
  return signatures.some((s) => {
    const got = Buffer.from(s);
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

/** Builds a header the way Stripe does; used by tests and the rehearsal. */
export function signStripePayload(
  payload: string,
  secret: string,
  t = Math.floor(Date.now() / 1000),
) {
  return `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex")}`;
}

export interface CompletedCheckout {
  eventId: string;
  type: string;
  mode: StripeMode;
  invoiceId: string | null;
  amountMinor: number | null;
  currency: string | null;
  reference: string | null;
}

/** Extracts what we apply from an event; anything else is recorded as ignored. */
export function readEvent(raw: unknown): CompletedCheckout | null {
  const e = raw as {
    id?: string;
    type?: string;
    livemode?: boolean;
    data?: { object?: Record<string, unknown> };
  };
  if (!e?.id || !e.type) return null;
  const o = e.data?.object ?? {};
  const metadata = (o.metadata ?? {}) as Record<string, string>;
  const invoiceId =
    metadata.invoice_id ??
    (typeof o.client_reference_id === "string" ? o.client_reference_id : null);
  return {
    eventId: e.id,
    type: e.type,
    mode: e.livemode ? "live" : "test",
    invoiceId: invoiceId && /^[0-9a-f-]{36}$/i.test(invoiceId) ? invoiceId : null,
    amountMinor: typeof o.amount_total === "number" ? o.amount_total : null,
    currency: typeof o.currency === "string" ? o.currency : null,
    reference:
      typeof o.payment_intent === "string"
        ? o.payment_intent
        : typeof o.id === "string"
          ? o.id
          : null,
  };
}
