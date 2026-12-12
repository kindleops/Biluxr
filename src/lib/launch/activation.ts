/**
 * The Founder Activation Desk: everything between today and a first signed
 * partner and a first paying member, in the order it can be done.
 *
 * Items are defined here, in code, so they are reviewed like code. Their
 * status lives in the database (`activation_status`) and changes only when the
 * founder records it; "done" needs evidence. Nothing on this page is marked
 * done by the software, and nothing here is sent, signed or bought.
 *
 * Costs come from research/phase4/launch-costs.md (sourced 2026-12) and are
 * stated as found; "see research" means the figure was not published.
 */

export const ACTIVATION_GROUPS = [
  "founder_decisions",
  "legal_compliance",
  "supplier_partnerships",
  "technical_integrations",
  "commercial_outreach",
  "membership_launch",
] as const;
export type ActivationGroup = (typeof ACTIVATION_GROUPS)[number];

export const ACTIVATION_GROUP_LABEL: Record<ActivationGroup, string> = {
  founder_decisions: "Founder decisions",
  legal_compliance: "Legal and compliance",
  supplier_partnerships: "Supplier partnerships",
  technical_integrations: "Technical integrations",
  commercial_outreach: "Commercial outreach",
  membership_launch: "Membership launch",
};

export const ACTIVATION_STATUSES = [
  "not_started",
  "in_progress",
  "waiting_external",
  "done",
  "not_applicable",
] as const;
export type ActivationStatus = (typeof ACTIVATION_STATUSES)[number];

export const ACTIVATION_STATUS_LABEL: Record<ActivationStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  waiting_external: "Waiting on others",
  done: "Done",
  not_applicable: "Not applicable",
};

/** Environment signals the desk can observe, never a substitute for status. */
export type ActivationSignal = "supabase" | "supabase_service" | "anthropic" | "stripe";

export interface ActivationItem {
  id: string;
  group: ActivationGroup;
  title: string;
  /** What exactly is required. */
  required: string;
  why: string;
  nextAction: string;
  link?: { label: string; href: string };
  cost: string;
  owner:
    "Founder" | "Founder with counsel" | "Counsel" | "Engineering" | "Founder and a second person";
  dependsOn: string[];
  /** True when the first paying member cannot be accepted until this is done. */
  blocksLaunch: boolean;
  /** Set when the item needs the founder's explicit authorization to act. */
  needsAuthorization?: string;
  signal?: ActivationSignal;
}

