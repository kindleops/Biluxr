/**
 * How Fora's written reply is judged (Phase VI §05). Pure.
 *
 * Each of the 14 numbered questions in the batch-one Fora message is
 * classified when the answer arrives. The verdict follows the switch triggers
 * in research/phase5/hospitality-decision.md §4: a "no" on the contracting
 * entity (1), membership fees (2) or member ownership and portability (7, 13),
 * or a requirement to join the Agencies programme (about $3M in sales) for
 * more than one staff advisor (3), moves the hospitality route to Gifted
 * Travel Network. The verdict is advice to the founder; applying to any host
 * is a separate application and spending authorization.
 */

export const ANSWER_CLASSES = [
  { id: "compatible", label: "Compatible" },
  { id: "restricted", label: "Compatible with restrictions" },
  { id: "incompatible", label: "Incompatible" },
  { id: "unanswered", label: "Unanswered" },
  { id: "legal", label: "Requires legal review" },
  { id: "negotiate", label: "Requires further negotiation" },
] as const;
export type AnswerClass = (typeof ANSWER_CLASSES)[number]["id"];

export interface ForaQuestion {
  n: number;
  topic: string;
  /** What a compatible answer looks like. */
  compatible: string;
  /** What makes it incompatible. */
  incompatible: string;
  /** What Fora's own published pages already say (verified 2026-12-10). */
  published: string;
  /** A "no" here moves the route to the alternative host. */
  trigger: boolean;
}

export const FORA_QUESTIONS: ForaQuestion[] = [
  {
    n: 1,
    topic: "Biluxr's company contracts and trades under its own name",
    compatible: "The company contracts with Fora and trades as “Biluxr, a Fora Travel Agency”.",
    incompatible:
      "Only an individual advisor can contract; the company may not lead with its name.",
    published:
      "LLC and business name allowed with Fora affiliation shown; contracting party not stated.",
    trigger: true,
  },
  {
    n: 2,
    topic: "Separate annual membership fee invoiced by Biluxr",
    compatible: "Permitted, with no Fora share and Biluxr's own invoicing.",
    incompatible: "Fora forbids or takes a share of a membership fee.",
    published: "Concierge and planning fees allowed with no Fora share; membership not addressed.",
    trigger: true,
  },
  {
    n: 3,
    topic: "Several staff advisor accounts linked to one company, below the Agencies threshold",
    compatible: "Several logins link to the company without the Agencies programme.",
    incompatible:
      "More than one staff advisor requires the Agencies programme (about $3M in sales).",
    published: "Several logins can link to one LLC; Agencies starts at about $3M.",
    trigger: true,
  },
  {
    n: 4,
    topic: "AI-assisted research, always reviewed by a person, outside Via",
    compatible: "Permitted with a data-handling condition Biluxr can meet.",
    incompatible: "Only Fora's own tools may handle client data.",
    published: "Encouraged in resources; no formal policy.",
    trigger: false,
  },
  {
    n: 5,
    topic: "Biluxr's application holds member requests alongside the Fora Portal",
    compatible: "Permitted; bookings stay in the Portal.",
    incompatible: "Client records may live only in Fora's systems.",
    published: "Not addressed.",
    trigger: false,
  },
  {
    n: 6,
    topic: "API or data access",
    compatible: "Any structured export; manual booking is acceptable at launch.",
    incompatible: "Not a deciding point: manual booking is the planning assumption.",
    published: "None published; assume manual booking only.",
    trigger: false,
  },
  {
    n: 7,
    topic: "Who owns bookings and member data",
    compatible: "The company owns the relationship and member data.",
    incompatible: "The individual advisor or Fora owns the relationship.",
    published: "“The relationship remains with you” — whether that means the LLC is unclear.",
    trigger: true,
  },
  {
    n: 8,
    topic: "Supplier content shown to members in Biluxr's application",
    compatible: "Named content may be shown with attribution.",
    incompatible: "No supplier content may appear outside Fora's channels.",
    published: "Brand guidelines exist; content rights not stated.",
    trigger: false,
  },
  {
    n: 9,
    topic: "Preferred hotel programmes bookable by a newly certified advisor",
    compatible: "Virtuoso and Four Seasons Preferred Partner available from day one.",
    incompatible: "Core programmes only after the Pro tier ($100k).",
    published: "Programmes named; day-one access at Certified tier not stated.",
    trigger: false,
  },
  {
    n: 10,
    topic: "Florida Seller of Travel registration for a separate paid membership",
    compatible: "Fora's number confirmed; Biluxr's own registration is counsel's call.",
    incompatible: "Not a Fora decision; always goes to counsel.",
    published: "Fora is registered; a separate business may need its own (Fla. Stat. 559.927).",
    trigger: false,
  },
  {
    n: 11,
    topic: "E&O cover for a company leading with its own name",
    compatible: "Covered, or Biluxr's own E&O policy is accepted.",
    incompatible: "Not covered and Biluxr's own policy is refused.",
    published: "Independently marketed LLCs “likely not covered”; own policy suggested.",
    trigger: false,
  },
  {
    n: 12,
    topic: "Current splits, the 90/10 threshold and payout timing",
    compatible: "Splits confirmed in writing.",
    incompatible: "Not a deciding point unless the split changes materially.",
    published: "70/30, 80/20 at $300k; 90/10 threshold and payout lag inconsistent.",
    trigger: false,
  },
  {
    n: 13,
    topic: "On termination, members and future bookings stay with Biluxr; non-solicit",
    compatible: "Members and future bookings stay with the company; no non-solicit on them.",
    incompatible: "Members or future bookings stay with Fora or the advisor.",
    published: "Cancel any time; bookings generally stay with the agency; portability unpublished.",
    trigger: true,
  },
  {
    n: 14,
    topic: "A route to a deeper commercial relationship as Biluxr grows",
    compatible: "A path below the Agencies threshold exists.",
    incompatible: "Not a deciding point at launch.",
    published: "Agencies at about $3M; nothing published below.",
    trigger: false,
  },
];

