import { env } from "@/lib/env";
import { readEvent, verifyStripeSignature } from "@/lib/payments/stripe";
import { localRateLimit } from "@/lib/rate-limit";

/**
 * Stripe webhook. Verifies the signature against STRIPE_WEBHOOK_SECRET, then
 * hands the event to public.apply_payment_event with the service role, which
 * marks an invoice paid only if the amount, currency and mode match, and
 * records every event once (idempotent on the event id).
 *
 * The signature is checked before any rate limit, so a genuine Stripe event
 * is never refused for volume and never depends on the shared limiter being
 * available. Only failed signatures are counted, per address, in-process: a
 * probe gets 429 sooner, while a forged event is rejected either way. Errors
 * recording an event return 500, so Stripe retries it; the database records
 * each event id once, so a retry cannot apply a payment twice.
 */

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const secret = env.stripeWebhookSecret();
  if (!secret) return json({ error: "Payments are not configured." }, 503);
  const payload = await request.text();
  if (!verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret)) {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!localRateLimit(`stripe-bad-signature:${ip}`, 30, 60_000))
      return json({ error: "Slow down." }, 429);
    return json({ error: "Invalid signature." }, 400);
  }

  let event;
  try {
    event = readEvent(JSON.parse(payload));
  } catch {
    return json({ error: "Malformed event." }, 400);
  }
  if (!event) return json({ error: "Malformed event." }, 400);

  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const admin = supabaseAdmin();
  if (!admin) return json({ error: "Payments are not configured." }, 503);
  // Executable by the service role only, so it is absent from the generated client types.
  const rpc = admin.rpc.bind(admin) as unknown as (
    fn: string,
    args: Record<string, unknown>,
  ) => Promise<{ data: string | null; error: { message: string } | null }>;
  const { data, error } = await rpc("apply_payment_event", {
    p_processor: "stripe",
    p_event_id: event.eventId,
    p_type: event.type,
    p_mode: event.mode,
    p_invoice: event.invoiceId ?? "00000000-0000-0000-0000-000000000000",
    p_amount_minor: event.amountMinor ?? 0,
    p_currency: event.currency ?? "usd",
    p_reference: event.reference ?? event.eventId,
  });
  if (error) {
    console.error("payment event failed", error.message);
    return json({ error: "Could not record the event." }, 500);
  }
  return json({ received: true, outcome: data });
}
