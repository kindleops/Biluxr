/**
 * The one way to call a supplier adapter. It enforces, for every adapter:
 * declared capabilities, test-only isolation from production, per-adapter
 * rate limits, timeouts, retries (reads only), read caching bounded by the
 * fact's own expiry, idempotency for state-changing calls, currency
 * validation, and an audit record that carries no guest details.
 */
import {
  READ_CAPABILITIES,
  type Capability,
  type CallContext,
  type SupplierAdapter,
  type SupplierError,
  type SupplierResult,
} from "./types";

export interface AuditRecord {
  at: string;
  adapterId: string;
  capability: Capability;
  actorId: string | null;
  outcome: "ok" | SupplierError["code"];
  durationMs: number;
  cached: boolean;
  attempts: number;
  test: boolean;
}

export type AuditSink = (r: AuditRecord) => void;

export interface Clock {
  now(): number;
  sleep(ms: number): Promise<void>;
}

const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

const fail = (code: SupplierError["code"], message: string, retryable = false): SupplierError => ({
  code,
  message,
  retryable,
});

const CURRENCY = /^[A-Z]{3}$/;

/** Rejects results whose money is malformed: a bad currency is never shown. */
function moneyProblem(value: unknown, depth = 0): string | null {
  if (!value || typeof value !== "object" || depth > 6) return null;
  const v = value as Record<string, unknown>;
  if ("amountMinor" in v && "currency" in v) {
    if (!Number.isInteger(v.amountMinor)) return "a non-integer amount";
    if (typeof v.currency !== "string" || !CURRENCY.test(v.currency))
      return `currency "${String(v.currency)}"`;
    return null;
  }
  for (const child of Array.isArray(value) ? value : Object.values(v)) {
    const p = moneyProblem(child, depth + 1);
    if (p) return p;
  }
  return null;
}

export class SupplierGateway {
  private buckets = new Map<string, { tokens: number; refilledAt: number }>();
  private cache = new Map<string, { at: number; until: number; value: SupplierResult<unknown> }>();
  private idempotent = new Map<string, { at: number; value: Promise<SupplierResult<unknown>> }>();
  readonly audit: AuditRecord[] = [];

  constructor(
    private opts: {
      clock?: Clock;
      sink?: AuditSink;
      maxRetries?: number;
      idempotencyTtlMs?: number;
      auditLimit?: number;
    } = {},
  ) {}

  private get clock() {
    return this.opts.clock ?? realClock;
  }

  private take(adapter: SupplierAdapter): boolean {
    const { id, rateLimitPerMinute } = adapter.descriptor;
    const now = this.clock.now();
    const b = this.buckets.get(id) ?? { tokens: rateLimitPerMinute, refilledAt: now };
    const refill = ((now - b.refilledAt) / 60_000) * rateLimitPerMinute;
    b.tokens = Math.min(rateLimitPerMinute, b.tokens + refill);
    b.refilledAt = now;
    if (b.tokens < 1) {
      this.buckets.set(id, b);
      return false;
    }
    b.tokens -= 1;
    this.buckets.set(id, b);
    return true;
  }

  private record(r: AuditRecord) {
    this.audit.push(r);
    const limit = this.opts.auditLimit ?? 500;
    if (this.audit.length > limit) this.audit.splice(0, this.audit.length - limit);
    this.opts.sink?.(r);
  }

