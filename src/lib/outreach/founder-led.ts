/**
 * Phase VII: the founder-led route for ordinary informational introductions.
 *
 * Inert until the founder adopts it (database: decide_outreach_policy). The
 * database is the authority; this module carries the policy text shown to the
 * founder, the version fingerprint, and the pure eligibility rule the
 * interface uses to decide which button to offer.
 */
import { createHash } from "node:crypto";
import type { OutreachMessage } from "@/lib/domain/types";

export const FOUNDER_LED_POLICY = {
  id: "founder_led_v1",
  title: "Founder-led introductions",
  summary:
    "The founder may approve and personally send an ordinary informational introduction that the founder drafted or imported, without a second reviewer. Everything else keeps independent review.",
  covers: [
    "Introductions and meeting requests only: no follow-ups, proposals, terms, prices or applications.",
    "Messages the founder drafted or imported and has read in full, whatever tools helped write them.",
    "Sent by hand from the founder's own mailbox, one message at a time. Biluxr never sends.",
  ],
  requires: [
    "A sign-in within the last 15 minutes (identity re-verified).",
    "The exact version read, fingerprinted (SHA-256 of subject and body); any later edit voids it.",
    "A note saying what is authorized.",
    "An approved sender identity whose postal address appears in the message.",
    "An opt-out line, no unresolved placeholders, and no suppressed recipient.",
    "Evidence of the send (for example the sent-mail reference), recorded by the founder.",
  ],
  excludes: [
    "Anything an agent proposes through the agent API (agent-driven outreach keeps independent human review).",
    "Anything a staff member drafted (a second person approves it, as before).",
    "Follow-ups: each still needs a second person and its own founder authorization.",
    "Bulk or automated sending of any kind.",
  ],
  withdraw:
    "The founder can withdraw the policy at any time. Approved founder-led messages not yet sent then cannot be recorded as sent; they need a second person.",
} as const;

/** The fingerprint the database recomputes: SHA-256 of subject, a blank line, and body. */
export function messageVersion(subject: string, body: string): string {
  return createHash("sha256").update(`${subject}\n\n${body}`, "utf8").digest("hex");
}

/** Whether the founder-led button applies to this message for this viewer. */
export function founderLedEligible(
  m: Pick<OutreachMessage, "status" | "purpose" | "createdBy">,
  viewer: { id: string; isAdmin: boolean },
  policyActive: boolean,
): boolean {
  return (
    policyActive &&
    viewer.isAdmin &&
    m.status === "draft" &&
    m.createdBy === viewer.id &&
    (m.purpose === "introduction" || m.purpose === "meeting_request")
  );
}
