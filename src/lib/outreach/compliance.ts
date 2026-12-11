/**
 * Pre-send checks for an outreach message. Pure: used by the batch screen and
 * by tests. A "blocker" stops approval in the interface (the database enforces
 * the same rules independently); a "check" is something a person confirms.
 */

import { BANNED_WORDS } from "@/lib/brand/banned-words";

export { BANNED_WORDS };

export const OPT_OUT_PATTERN = /(rather not hear|unsubscribe|opt out|not write again)/i;
const SENDER_TOKEN = /\{\{\s*sender_(name|title|postal_address)\s*\}\}/g;
const ADDRESS_TOKEN = /\{\{\s*sender_postal_address\s*\}\}/;
const ANY_TOKEN = /\{\{[^}]*\}\}/;

/** Claims Biluxr cannot make yet (see research/phase4/FACTS.md). */
const UNSUPPORTED_CLAIMS: { pattern: RegExp; label: string }[] = [
  {
    pattern: /\bour (members|clients) (include|are)\b/i,
    label: "describes members Biluxr does not have",
  },
  {
    pattern: /\b(hundreds|thousands|dozens) of (members|clients|bookings)\b/i,
    label: "claims volume",
  },
  { pattern: /\bguarantee(d|s)?\b/i, label: "promises a guarantee" },
  {
    pattern: /\b(our|existing) partners? (include|such as)\b/i,
    label: "names partnerships that are not signed",
  },
  {
    pattern: /\bwe operate (aircraft|jets|vessels|yachts)\b/i,
    label: "implies Biluxr operates aircraft or vessels",
  },
];

export interface ComplianceItem {
  key: string;
  label: string;
  ok: boolean;
  severity: "blocker" | "check";
  detail?: string;
}

export interface ComplianceInput {
  subject: string;
  body: string;
  recipientEmail: string | null;
  recipientChannel?: string | null;
  evidenceCount?: number;
  senderApproved?: boolean;
  suppressed?: string | null;
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function bannedWordsIn(text: string): string[] {
  const lower = text.toLowerCase();
  return BANNED_WORDS.filter((w) =>
    new RegExp(`(^|[^a-z])${w.replace("-", "[- ]")}([^a-z]|$)`).test(lower),
  );
}

export function complianceChecks(m: ComplianceInput): ComplianceItem[] {
  const text = `${m.subject}\n${m.body}`;
  const words = wordCount(m.body);
  const banned = bannedWordsIn(text);
  const unresolved = text.replace(SENDER_TOKEN, "").match(ANY_TOKEN);
  const senderTokens = SENDER_TOKEN.test(text);
  SENDER_TOKEN.lastIndex = 0;
  const claims = UNSUPPORTED_CLAIMS.filter((c) => c.pattern.test(text)).map((c) => c.label);
  const items: ComplianceItem[] = [
    {
      key: "recipient",
      label: "Published business contact",
      ok: Boolean(m.recipientEmail || m.recipientChannel),
      severity: "blocker",
      detail: m.recipientEmail ?? m.recipientChannel ?? "No contact recorded",
    },
    {
      key: "opt_out",
      label: "Opt-out line",
      ok: OPT_OUT_PATTERN.test(m.body),
      severity: "blocker",
    },
    {
      key: "banned_words",
      label: "Brand language",
      ok: banned.length === 0,
      severity: "blocker",
      detail: banned.length ? `Uses: ${banned.join(", ")}` : undefined,
    },
    {
      key: "placeholders",
      label: "No unresolved placeholders",
      ok: !unresolved,
      severity: "blocker",
      detail: unresolved ? `Still contains ${unresolved[0]}` : undefined,
    },
    {
      key: "sender",
      label: "Approved sender assigned",
      ok: !senderTokens && m.senderApproved !== false,
      severity: "blocker",
      detail: senderTokens
        ? ADDRESS_TOKEN.test(text) && !/\{\{\s*sender_(name|title)\s*\}\}/.test(text)
          ? "The sender identity has no postal address; add one before approving"
          : "Assign a sender to fill the signature"
        : undefined,
    },
    {
      key: "claims",
      label: "Only claims Biluxr can support",
      ok: claims.length === 0,
      severity: "blocker",
      detail: claims.length ? claims.join("; ") : undefined,
    },
    {
      key: "length",
      label: "Length 120–260 words",
      ok: words >= 120 && words <= 260,
      severity: "check",
      detail: `${words} words`,
    },
    {
      key: "tone",
      label: "No exclamation marks",
      ok: !text.includes("!"),
      severity: "check",
    },
    {
      key: "evidence",
      label: "Facts about the recipient are sourced",
      ok: (m.evidenceCount ?? 0) > 0,
      severity: "check",
      detail: m.evidenceCount !== undefined ? `${m.evidenceCount} sources` : undefined,
    },
    {
      key: "postal_address",
      label: "Business postal address in the signature",
      ok: /\b\d{2,6}\s+\w+.*\b(FL|Florida)\b\s*\d{5}/.test(m.body) || ADDRESS_TOKEN.test(m.body),
      severity: "check",
      detail: "Required in commercial email; add it to the sender's signature",
    },
  ];
  if (m.suppressed !== undefined) {
    items.push({
      key: "suppression",
      label: "Recipient has not opted out",
      ok: !m.suppressed,
      severity: "blocker",
      detail: m.suppressed ?? undefined,
    });
  }
  return items;
}

export function complianceStatus(items: readonly ComplianceItem[]): "clear" | "checks" | "blocked" {
  if (items.some((i) => !i.ok && i.severity === "blocker")) return "blocked";
  if (items.some((i) => !i.ok)) return "checks";
  return "clear";
}
