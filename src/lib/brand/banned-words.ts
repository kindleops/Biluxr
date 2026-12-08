/**
 * Words Biluxr never uses (docs/BRAND.md). This is the one place the list is
 * written out, so prompts can tell a model what to avoid and generated text
 * can be checked; the copy test permits only the lines between the markers below.
 */
// copy-check: banned-list:start
export const BANNED_WORDS = [
  "elite",
  "exclusive",
  "billionaire",
  "prestige",
  "prestigious",
  "luxury",
  "luxurious",
  "revolutionary",
  "next-generation",
  "AI-powered",
] as const;
// copy-check: banned-list:end

const PATTERN = new RegExp(`\\b(${BANNED_WORDS.join("|")})\\b`, "i");

export function usesBannedWord(text: string): boolean {
  return PATTERN.test(text);
}