  private async withTimeout<T>(ms: number, work: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new TimeoutError());
      }, ms);
    });
    try {
      return await Promise.race([work(controller.signal), timeout]);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Calls `capability` on `adapter`. `key` identifies the request: the
   * idempotency key for state changes, a stable cache key for reads.
   */
  async call<T>(
    adapter: SupplierAdapter,
    capability: Capability,
    key: string,
    ctx: CallContext,
    invoke: (ctx: CallContext) => Promise<SupplierResult<T>> | undefined,
  ): Promise<SupplierResult<T>> {
    const d = adapter.descriptor;
    const started = this.clock.now();
    const isRead = READ_CAPABILITIES.includes(capability);
    let attempts = 0;
    let cached = false;

    const finish = (result: SupplierResult<T>): SupplierResult<T> => {
      this.record({
        at: new Date(started).toISOString(),
        adapterId: d.id,
        capability,
        actorId: ctx.actorId,
        outcome: result.ok ? "ok" : result.error.code,
        durationMs: this.clock.now() - started,
        cached,
        attempts,
        test: d.test,
      });
      return result;
    };

    if (d.test && ctx.env === "production") {
      return finish({
        ok: false,
        error: fail(
          "not_authorized",
          `${d.name} is a test implementation and never runs in production.`,
        ),
      });
    }
    if (!d.capabilities.includes(capability)) {
      return finish({
        ok: false,
        error: fail("not_supported", `${d.name} does not offer ${capability}.`),
      });
    }

    const cacheKey = `${d.id}:${capability}:${key}`;
    if (isRead && d.cacheTtlSeconds > 0) {
      const hit = this.cache.get(cacheKey);
      if (hit && hit.until > this.clock.now()) {
        cached = true;
        const v = hit.value as SupplierResult<T>;
        return finish(v.ok ? { ...v, provenance: { ...v.provenance, cached: true } } : v);
      }
    }
    if (!isRead) {
      if (!key) {
        return finish({
          ok: false,
          error: fail("invalid_request", "State-changing calls need an idempotency key."),
        });
      }
      const prior = this.idempotent.get(cacheKey);
      const ttl = this.opts.idempotencyTtlMs ?? 24 * 3_600_000;
      if (prior && this.clock.now() - prior.at < ttl) {
        cached = true;
        return finish((await prior.value) as SupplierResult<T>);
      }
    }

    const run = async (): Promise<SupplierResult<T>> => {
      const maxRetries = isRead ? (this.opts.maxRetries ?? 2) : 0;
      let last: SupplierResult<T> = {
        ok: false,
        error: fail("upstream_error", "No attempt was made."),
      };
      for (let i = 0; i <= maxRetries; i++) {
        if (!this.take(adapter)) {
          return { ok: false, error: fail("rate_limited", `${d.name} rate limit reached.`, true) };
        }
        attempts++;
        try {
          const pending = this.withTimeout(d.timeoutMs, (signal) => {
            const p = invoke({ ...ctx, signal });
            return p ?? Promise.resolve(last);
          });
          last = await pending;
        } catch (e) {
          last = {
            ok: false,
            error:
              e instanceof TimeoutError
                ? fail("timeout", `${d.name} did not answer within ${d.timeoutMs} ms.`, true)
                : fail("upstream_error", `${d.name} failed unexpectedly.`, true),
          };
        }
        if (last.ok) {
          const problem = moneyProblem(last.data);
          if (problem) {
            return {
              ok: false,
              error: fail(
                "upstream_error",
                `${d.name} returned ${problem}; the result was discarded.`,
              ),
            };
          }
          return last;
        }
        if (!last.error.retryable || i === maxRetries) return last;
        await this.clock.sleep(200 * 2 ** i);
      }
      return last;
    };

    const promise = run();
    if (!isRead) this.idempotent.set(cacheKey, { at: this.clock.now(), value: promise });
    const result = await promise;
    if (!isRead && !result.ok && result.error.retryable) this.idempotent.delete(cacheKey);
    if (isRead && result.ok && d.cacheTtlSeconds > 0) {
      const ttlUntil = this.clock.now() + d.cacheTtlSeconds * 1000;
      const expires = result.provenance.expiresAt
        ? Date.parse(result.provenance.expiresAt)
        : ttlUntil;
      this.cache.set(cacheKey, {
        at: this.clock.now(),
        until: Math.min(ttlUntil, expires),
        value: result,
      });
    }
    return finish(result);
  }
}

class TimeoutError extends Error {
  constructor() {
    super("timeout");
    this.name = "TimeoutError";
  }
}
