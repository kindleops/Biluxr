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
 * If the shared store cannot be reached, the per-instance limiter below still
 * applies (a speed bump, not a wall), and the database's own limits on
 * credential redemption and agent calls hold regardless.
 */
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
  const [scope] = key.split(":", 1);
  return `${scope}:${createHash("sha256").update(key).digest("hex").slice(0, 40)}`;
}

export async function rateLimit(key: string, limit = 5, windowMs = 10 * 60_000): Promise<boolean> {
  const local = localRateLimit(key, limit, windowMs);
  if (!local) return false;
  if (dataMode() !== "supabase") return local;
  const admin = supabaseAdmin();
  if (!admin) return local;
  try {
    const { data, error } = await admin.rpc("rate_limit_take", {
      p_key: rateLimitKey(key),
      p_limit: limit,
      p_window_seconds: Math.max(1, Math.round(windowMs / 1000)),
    });
    if (error) throw error;
    return data !== false;
  } catch {
    return local;
  }
}
