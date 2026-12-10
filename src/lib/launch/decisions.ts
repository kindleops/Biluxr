/**
 * The Activation Desk, read as ten questions instead of six categories.
 *
 * Each activation item carries the facts needed to answer them: whether it
 * costs money, which account it opens, whether counsel is needed, whether it
 * stands between the code and a production deployment, and the evidence for
 * it being on the list at all. Answers are computed from the recorded status,
 * so an item drops off every question the moment the founder records it done.
 */
import { ACTIVATION_ITEMS, founderSequence, type ActivationView } from "./activation";

export interface ItemFacts {
  /** Doing it costs money (a fee, a premium, a subscription, a deposit). */
  spends: boolean;
  /** The account it opens, when it opens one. */
  account?: string;
  counsel?: boolean;
  /** Required before a production deployment can serve real members. */
  deploy?: boolean;
  /** Why it is on the list: a file, a statute, a check. */
  evidence: string;
}

export const ITEM_FACTS: Record<string, ItemFacts> = {
  "brand-mark": {
    spends: false,
    evidence: "docs/BRAND-IDENTITY.md (three finalists, none approved)",
  },
  "founding-offer": {
    spends: false,
    evidence: "Corrected model on /command/economics; prices are hypotheses until approved",
  },
  "launch-scope": { spends: false, evidence: "docs/PHASE-V.md §6 provider coverage" },
  "hospitality-route": {
    spends: false,
    evidence: "research/phase5/hospitality-decision.md (Fora 70, DL 50, GTN 49)",
  },
  "sender-identity": {
    spends: false,
    evidence: "CAN-SPAM postal address; the database refuses a batch without a sender",
  },
  "legal-entity": {
    spends: true,
    account: "State business registry (formation state decided with counsel)",
    counsel: true,
    evidence:
      "Every supplier application asks for a legal entity (research/phase5/blacklane.md, hospitality-decision.md)",
  },
  "business-bank": {
    spends: false,
    account: "Business bank account",
    evidence: "Fora pays an LLC once linked; Stripe payouts need a business account",
  },
  "counsel-review": {
    spends: true,
    counsel: true,
    evidence: "research/phase5/legal-review.md (numbered counsel questions)",
  },
  "seller-of-travel": {
    spends: true,
    account: "FDACS Seller of Travel",
    counsel: true,
    evidence:
      "Fla. Stat. 559.927(11) and 559.928(3): an independent agent may not take fees from the purchaser; research/phase5/legal-review.md",
  },
  "membership-agreement": {
    spends: true,
    counsel: true,
    evidence: "Florida auto-renewal law (501.165) and refund terms; legal-review.md",
  },
  insurance: { spends: true, evidence: "research/phase4/launch-costs.md insurance lines" },
  "business-tax-receipt": {
    spends: true,
    account: "Miami-Dade and City of Miami business tax",
    evidence: "research/phase4/launch-costs.md (City amount unpublished)",
  },
  "host-agency": {
    spends: true,
    account: "Host agency (Fora)",
    counsel: true,
    evidence:
      "Contract terms unpublished on fees, ownership and platform use (hospitality-decision.md)",
  },
  "transport-partner": {
    spends: false,
    account: "Blacklane travel agency account",
    evidence: "research/phase5/blacklane.md",
  },
  "aviation-partner": {
    spends: false,
    account: "Aviation referral programme",
    counsel: true,
    evidence: "14 CFR Part 295; research/phase5/aviation-shortlist.md",
  },
  "villa-partner": {
    spends: false,
    account: "Villa trade account",
    evidence: "research/phase5/residences-experiences.md",
  },
  "first-benefit": {
    spends: false,
    evidence: "Benefits need written evidence; the database refuses them otherwise",
  },
  "production-database": {
    spends: true,
    account: "Supabase (organization and Pro plan)",
    deploy: true,
    evidence: "npm run preflight: Supabase URL and keys missing",
  },
  "service-role": {
    spends: false,
    deploy: true,
    evidence: "npm run preflight: service role key missing",
  },
  "production-hosting": {
    spends: true,
    account: "Vercel Pro and the domain registrar",
    deploy: true,
    evidence:
      "npm run preflight: BILUXR_ENV and https site URL missing; Vercel Hobby is non-commercial",
  },
  "email-delivery": {
    spends: false,
    account: "Transactional email (Resend) with SPF, DKIM and DMARC",
    deploy: true,
    evidence: "docs/PRODUCTION.md §5; sign-in links need a verified sender",
  },
  "backups-monitoring": {
    spends: false,
    deploy: true,
    evidence: "docs/PRODUCTION.md §6",
  },
  "payments-test": {
    spends: false,
    account: "Stripe (test mode)",
    deploy: true,
    evidence: "npm run preflight: Stripe key and webhook secret missing",
  },
  "payments-live": {
    spends: false,
    evidence:
      "The database refuses live charges until bank, agreement, registration, test payment and offer are done",
  },
  "ai-key": {
    spends: true,
    account: "Anthropic Console",
    evidence: "Optional; the cap is enforced by the database (Phase V reservation)",
  },
  "agents-activation": {
    spends: false,
    evidence: "docs/AGENT-WORKFORCE.md activation package; agents_enabled is false",
  },
  "hotel-sandbox": {
    spends: false,
    counsel: true,
    evidence: "research/phase4/integration-register.md (terms under Spanish law)",
  },
  "batch-distribution": { spends: false, evidence: "research/phase5/batch-one-suppliers.json" },
  "batch-providers": { spends: false, evidence: "research/phase5/batch-one-providers.json" },
  "batch-referrals": {
    spends: false,
    counsel: true,
    evidence: "research/phase5/batch-one-referrals.json; referral compensation needs counsel first",
  },
  "sales-kit": { spends: false, evidence: "research/phase5/founder-sales-process.md" },
  rehearsal: { spends: false, evidence: "docs/REHEARSAL.md" },
  "first-prospects": {
    spends: false,
    evidence:
      "Real people only; demo members never count (research/phase5/founder-sales-process.md)",
  },
  "first-payment": {
    spends: true,
    evidence: "Recorded only when the processor's webhook confirms it",
  },
};

