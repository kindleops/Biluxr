/**
 * Claude API list prices in US dollars per million tokens (first-party API,
 * standard speed, no batch discount). A price of $N per million tokens is N
 * micro-dollars per token, which is how the usage ledger stores cost.
 *
 * Unknown models are charged at the most expensive listed rate so the
 * monthly budget errs on the side of stopping early.
 */
export const MODEL_PRICES: Record<string, { input: number; output: number }> = {
  "claude-fable-5-2": { input: 8, output: 40 },
  "claude-opus-5-5": { input: 4, output: 20 },
  "claude-opus-5": { input: 5, output: 25 },
  "claude-opus-4-8": { input: 5, output: 25 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
};

const CEILING = { input: 10, output: 50 };

export const DEFAULT_AI_MODEL = "claude-opus-5-5";

export function priceFor(model: string): { input: number; output: number } {
  return MODEL_PRICES[model] ?? CEILING;
}

/** Cost in micro-dollars, rounded up. Cache writes are billed as input. */
export function costMicros(
  model: string,
  usage: { input: number; output: number; cacheWrite?: number; cacheRead?: number },
): number {
  const p = priceFor(model);
  const input = usage.input + (usage.cacheWrite ?? 0) * 1.25 + (usage.cacheRead ?? 0) * 0.1;
  return Math.ceil(input * p.input + usage.output * p.output);
}

/**
 * Worst-case cost of one call before it is made, used to refuse a call that
 * could overshoot the cap.
 */
export function worstCaseMicros(model: string, inputChars: number, maxTokens: number): number {
  // Roughly four characters per token for English; round generously.
  return costMicros(model, { input: Math.ceil(inputChars / 3), output: maxTokens });
}

export function formatUsd(micros: number): string {
  return `$${(micros / 1_000_000).toFixed(2)}`;
}
