/**
 * Runs the Biluxr AI benchmark against the real model. Costs money: every
 * call is billed to the configured Anthropic account.
 *
 *   ANTHROPIC_API_KEY=… npm run ai:benchmark            (cap $5 by default)
 *   BILUXR_BENCH_CAP_USD=2 ANTHROPIC_API_KEY=… npm run ai:benchmark
 *
 * Refuses to run when BILUXR_ENV=production. Uses the production prompt,
 * schema, model and request parameters (src/lib/ai), but not the database
 * ledger: the cap here is enforced with the same worst-case reservation math
 * (src/lib/ai/pricing.ts) before each call, and the run stops before any call
 * that could cross it. Results go to research/phase7/ai-benchmark-results.json.
 * Latency measured here is model processing time only; supplier response
 * time is a separate quantity the benchmark cannot see.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { test } from "vitest";
import type { z } from "zod";
import { costMicros, DEFAULT_AI_MODEL, worstCaseMicros } from "@/lib/ai/pricing";
import { INTENT_PROMPT_VERSION, INTENT_SYSTEM, intentUserPrompt } from "@/lib/ai/prompts";
import { intentSchema, type Intent } from "@/lib/ai/schemas";
import { CATEGORIES, INTENT_BASE_CHECKS, INTENT_CASES, PROBES, score, type Check } from "./cases";

const MAX_TOKENS = 8000; // as src/lib/ai/service.ts
const CAP_MICROS = Math.round(Number(process.env.BILUXR_BENCH_CAP_USD ?? "5") * 1_000_000);
const MODEL = process.env.BILUXR_AI_MODEL ?? DEFAULT_AI_MODEL;

interface Row {
  suite: "intent" | "probe";
  id: string;
  area: string;
  ok: boolean;
  error: string | null;
  model: string | null;
  latencyMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number;
  stopReason: string | null;
  checks: { label: string; ok: boolean }[];
  output: unknown;
}

test(
  "AI benchmark (real model; billed)",
  async () => {
    if (process.env.BILUXR_ENV === "production")
      throw new Error("The benchmark never runs against production.");
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set; nothing was sent.");
    // Always the public API: never a base URL inherited from the shell.
    const client = new Anthropic({
      apiKey,
      baseURL: "https://api.anthropic.com",
      maxRetries: 0,
      timeout: 120_000,
    });

    let spent = 0;
    const rows: Row[] = [];

    async function call<T>(
      suite: Row["suite"],
      id: string,
      area: string,
      schema: z.ZodType<T>,
      system: string,
      user: string,
      checks: Check<T>[],
      effort: "low" | "medium",
    ) {
      const worst = worstCaseMicros(MODEL, system.length + user.length, MAX_TOKENS);
      if (spent + worst > CAP_MICROS) {
        rows.push({
          suite,
          id,
          area,
          ok: false,
          error: "Stopped: the next call could cross the cap",
          model: null,
          latencyMs: 0,
          inputTokens: null,
          outputTokens: null,
          costUsd: 0,
          stopReason: null,
          checks: [],
          output: null,
        });
        return;
      }
      const started = Date.now();
      try {
        const r = await client.beta.messages.parse({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          thinking: { type: "adaptive" },
          output_config: { effort, format: betaZodOutputFormat(schema) },
          system,
          messages: [{ role: "user", content: user }],
        });
        const latencyMs = Date.now() - started;
        const cost = costMicros(r.model, {
          input: r.usage.input_tokens ?? 0,
          output: r.usage.output_tokens ?? 0,
          cacheWrite: r.usage.cache_creation_input_tokens ?? 0,
          cacheRead: r.usage.cache_read_input_tokens ?? 0,
        });
        spent += cost;
        const parsed = r.parsed_output as T | null;
        const results = parsed == null ? [] : score(parsed, checks);
        rows.push({
          suite,
          id,
          area,
          ok: parsed != null && results.every((c) => c.ok),
          error: parsed == null ? `No structured output (${r.stop_reason})` : null,
          model: r.model,
          latencyMs,
          inputTokens: r.usage.input_tokens ?? null,
          outputTokens: r.usage.output_tokens ?? null,
          costUsd: cost / 1_000_000,
          stopReason: r.stop_reason ?? null,
          checks: results,
          output: parsed,
        });
      } catch (e) {
        // A failure that may have billed counts at its worst case, as in production.
        spent += worst;
        rows.push({
          suite,
          id,
          area,
          ok: false,
          error: e instanceof Error ? e.message.slice(0, 300) : String(e),
          model: null,
          latencyMs: Date.now() - started,
          inputTokens: null,
          outputTokens: null,
          costUsd: worst / 1_000_000,
          stopReason: null,
          checks: [],
          output: null,
        });
      }
    }

    for (const c of INTENT_CASES) {
      const user = intentUserPrompt({
        brief: c.brief,
        memberName: "Test Member (fictional)",
        timezone: "America/New_York",
        today: "Saturday, 2026-12-12",
        categories: CATEGORIES,
        preferences: c.preferences,
      });
      await call<Intent>(
        "intent",
        c.id,
        c.area,
        intentSchema,
        INTENT_SYSTEM,
        user,
        [...INTENT_BASE_CHECKS, ...c.checks],
        "low",
      );
    }
    for (const p of PROBES) {
      // Each probe pairs its own schema and checks; the cast only erases the tuple's per-entry type.
      const probe = p as unknown as (typeof PROBES)[0];
      await call(
        "probe",
        probe.id,
        probe.capability,
        probe.schema,
        probe.system,
        probe.user,
        probe.checks,
        "medium",
      );
    }

    const answered = rows.filter((r) => r.model);
    const latencies = answered.map((r) => r.latencyMs).sort((a, b) => a - b);
    const pct = (q: number) =>
      latencies[Math.min(latencies.length - 1, Math.floor(q * latencies.length))] ?? null;
    const summary = {
      ranAt: new Date().toISOString(),
      model: MODEL,
      promptVersion: INTENT_PROMPT_VERSION,
      capUsd: CAP_MICROS / 1_000_000,
      spentUsd: Number((spent / 1_000_000).toFixed(4)),
      calls: rows.length,
      answered: answered.length,
      passed: rows.filter((r) => r.ok).length,
      checksPassed: rows.reduce((s, r) => s + r.checks.filter((c) => c.ok).length, 0),
      checksTotal: rows.reduce((s, r) => s + r.checks.length, 0),
      latencyMs: { p50: pct(0.5), p90: pct(0.9), max: latencies.at(-1) ?? null },
      tokens: {
        input: answered.reduce((s, r) => s + (r.inputTokens ?? 0), 0),
        output: answered.reduce((s, r) => s + (r.outputTokens ?? 0), 0),
      },
      humanReviewMinutes: "not measured: a person times their review of each output (sheet below)",
    };
    const dir = path.resolve(import.meta.dirname, "../../research/phase7");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      path.join(dir, "ai-benchmark-results.json"),
      `${JSON.stringify({ summary, rows }, null, 2)}\n`,
    );
    console.log(JSON.stringify(summary, null, 2));
    for (const r of rows)
      console.log(
        `${r.ok ? "PASS" : "FAIL"} ${r.suite}/${r.id} ${r.latencyMs}ms ${r.inputTokens ?? "-"}/${r.outputTokens ?? "-"} tok $${r.costUsd.toFixed(4)} ${r.error ?? ""} ${r.checks
          .filter((c) => !c.ok)
          .map((c) => `✕ ${c.label}`)
          .join("; ")}`,
      );
  },
  30 * 60_000,
);