export const DECISION_QUESTIONS = [
  { id: "free", question: "What can we do without spending money?" },
  { id: "first-partner", question: "Which partner should we approach first?" },
  { id: "messages", question: "Which messages are ready to send?" },
  { id: "accounts", question: "Which accounts must be opened?" },
  { id: "counsel", question: "What requires counsel?" },
  { id: "payment", question: "What requires payment?" },
  { id: "deployment", question: "What prevents production deployment?" },
  { id: "first-member", question: "What prevents onboarding our first member?" },
  { id: "agents", question: "What can our agents begin doing?" },
  { id: "next", question: "What exact action does the founder need to take next?" },
] as const;
export type DecisionQuestion = (typeof DECISION_QUESTIONS)[number]["id"];

const settled = (v: ActivationView) => v.status === "done" || v.status === "not_applicable";

export function factsFor(id: string): ItemFacts {
  const f = ITEM_FACTS[id];
  if (!f) throw new Error(`No decision facts for activation item ${id}`);
  return f;
}

/** Open items answering each item-based question, in the founder's order. */
export function decisionAnswers(view: readonly ActivationView[]) {
  const order = new Map(founderSequence().map((i, n) => [i.id, n]));
  const open = view
    .filter((v) => !settled(v))
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  const f = (v: ActivationView) => factsFor(v.id);
  return {
    free: open.filter((v) => !f(v).spends && v.waitingOn.length === 0),
    accounts: open.filter((v) => f(v).account),
    counsel: open.filter((v) => f(v).counsel),
    payment: open.filter((v) => f(v).spends),
    deployment: open.filter((v) => f(v).deploy),
    firstMember: open.filter((v) => v.blocksLaunch),
    /** The single next action: the first open item whose dependencies are settled. */
    next: open.find((v) => v.waitingOn.length === 0) ?? null,
  };
}

/** Every activation item has decision facts (checked by a unit test). */
export function missingFacts(): string[] {
  return ACTIVATION_ITEMS.map((i) => i.id).filter((id) => !ITEM_FACTS[id]);
}
