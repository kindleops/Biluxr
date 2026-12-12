/**
 * Phase VII: the first wave — the five supplier introductions ranked highest
 * in Phase VI, ready for the founder's authorization one message at a time.
 * The message text is the reviewed batch-one text (research/phase6); this
 * module adds only what the founder needs to send it and handle the reply.
 * Nothing here sends anything.
 */
import type { PreparedDraft } from "./prepared";
import { SUPPLIER_PLAYS } from "./priorities";
import { PREPARED_SETS } from "./queue";

export interface FirstWaveEntry {
  organization: string;
  draft: PreparedDraft;
  /** Exactly how the founder sends or submits it. */
  method: string;
  objective: string;
  expectedNext: string;
  /** Whether a payment or agreement is involved now, and what comes later. */
  commitmentNow: string;
  commitmentLater: string;
  followUp: string;
}

const SPEC: {
  organization: string;
  set: "batch1-suppliers" | "batch1-providers";
  match: RegExp;
  method: string;
  expectedNext: string;
  commitmentLater: string;
}[] = [
  {
    organization: "Blacklane",
    set: "batch1-suppliers",
    match: /^Blacklane/,
    method:
      "Paste into the 'How can we help' field of Blacklane's published business form (blacklane.com/en/business-integrations, 'Talk to our team'), filling the other fields truthfully. If the form fails, email business@blacklane.com from the founder's Biluxr mailbox.",
    expectedNext:
      "A reply or call from business development explaining the agency account, commission and integration terms.",
    commitmentLater:
      "Registering the agency account accepts Blacklane's terms (arbitration clause for counsel) and needs the entity: a separate application authorization.",
  },
  {
    organization: "Fora",
    set: "batch1-suppliers",
    match: /^Fora/,
    method: "Email joinus@foratravel.com from the founder's Biluxr mailbox.",
    expectedNext:
      "Written answers to the 14 questions, classified in the Fora evaluator; an incompatible answer on 1, 2, 3, 7 or 13 moves the route to Gifted Travel Network.",
    commitmentLater:
      "Applying accepts Fora's contract and the $299 annual fee: separate application and spending authorizations.",
  },
  {
    organization: "Context Travel",
    set: "batch1-suppliers",
    match: /^Context Travel/,
    method: "Email sales@contexttravel.com from the founder's Biluxr mailbox.",
    expectedNext:
      "A reply on whether Biluxr can register now or after the host affiliation, and how commission is paid.",
    commitmentLater:
      "Opening the advisor account accepts Context's advisor terms: a separate application authorization.",
  },
  {
    organization: "Villazzo",
    set: "batch1-providers",
    match: /^Villazzo/,
    method: "Email villas@villazzo.com from the founder's Biluxr mailbox.",
    expectedNext: "A short introductory call with reservations or partnerships.",
    commitmentLater:
      "Any commission or referral terms are agreed in writing, reviewed by counsel and signed separately by the founder.",
  },
  {
    organization: "Linear Air",
    set: "batch1-suppliers",
    match: /^Linear Air/,
    method:
      "Email Hello@linearair.com from the founder's Biluxr mailbox (the 'Partner With Us' form on linearair.com/travel-partners is the alternative).",
    expectedNext: "A short call about the Travel Partner Program and its Part 295 capacity.",
    commitmentLater:
      "A Travel Partner Agreement goes to aviation counsel before signing; Biluxr never holds out as operator or broker.",
  },
];

/** The first wave, in the Phase VI score order. Throws if a draft or play is missing. */
export function firstWave(): FirstWaveEntry[] {
  return SPEC.map((s) => {
    const draft = PREPARED_SETS[s.set].drafts.find((d) => s.match.test(d.organization));
    if (!draft) throw new Error(`First wave: no prepared draft for ${s.organization}`);
    const play = SUPPLIER_PLAYS.find((p) => p.organization === s.organization);
    if (!play) throw new Error(`First wave: no play for ${s.organization}`);
    return {
      organization: s.organization,
      draft,
      method: s.method,
      objective: draft.objective,
      expectedNext: s.expectedNext,
      commitmentNow: "None. An information request: no payment, no terms, no application.",
      commitmentLater: s.commitmentLater,
      followUp: `${play.followUp} Each follow-up needs its own authorization.`,
    };
  });
}

/**
 * What happens when a reply arrives. Recording is done by a person on the
 * relationship; nothing is accepted, signed or paid by replying.
 */
export const RESPONSE_PLAYBOOK = [
  {
    reply: "Answers or terms in writing",
    action:
      "Log the reply on the relationship (stage: in conversation). Record any terms as proposed, never accepted. Fora's answers go through the evaluator; aviation and referral terms go to counsel.",
  },
  {
    reply: "A request for a call or meeting",
    action:
      "Founder schedules it. Before the call, re-read the play (objective, what to negotiate, the alternative). Afterwards, log what was said and the agreed next step with a date.",
  },
  {
    reply: "An application link or sign-up form",
    action:
      "Do not apply from the reply. Applying is a separate founder authorization on the Activation Desk, after the entity exists where required.",
  },
  {
    reply: "A decline or a poor fit",
    action:
      "Log the reason, close the relationship, and move to the play's alternative. Thank them in one line if a reply is natural; that is an ordinary reply, not new outreach.",
  },
  {
    reply: "An opt-out",
    action: "Record the opt-out on the relationship; it suppresses the address immediately.",
  },
  {
    reply: "No reply by the first follow-up day",
    action:
      "Draft the follow-up; it needs a second person and the founder's authorization for that follow-up. Stop after the second follow-up.",
  },
] as const;
