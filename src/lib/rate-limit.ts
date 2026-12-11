import "server-only";
import { createHash } from "node:crypto";
import { dataMode } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/server";

/**
 * Rate limiting shared by every server instance.
 *
 * With Supabase configured, counters live in the database
 * (`rate_limit_take`, service role only), so the limit holds across
 * serverless instances. Keys are hashed before they leave the process: no
 * email or address is stored. A fixed window allows at most twice the limit
 * across a window boundary, which is acceptable for these speed limits.
 *
 * What happens when the shared store cannot be reached depends on the scope
 * (the part of the key before the first colon):
 *
 * - Sensitive scopes (sign-in, credentials, invitations, verification, agent
 *   access, checkout, applications) fail closed: the request is refused as
 *   `unavailable`, and the caller tells the person to try again shortly. A
 *   per-instance counter would let a distributed attacker multiply the limit
 *   by the number of instances, so it is not accepted as a substitute.
 * - Other scopes fall back to the per-instance limiter (a speed bump).
 *
 * The shared store is the same database the request needs anyway, so failing
 * closed costs little availability: when the store is down, the action that
 * follows would fail too. The Stripe webhook is deliberately not limited by
 * this module before its signature is checked (see its route).
 */

export type RateLimitResult = { ok: true } | { ok: false; reason: "limited" | "unavailable" };

/** Scopes whose limit must hold across instances, or the request is refused. */
export const FAIL_CLOSED_SCOPES: ReadonlySet<string> = new Set([
  "signin",
  "credential-issue",
  "credential-redeem",
  "invitation",
  "verify",
  "agent",
  "checkout",
  "apply",
  "partner",
]);

export function rateLimitScope(key: string): string {
  return key.split(":", 1)[0] ?? key;
}

export function failsClosed(key: string): boolean {
  return FAIL_CLOSED_SCOPES.has(rateLimitScope(key));
}

const buckets = new Map<string, { count: number; resetAt: number }>();

export function localRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

export function rateLimitKey(key: string): string {
  return `${rateLimitScope(key)}:${createHash("sha256").update(key).digest("hex").slice(0, 40)}`;
}

type SharedTake = (key: string, limit: number, windowSeconds: number) => Promise<boolean>;

/** The shared store, or null when it is not configured. Replaceable in tests. */
let sharedStore: () => SharedTake | null = () => {
  const admin = supabaseAdmin();
  if (!admin) return null;
  return async (key, limit, windowSeconds) => {
    const { data, error } = await admin.rpc("rate_limit_take", {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data !== false;
  };
};

/** Whether the shared store applies: only with real (Supabase) data. Replaceable in tests. */
let sharedApplies = () => dataMode() === "supabase";

/** Test seam: force the shared store (null = not configured). Returns a restore function. */
export function setSharedRateLimitStoreForTests(store: SharedTake | null): () => void {
  const [previousStore, previousApplies] = [sharedStore, sharedApplies];
  sharedStore = () => store;
  sharedApplies = () => true;
  return () => {
    sharedStore = previousStore;
    sharedApplies = previousApplies;
  };
}

export async function takeRateLimit(
  key: string,
  limit = 5,
  windowMs = 10 * 60_000,
): Promise<RateLimitResult> {
  if (!localRateLimit(key, limit, windowMs)) return { ok: false, reason: "limited" };
  // Demo and test data never leave the process.
  if (!sharedApplies()) return { ok: true };
  const unavailable: RateLimitResult = failsClosed(key)
    ? { ok: false, reason: "unavailable" }
    : { ok: true };
  const take = sharedStore();
  if (!take) {
    console.error("rate limit store not configured", rateLimitScope(key));
    return unavailable;
  }
  try {
    const allowed = await take(rateLimitKey(key), limit, Math.max(1, Math.round(windowMs / 1000)));
    return allowed ? { ok: true } : { ok: false, reason: "limited" };
  } catch {
    console.error("rate limit store unavailable", rateLimitScope(key));
    return unavailable;
  }
}

/** Boolean form for callers that treat both refusals alike. */
export async function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000): Promise<boolean> {
  return (await takeRateLimit(key, limit, windowMs)).ok;
}

export const UNAVAILABLE_MESSAGE = "This is briefly unavailable. Please try again in a minute.";

/** The message a person sees when a request is refused. */
export function rateLimitMessage(
  result: RateLimitResult,
  limited = "Too many attempts. Please wait a few minutes and try again.",
): string {
  return !result.ok && result.reason === "unavailable" ? UNAVAILABLE_MESSAGE : limited;
}
