import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { env } from "@/lib/env";
import { aiLedger } from "@/lib/data";
import type { AiLedgerRepository } from "@/lib/data/ops/launch";
import { costMicros, worstCaseMicros } from "./pricing";

/**
 * Thin, typed boundary around the Claude API. Every call:
 *  - uses structured outputs validated by zod,
 *  - opts into server-side refusal fallbacks,
 *  - reports latency and token usage for the AI event log,
 *  - reserves its worst-case cost against the monthly cap first (atomically,
 *    in the database) and settles to the real cost afterwards, so a call that
 *    could overshoot the cap is refused before it is made, even under load,
 *  - never throws: failures come back as { ok: false } so the product degrades
 *    to "no suggestion" (the manual path) rather than an error page.
 *
 * One reservation covers exactly one request: the SDK does not retry, because
 * a retried call could be billed twice against a single reservation. A failure
 * the provider may still have billed (timeout, dropped connection, server
 * error) settles at the reserved worst case; only a request the provider
 * rejected before doing any work (bad request, authentication, rate limit)
 * settles at zero.
 */

const MAX_TOKENS = 8000;

export const BUDGET_REFUSAL =
  "This month's AI budget is spent. Continue by hand; nothing was sent to the model.";

export type AiRun<T> =
  | {
      ok: true;
      output: T;
      model: string;
      latencyMs: number;
      inputTokens: number | null;
      outputTokens: number | null;
    }
  | { ok: false; error: string; model: string; latencyMs: number };

let cached: Anthropic | null = null;

function client(): Anthropic | null {
  const apiKey = env.anthropicApiKey();
  if (!apiKey) return null;
  if (!cached) cached = new Anthropic({ apiKey, maxRetries: 0, timeout: 90_000 });
  return cached;
}

export function aiAvailable(): boolean {
  return Boolean(env.anthropicApiKey());
}

type Usage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

/**
 * Settle a reservation. With usage, at the real cost; without it, at
 * `unknownCost` (the worst case when the provider may have billed, zero when
 * it rejected the request outright). Never throws.
 */
async function settle(
  ledger: AiLedgerRepository,
  reservation: number,
  model: string,
  outcome: "ok" | "error",
  usage?: Usage,
  unknownCost = 0,
) {
  const input = usage?.input_tokens ?? 0;
  const output = usage?.output_tokens ?? 0;
  try {
    await ledger.settle(reservation, {
      model,
      inputTokens: input,
      outputTokens: output,
      costMicros: usage
        ? costMicros(model, {
            input,
            output,
            cacheWrite: usage.cache_creation_input_tokens ?? 0,
            cacheRead: usage.cache_read_input_tokens ?? 0,
          })
        : unknownCost,
      outcome,
    });
  } catch {
    // An unsettled reservation keeps counting at its worst case: safe.
  }
}

/**
 * Reserve a call's worst-case cost against the month's budget. The database
 * serialises reservations, so simultaneous calls cannot all pass a check
 * that only one of them fits. Null means do not call: refused (and recorded),
 * or the ledger is unreachable, in which case the cap fails closed.
 */
/** The amount reserved for one call: its worst case at the model's (or the ceiling) price. */
export function reservationMicros(model: string, inputChars: number): number {
  return worstCaseMicros(model, inputChars, MAX_TOKENS);
}

/**
 * Whether the provider may have billed a failed call. Only rejections that
 * happen before any generation are known to cost nothing.
 */
export function mayHaveBilled(error: unknown): boolean {
  return !(
    error instanceof Anthropic.BadRequestError ||
    error instanceof Anthropic.AuthenticationError ||
    error instanceof Anthropic.PermissionDeniedError ||
    error instanceof Anthropic.NotFoundError ||
    error instanceof Anthropic.RateLimitError
  );
}

export async function reserveBudget(
  ledger: AiLedgerRepository | null,
  feature: string,
  model: string,
  inputChars: number,
): Promise<number | null> {
  if (!ledger) return null;
  try {
    return await ledger.reserve(feature, model, reservationMicros(model, inputChars));
  } catch {
    return null;
  }
}

export async function runStructured<S extends z.ZodType>(opts: {
  /** Ledger label, e.g. "intake.intent". */
  feature: string;
  schema: S;
  system: string;
  user: string;
  effort?: "low" | "medium" | "high";
}): Promise<AiRun<z.infer<S>>> {
  const model = env.aiModel();
  const started = Date.now();
  const anthropic = client();
  if (!anthropic)
    return { ok: false, error: "ANTHROPIC_API_KEY is not configured", model, latencyMs: 0 };

  const ledger = await aiLedger().catch(() => null);
  const reservation = await reserveBudget(
    ledger,
    opts.feature,
    model,
    opts.system.length + opts.user.length,
  );
  if (reservation == null || !ledger) {
    return { ok: false, error: BUDGET_REFUSAL, model, latencyMs: 0 };
  }

  try {
    const response = await anthropic.beta.messages.parse({
      model,
      max_tokens: MAX_TOKENS,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      thinking: { type: "adaptive" },
      output_config: { effort: opts.effort ?? "low", format: betaZodOutputFormat(opts.schema) },
      system: opts.system,
      messages: [{ role: "user", content: opts.user }],
    });
    const latencyMs = Date.now() - started;
    // Billed whatever the outcome, at the rate of the model that answered.
    const usable =
      response.stop_reason !== "refusal" &&
      response.stop_reason !== "max_tokens" &&
      response.parsed_output != null;
    await settle(ledger, reservation, response.model, usable ? "ok" : "error", response.usage);
    if (response.stop_reason === "refusal") {
      return {
        ok: false,
        error: "The model declined this request.",
        model: response.model,
        latencyMs,
      };
    }
    if (response.stop_reason === "max_tokens" || response.parsed_output == null) {
      return {
        ok: false,
        error: `No structured output (stop reason: ${response.stop_reason})`,
        model: response.model,
        latencyMs,
      };
    }
    return {
      ok: true,
      output: response.parsed_output as z.infer<S>,
      model: response.model,
      latencyMs,
      inputTokens: response.usage.input_tokens ?? null,
      outputTokens: response.usage.output_tokens ?? null,
    };
  } catch (error) {
    const latencyMs = Date.now() - started;
    let message = "Unexpected error";
    if (error instanceof Anthropic.RateLimitError) message = "Rate limited by the model provider";
    else if (error instanceof Anthropic.AuthenticationError)
      message = "Model provider rejected the API key";
    else if (error instanceof Anthropic.BadRequestError) message = `Bad request: ${error.message}`;
    else if (error instanceof Anthropic.APIConnectionError)
      message = "Could not reach the model provider";
    else if (error instanceof Anthropic.APIError)
      message = `Model provider error (${error.status ?? "unknown"})`;
    else if (error instanceof Error) message = error.message;
    const worst = reservationMicros(model, opts.system.length + opts.user.length);
    await settle(ledger, reservation, model, "error", undefined, mayHaveBilled(error) ? worst : 0);
    return { ok: false, error: message, model, latencyMs };
  }
}