export const ACTIVATION_ITEMS: readonly ActivationItem[] = [
  // ── Founder decisions ────────────────────────────────────────────────────
  {
    id: "brand-mark",
    group: "founder_decisions",
    title: "Choose the brand mark",
    required:
      "Pick one of the three finalists (Opening, Keystone, Implied B) or ask for another round.",
    why: "The printed card and the final site carry the mark. It does not block outreach, sales or the first member: the wordmark carries until it is decided.",
    nextAction: "Review the finalists and the Implied B variations side by side in the studio.",
    link: { label: "Open the studio", href: "/studio" },
    cost: "$0",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: false,
  },
  {
    id: "founding-offer",
    group: "founder_decisions",
    title: "Approve the founding offer",
    required: "Initiation, annual fee, cohort size and term for the founding cohort.",
    why: "Nothing can be invoiced, and the sales kit cannot be used, without an approved price.",
    nextAction:
      "Read the corrected model (service commitments, break-even with founder time), then record the decision.",
    link: { label: "Launch economics", href: "/command/economics" },
    cost: "$0",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: true,
  },
  {
    id: "launch-scope",
    group: "founder_decisions",
    title: "Confirm the South Florida launch scope",
    required:
      "Which categories open at launch (hotels, chauffeured transport, villas, experiences; aviation by referral) and which wait.",
    why: "Members are promised only what a relationship can deliver. Categories without a partner stay closed.",
    nextAction: "Read the category readiness table in docs/PHASE-IV.md and confirm or narrow it.",
    cost: "$0",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: true,
  },
  {
    id: "hospitality-route",
    group: "founder_decisions",
    title: "Choose the hotel distribution route",
    required:
      "Fora first (70/100 for fit with Biluxr's model), Gifted Travel Network as backup (49), Departure Lounge third (50, but its first-year sales expectation does not fit a pre-launch start).",
    why: "Hotel benefits (breakfast, credits, upgrades on arrival) come through a host agency's programmes, not directly.",
    nextAction:
      "Authorize batch one: Fora's 14 written questions go first. Sign nothing until membership fees, client ownership, platform use and day-one benefit access are answered in writing.",
    link: { label: "Decision matrix", href: "/command/partnerships/distribution" },
    cost: "Fora $299 a year (joining is separate from asking); GTN tuition unpublished",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: true,
    needsAuthorization: "Joining a host agency accepts its contract and fees.",
  },
  {
    id: "approval-route",
    group: "founder_decisions",
    title: "Decide how outreach is approved",
    required:
      "Either adopt the founder-led policy (the founder approves and personally sends their own informational introductions, one at a time) or name a second reviewer invited as staff. Agent-proposed text, follow-ups and staff drafts keep second-person review either way.",
    why: "Today nobody approves their own outreach, the founder included, so no message can be approved until one of the two exists.",
    nextAction:
      "Read the proposed policy on the Outreach desk; adopt it there after a fresh sign-in, or invite a second reviewer from Settings. Record which here.",
    link: { label: "Outreach desk", href: "/command/partnerships/outreach" },
    cost: "$0",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: false,
  },
  {
    id: "sender-identity",
    group: "founder_decisions",
    title: "Approve the sender identity and mailing address",
    required:
      "The name, title and address outreach is sent from; email law requires a postal address in every message.",
    why: "No batch can be authorized without an approved sender.",
    nextAction: "Add the sender in Partnerships → Outreach and approve it as administrator.",
    link: { label: "Outreach", href: "/command/partnerships/outreach" },
    cost: "$0 (a virtual mailbox if a home address should not be used)",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: false,
  },

  // ── Legal and compliance ─────────────────────────────────────────────────
  {
    id: "legal-entity",
    group: "legal_compliance",
    title: "Form the operating company",
    required:
      "A legal entity in the structure and state counsel recommends (a new company, or one under an existing holding company only if it exists and counsel agrees), with an EIN.",
    why: "Contracts, the bank account, the payment processor and every registration need the entity.",
    nextAction:
      "Decide the structure with counsel (research/phase6/legal-framework.md), then file and request the EIN from the IRS (free).",
    link: { label: "Sunbiz", href: "https://dos.fl.gov/sunbiz/" },
    cost: "State filing fee — see research/phase4/launch-costs.md; EIN free",
    owner: "Founder with counsel",
    dependsOn: [],
    blocksLaunch: true,
  },
  {
    id: "business-bank",
    group: "legal_compliance",
    title: "Open the business bank account",
    required: "An account in the company's name.",
    why: "Payouts from the processor and supplier commissions land here; personal accounts are not acceptable.",
    nextAction: "Open with the EIN and formation documents.",
    cost: "Usually $0 a month",
    owner: "Founder",
    dependsOn: ["legal-entity"],
    blocksLaunch: true,
  },
  {
    id: "counsel-review",
    group: "legal_compliance",
    title: "Counsel review",
    required:
      "Seller of Travel position, aviation disclosure wording, membership agreement, terms, privacy policy, referral compensation.",
    why: "Florida's statute covers travel clubs sold for an advance fee; aviation advertising has its own federal rules.",
    nextAction:
      "Send counsel the questions in research/phase4/aviation-model.md and the sales kit's agreement outline.",
    cost: "Florida rates found at $378–$427 an hour; budget the hours",
    owner: "Founder with counsel",
    dependsOn: ["legal-entity"],
    blocksLaunch: true,
  },
  {
    id: "seller-of-travel",
    group: "legal_compliance",
    title: "Florida Seller of Travel registration",
    required: "Registration with FDACS and the bond it sets.",
    why: "Florida names any business offering a travel club or travel services for an advance fee (559.927(11)). The $50 independent-agent filing under a host does not allow taking fees directly from the purchaser (559.928(3)), and a membership does exactly that.",
    nextAction: "Confirm the position with counsel, then register and post the bond.",
    link: { label: "FDACS", href: "https://www.fdacs.gov/Business-Services/Sellers-of-Travel" },
    cost: "$300 a year; bond up to $25,000 (premium about $250–$500 a year with good credit)",
    owner: "Founder with counsel",
    dependsOn: ["legal-entity", "counsel-review"],
    blocksLaunch: true,
    needsAuthorization: "A regulated application with a fee and a bond.",
  },
  {
    id: "membership-agreement",
    group: "legal_compliance",
    title: "Final membership agreement, terms and privacy policy",
    required: "Counsel-approved documents members accept before paying.",
    why: "No one is charged without an agreement they have read and accepted.",
    nextAction: "Turn the sales kit's agreement outline into counsel's final text.",
    cost: "Within counsel's review",
    owner: "Counsel",
    dependsOn: ["counsel-review"],
    blocksLaunch: true,
  },
  {
    id: "insurance",
    group: "legal_compliance",
    title: "Insurance",
    required: "General liability, professional liability and cyber cover.",
    why: "Partners ask for it; a missed booking or a data incident is otherwise uninsured.",
    nextAction: "Ask two brokers for quotes once the entity exists.",
    cost: "About $1,020–$2,410 a year for a small travel business (higher limits cost more)",
    owner: "Founder",
    dependsOn: ["legal-entity"],
    blocksLaunch: true,
  },
  {
    id: "business-tax-receipt",
    group: "legal_compliance",
    title: "Local business tax receipt",
    required: "Miami-Dade County and city business tax receipts for the business address.",
    why: "Required before taking fees from members locally (research/phase5/legal-review.md §1).",
    nextAction: "Apply online after formation.",
    cost: "Amount not published for this category — see research",
    owner: "Founder",
    dependsOn: ["legal-entity"],
    blocksLaunch: true,
  },

  // ── Supplier partnerships ────────────────────────────────────────────────
  {
    id: "host-agency",
    group: "supplier_partnerships",
    title: "Host agency accepted",
    required: "A signed host agreement with the chosen agency.",
    why: "Unlocks hotel programme benefits and commission on hotel stays.",
    nextAction: "After the intake conversations, take the best contract to counsel.",
    cost: "As agreed",
    owner: "Founder with counsel",
    dependsOn: ["hospitality-route", "legal-entity"],
    blocksLaunch: true,
    needsAuthorization: "Signing an agreement.",
  },
  {
    id: "transport-partner",
    group: "supplier_partnerships",
    title: "Chauffeured transport account",
    required: "A travel-agency account with Blacklane (primary) or Carey (secondary).",
    why: "Airport and evening transfers are the most frequent early request; Blacklane publishes 10% commission and free cancellation up to an hour before pickup.",
    nextAction: "Open the Blacklane agency account once authorized.",
    link: { label: "Integration register", href: "/command/partnerships/integrations" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["legal-entity"],
    blocksLaunch: false,
    needsAuthorization: "Opening the account accepts Blacklane's agency terms.",
  },
  {
    id: "aviation-partner",
    group: "supplier_partnerships",
    title: "Aviation referral partner",
    required:
      "A disclosed referral arrangement with a charter broker (Linear Air's partner programme is the primary candidate).",
    why: "Biluxr does not operate aircraft. A broker quotes, contracts and collects; the certificated operator flies.",
    nextAction:
      "Apply to the partner programme; no aviation subscription until the trigger in aviation-model.md is met.",
    cost: "$0 fixed; 5–8% published commission",
    owner: "Founder",
    dependsOn: ["counsel-review"],
    blocksLaunch: false,
    needsAuthorization: "Joining accepts the programme's terms.",
  },
  {
    id: "villa-partner",
    group: "supplier_partnerships",
    title: "Villa and residence partner",
    required: "A trade account with Le Collectionist (primary) or Rental Escapes (secondary).",
    why: "Villa stays are high value and repeat; a trade account gives access and commission.",
    nextAction: "Send the prepared introduction once its batch is authorized.",
    cost: "$0 to apply; commission not published",
    owner: "Founder",
    dependsOn: ["legal-entity"],
    blocksLaunch: false,
  },
  {
    id: "first-benefit",
    group: "supplier_partnerships",
    title: "First member benefit with evidence",
    required:
      "A benefit under a signed agreement, with the clause or written confirmation and redemption instructions.",
    why: "Members see benefits only when a partner has agreed to them in writing.",
    nextAction:
      "Record it in Partnerships → Benefits with its evidence; the database refuses it otherwise.",
    link: { label: "Benefits", href: "/command/partnerships/benefits" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["host-agency"],
    blocksLaunch: false,
  },

  // ── Technical integrations ───────────────────────────────────────────────
  {
    id: "production-database",
    group: "technical_integrations",
    title: "Production database",
    required:
      "A dedicated Biluxr Supabase project with every migration applied. None exists today.",
    why: "Real members, payments and partners need the production database with row-level security.",
    nextAction:
      "Create the project, apply supabase/migrations in order, and set the keys in hosting.",
    link: { label: "Supabase", href: "https://supabase.com/dashboard" },
    cost: "$25 a month (Pro) recommended for backups",
    owner: "Engineering",
    dependsOn: [],
    blocksLaunch: true,
    signal: "supabase",
  },
  {
    id: "service-role",
    group: "technical_integrations",
    title: "Server credentials",
    required: "SUPABASE_SERVICE_ROLE_KEY set on the server only.",
    why: "The payment webhook and sign-in checks run with it.",
    nextAction: "Add it to the hosting environment (never to the browser).",
    cost: "$0",
    owner: "Engineering",
    dependsOn: ["production-database"],
    blocksLaunch: true,
    signal: "supabase_service",
  },
  {
    id: "production-hosting",
    group: "technical_integrations",
    title: "Production hosting and domain",
    required: "A hosting project with BILUXR_ENV=production, the domain, and HTTPS.",
    why: "No Biluxr hosting project exists today. Production refuses demo data by design.",
    nextAction:
      "Create the project, connect the repository, set the environment, run scripts/preflight.mjs.",
    cost: "About $20 a month per seat",
    owner: "Engineering",
    dependsOn: ["production-database"],
    blocksLaunch: true,
  },
  {
    id: "email-delivery",
    group: "technical_integrations",
    title: "Email delivery",
    required: "Sign-in email from the Biluxr domain with SPF, DKIM and DMARC.",
    why: "Members sign in by email; mail from an unauthenticated domain lands in spam.",
    nextAction: "Configure the domain's records and the auth email sender.",
    cost: "$0–$20 a month",
    owner: "Engineering",
    dependsOn: ["production-hosting"],
    blocksLaunch: true,
  },
  {
    id: "payments-test",
    group: "technical_integrations",
    title: "Payment processor in test mode",
    required:
      "A Stripe account with test keys and the webhook secret; one hosted test checkout completed end to end.",
    why: "Proves invoice → hosted checkout → signed webhook → paid, without real money.",
    nextAction:
      "Set STRIPE_SECRET_KEY (sk_test_…) and STRIPE_WEBHOOK_SECRET; open a test invoice and pay with a test card.",
    link: { label: "Payments", href: "/command/payments" },
    cost: "$0; card fees about 2.9% + $0.30 per payment when live (ACH capped at $5)",
    owner: "Engineering",
    dependsOn: ["legal-entity"],
    blocksLaunch: true,
    signal: "stripe",
  },
  {
    id: "payments-live",
    group: "technical_integrations",
    title: "Authorize live payments",
    required:
      "The founder sets payments_live_authorized once the entity, bank, agreement, registration and counsel items are done.",
    why: "Live charges stay refused by the database until then.",
    nextAction: "Record the authorization only when every dependency is done.",
    cost: "$0",
    owner: "Founder",
    dependsOn: [
      "business-bank",
      "membership-agreement",
      "seller-of-travel",
      "payments-test",
      "founding-offer",
    ],
    blocksLaunch: true,
    needsAuthorization: "Activates real customer charges.",
  },
  {
    id: "backups-monitoring",
    group: "technical_integrations",
    title: "Backups, monitoring and a restore drill",
    required:
      "Daily database backups (Supabase Pro), error and uptime alerts to the founder, and one restore rehearsed into a scratch project.",
    why: "Member records and payment state must survive a mistake; a backup that has never been restored is a hope.",
    nextAction: "Follow docs/PRODUCTION.md §6 after the database exists.",
    cost: "Included in Supabase Pro; point-in-time recovery $100 a month is optional",
    owner: "Engineering",
    dependsOn: ["production-database", "production-hosting"],
    blocksLaunch: true,
  },
  {
    id: "agents-activation",
    group: "technical_integrations",
    title: "Enable the first agents (read-only)",
    required:
      "Turn on the agent workforce, register the Research analyst and Pipeline assistant with read and propose scopes, and issue their tokens.",
    why: "They can maintain opportunity records and prepare drafts; nothing they produce is sent or recorded as fact without a person.",
    nextAction: "Follow the activation package in docs/AGENT-WORKFORCE.md (Phase V section).",
    cost: "Within the AI cap",
    owner: "Founder",
    dependsOn: ["production-database"],
    blocksLaunch: false,
    needsAuthorization: "Enabling agents and issuing tokens grants system access.",
  },
  {
    id: "ai-key",
    group: "technical_integrations",
    title: "AI key and monthly cap",
    required:
      "ANTHROPIC_API_KEY and an approved monthly cap (ai_monthly_budget_usd; $50 by default).",
    why: "The concierge assistant drafts for staff review; without a key it falls back to manual work.",
    nextAction: "Create the key with a spend limit in the provider console and set the cap.",
    cost: "Usage-based; the cap bounds it",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: false,
    signal: "anthropic",
  },
  {
    id: "hotel-sandbox",
    group: "technical_integrations",
    title: "Hotel API sandbox (optional)",
    required: "A free Hotelbeds evaluation key (50 requests a day).",
    why: "Tests the hotel adapter end to end; earns nothing until commercial terms and certification.",
    nextAction: "Register only after counsel advises on merchant of record.",
    cost: "$0",
    owner: "Engineering",
    dependsOn: ["counsel-review"],
    blocksLaunch: false,
    needsAuthorization: "Registration accepts the API terms (Spanish law, Palma courts).",
  },

  // ── Commercial outreach ──────────────────────────────────────────────────
  {
    id: "batch-distribution",
    group: "commercial_outreach",
    title: "Authorize batch one · supplier inquiries (11)",
    required:
      "Eleven information requests: three host agencies, Blacklane, three aviation partners, two residence and two experience partners. None accepts terms or pays a fee.",
    why: "One operational route per launch category starts with these answers.",
    nextAction: "Review the batch, then authorize it with a note of exactly what is authorized.",
    link: { label: "Outreach batches", href: "/command/partnerships/outreach/batches" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["sender-identity", "approval-route"],
    blocksLaunch: false,
    needsAuthorization: "Sending external messages.",
  },
  {
    id: "batch-providers",
    group: "commercial_outreach",
    title: "Authorize batch one · ten direct providers",
    required:
      "Ten individually written proposals to South Florida hotels, a villa company, a restaurant group and a seaplane operator.",
    why: "Benefits and preferred access are negotiated property by property.",
    nextAction: "Review the ten; authorize them as one batch with a note.",
    link: { label: "Outreach batches", href: "/command/partnerships/outreach/batches" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["sender-identity", "approval-route"],
    blocksLaunch: false,
    needsAuthorization: "Sending external messages.",
  },
  {
    id: "batch-referrals",
    group: "commercial_outreach",
    title: "Authorize batch one · ten referral introductions",
    required:
      "Ten introductions: three residential developments, a waterfront brokerage, a family office, a yacht broker, a private aviation company, a chiefs-of-staff network, an automotive group and a private club.",
    why: "Referral relationships are the shortest path to the first founding members.",
    nextAction: "Review; send no referral compensation offer before counsel's review.",
    link: { label: "Outreach batches", href: "/command/partnerships/outreach/batches" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["sender-identity", "approval-route", "founding-offer"],
    blocksLaunch: false,
    needsAuthorization: "Sending external messages.",
  },

  // ── Membership launch ────────────────────────────────────────────────────
  {
    id: "sales-kit",
    group: "membership_launch",
    title: "Approve the sales kit",
    required:
      "Overview, proposal, consultation framework, invitation, agreement and onboarding, with the approved fee filled in.",
    why: "Every founding conversation uses the same truthful materials.",
    nextAction: "Review research/phase4/membership-sales-kit.md once the offer is approved.",
    cost: "$0",
    owner: "Founder",
    dependsOn: ["founding-offer", "membership-agreement"],
    blocksLaunch: true,
  },
  {
    id: "rehearsal",
    group: "membership_launch",
    title: "Founding-member rehearsal reviewed",
    required:
      "Read the simulated end-to-end run, including the five complications, and accept or list fixes.",
    why: "The first real member should not be the first full test.",
    nextAction: "Read docs/REHEARSAL.md.",
    cost: "$0",
    owner: "Founder",
    dependsOn: [],
    blocksLaunch: true,
  },
  {
    id: "first-prospects",
    group: "membership_launch",
    title: "First founding prospects",
    required:
      "Real people the founder will invite, recorded as applications or invitations — never the demo members.",
    why: "The first members come from the founder's network and referral partners.",
    nextAction: "Issue invitations from Command → Membership once the sales kit is approved.",
    link: { label: "Membership", href: "/command/membership" },
    cost: "$0",
    owner: "Founder",
    dependsOn: ["sales-kit"],
    blocksLaunch: false,
  },
  {
    id: "first-payment",
    group: "membership_launch",
    title: "First paying member",
    required:
      "A live invoice paid through hosted checkout and confirmed by the processor's webhook.",
    why: "The success standard for Phase IV.",
    nextAction: "Issue the invoice from Payments after live payments are authorized.",
    link: { label: "Payments", href: "/command/payments" },
    cost: "Processor fee on the payment",
    owner: "Founder",
    dependsOn: ["payments-live", "first-prospects"],
    blocksLaunch: false,
  },
];

export interface ActivationRecord {
  itemId: string;
  status: ActivationStatus;
  note: string | null;
  evidence: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface ActivationView extends ActivationItem {
  status: ActivationStatus;
  note: string | null;
  evidence: string | null;
  updatedAt: string | null;
  /** Dependencies not yet done (or marked not applicable). */
  waitingOn: string[];
}

const settled = (s: ActivationStatus) => s === "done" || s === "not_applicable";

export function activationView(
  records: readonly ActivationRecord[],
  items: readonly ActivationItem[] = ACTIVATION_ITEMS,
): ActivationView[] {
  const byId = new Map(records.map((r) => [r.itemId, r]));
  const statusOf = (id: string) => byId.get(id)?.status ?? "not_started";
  return items.map((item) => {
    const r = byId.get(item.id);
    return {
      ...item,
      status: statusOf(item.id),
      note: r?.note ?? null,
      evidence: r?.evidence ?? null,
      updatedAt: r?.updatedAt ?? null,
      waitingOn: item.dependsOn.filter((d) => !settled(statusOf(d))),
    };
  });
}

export interface ActivationSummary {
  total: number;
  done: number;
  launchBlockers: number;
  /** Items whose dependencies are settled and that are not yet settled, launch blockers first. */
  actionable: ActivationView[];
}

export function activationSummary(view: readonly ActivationView[]): ActivationSummary {
  const open = view.filter((v) => !settled(v.status));
  return {
    total: view.length,
    done: view.filter((v) => v.status === "done").length,
    launchBlockers: open.filter((v) => v.blocksLaunch).length,
    actionable: open
      .filter((v) => v.waitingOn.length === 0)
      .sort((a, b) => Number(b.blocksLaunch) - Number(a.blocksLaunch)),
  };
}

/**
 * The founder's sequence: a topological order of the items (dependencies
 * first), launch blockers ahead of the rest at each step. Throws on a cycle.
 */
export function founderSequence(
  items: readonly ActivationItem[] = ACTIVATION_ITEMS,
): ActivationItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const out: ActivationItem[] = [];
  const placed = new Set<string>();
  const remaining = [...items];
  while (remaining.length) {
    const ready = remaining
      .filter((i) => i.dependsOn.every((d) => placed.has(d) || !byId.has(d)))
      .sort((a, b) => Number(b.blocksLaunch) - Number(a.blocksLaunch));
    if (!ready.length)
      throw new Error(
        `activation dependencies form a cycle: ${remaining.map((r) => r.id).join(", ")}`,
      );
    const next = ready[0]!;
    out.push(next);
    placed.add(next.id);
    remaining.splice(remaining.indexOf(next), 1);
  }
  return out;
}