export const ALTERNATIVE_HOST = "Gifted Travel Network";

export type ForaVerdict =
  | { kind: "awaiting"; detail: string }
  | { kind: "switch"; detail: string; points: number[] }
  | { kind: "counsel"; detail: string; points: number[] }
  | { kind: "negotiate"; detail: string; points: number[] }
  | { kind: "fit"; detail: string };

export function evaluateFora(answers: Partial<Record<number, AnswerClass>>): ForaVerdict {
  const cls = (n: number): AnswerClass => answers[n] ?? "unanswered";
  const triggers = FORA_QUESTIONS.filter((q) => q.trigger).map((q) => q.n);
  const failed = triggers.filter((n) => cls(n) === "incompatible");
  if (failed.length > 0) {
    return {
      kind: "switch",
      points: failed,
      detail: `A deciding point is incompatible (${failed.join(", ")}). Move the hospitality route to ${ALTERNATIVE_HOST}; Fora stays a reference.`,
    };
  }
  const open = triggers.filter((n) => cls(n) === "unanswered");
  if (open.length > 0) {
    return {
      kind: "awaiting",
      detail: `Deciding points still unanswered (${open.join(", ")}). Ask again in the follow-up; a follow-up needs its own authorization.`,
    };
  }
  const legal = FORA_QUESTIONS.filter((q) => cls(q.n) === "legal").map((q) => q.n);
  if (legal.length > 0) {
    return {
      kind: "counsel",
      points: legal,
      detail: `Take points ${legal.join(", ")} to counsel before any application.`,
    };
  }
  const negotiate = FORA_QUESTIONS.filter((q) => cls(q.n) === "negotiate").map((q) => q.n);
  if (negotiate.length > 0) {
    return {
      kind: "negotiate",
      points: negotiate,
      detail: `Settle points ${negotiate.join(", ")} in writing before any application.`,
    };
  }
  return {
    kind: "fit",
    detail:
      "Fora's answers fit the model. The founder may decide to apply: that is a separate application and spending authorization ($299), after the company exists.",
  };
}

export function parseForaAnswers(params: Record<string, string | string[] | undefined>) {
  const ids = new Set<string>(ANSWER_CLASSES.map((c) => c.id));
  const out: Partial<Record<number, AnswerClass>> = {};
  for (const q of FORA_QUESTIONS) {
    const v = params[`q${q.n}`];
    if (typeof v === "string" && ids.has(v)) out[q.n] = v as AnswerClass;
  }
  return out;
}
