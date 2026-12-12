/**
 * The operating scorecard (Phase VII §15). Pure: every figure is computed
 * from records passed in, never from plans or simulations, and a measure with
 * no record type says so instead of showing a zero that looks like a result.
 * Hypothetical revenue never appears here; collected and recognized revenue
 * are separate lines.
 */
import type { ActivationView } from "./activation";

export interface ScoreRow {
  label: string;
  /** A count or amount from records, or null when no record type exists yet. */
  value: number | string | null;
  /** Where the figure comes from, or how to start recording it. */
  source: string;
}

export interface ScorecardInputs {
  outreach: { status: string; purpose: string; sentEvidence?: string | null }[];
  prospects: { stage: string; kind: string; signedAgreement: boolean }[];
  agreements: { status: string }[];
  benefits: { status: string }[];
  introductions: { status: string }[];
  applications: { status: string }[];
  /** Contact-form inquiries (membership, consultation, introduction, partnership…). */
  inquiries: { topic: string }[];
  /** Invoices; only live, paid ones count as revenue. */
  invoices: {
    kind: string;
    status: string;
    mode: "test" | "live";
    amountMinor: number;
    refundedMinor: number;
    paidAt: string | null;
  }[];
  requests: { status: string }[];
  activation: readonly ActivationView[];
  aiSpentMicros: number | null;
  aiModelCalls: number | null;
  agentsEnabled: boolean | null;
  integrations: { key: string; configured: boolean }[];
  /** Planning figure from the labour model; labelled as such. */
  founderCapacity: number;
  now: Date;
}

const usd = (minor: number) =>
  `$${(minor / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const done = (v: readonly ActivationView[], id: string) =>
  v.find((i) => i.id === id)?.status === "done";

const DISCUSSION = new Set([
  "discussion",
  "negotiation",
  "vetting",
  "agreement",
  "integration",
  "active",
]);
const CONVERSED = new Set(["introduction_scheduled", "conversation", "approved", "waitlisted"]);

export function operatingScorecard(x: ScorecardInputs) {
  const sent = x.outreach.filter((m) => m.status === "sent");
  const livePaid = x.invoices.filter(
    (i) => i.mode === "live" && ["paid", "partially_refunded", "refunded"].includes(i.status),
  );
  const collectedMinor = livePaid.reduce((s, i) => s + i.amountMinor - i.refundedMinor, 0);
  // Membership fees are earned over the year of service; a service fee when paid.
  const recognizedMinor = Math.round(
    livePaid.reduce((s, i) => {
      const net = i.amountMinor - i.refundedMinor;
      if (i.kind === "service_fee" || !i.paidAt) return s + (i.paidAt ? net : 0);
      const days = (x.now.getTime() - Date.parse(i.paidAt)) / 86_400_000;
      return s + net * Math.min(1, Math.max(0, days / 365));
    }, 0),
  );
  const payingMembers = livePaid.filter(
    (i) => i.kind === "annual" || i.kind === "initiation",
  ).length;
  const legalIds = ["legal-entity", "counsel-review", "seller-of-travel", "membership-agreement"];
  const prodIds = [
    "production-database",
    "service-role",
    "production-hosting",
    "email-delivery",
    "backups-monitoring",
  ];

  return {
    supply: [
      {
        label: "Commercial inquiries submitted",
        value: sent.filter((m) => m.purpose !== "follow_up").length,
        source: `Outreach recorded as sent (${sent.filter((m) => m.sentEvidence).length} with send evidence)`,
      },
      {
        label: "Inbound partnership inquiries",
        value: x.inquiries.filter((i) => i.topic === "partnership").length,
        source: "Contact form, topic partnership (Command → Applications)",
      },
      {
        label: "Actual responses",
        value: null,
        source: "Not a record type: log each reply as an interaction on the relationship",
      },
      {
        label: "Discussions",
        value: x.prospects.filter((p) => DISCUSSION.has(p.stage)).length,
        source: "Relationships at discussion or later",
      },
      {
        label: "Agreements under negotiation",
        value: x.agreements.filter((a) =>
          ["draft", "legal_review", "ready_for_signature"].includes(a.status),
        ).length,
        source: "Agreement records before signature",
      },
      {
        label: "Signed relationships",
        value: x.agreements.filter((a) => a.status === "signed").length,
        source: "Agreements recorded as signed, with the signed copy",
      },
      {
        label: "Verified member benefits",
        value: x.benefits.filter((b) => b.status === "active").length,
        source: "Benefits active with written evidence (the database refuses them otherwise)",
      },
    ] satisfies ScoreRow[],
    demand: [
      {
        label: "Qualified introductions",
        value: x.introductions.filter((i) => i.status !== "declined" && i.status !== "withdrawn")
          .length,
        source: "Referral introductions recorded on receipt",
      },
      {
        label: "Membership consultations",
        value: x.applications.filter((a) => CONVERSED.has(a.status)).length,
        source: "Applications that reached a founder conversation",
      },
      {
        label: "Expressions of interest",
        value:
          x.applications.length +
          x.inquiries.filter((i) =>
            ["membership", "consultation", "introduction"].includes(i.topic),
          ).length,
        source:
          "Applications, plus contact-form inquiries about membership, a founder conversation or an introduction",
      },
      {
        label: "Willingness-to-pay evidence",
        value: null,
        source:
          "Recorded as a note on each application after the consultation; not counted automatically",
      },
      {
        label: "Approved offers",
        value: done(x.activation, "founding-offer") ? 1 : 0,
        source: "Activation Desk: founding offer recorded as done",
      },
      {
        label: "Paying members",
        value: payingMembers,
        source: "Live membership invoices confirmed paid by the processor's webhook",
      },
    ] satisfies ScoreRow[],
    operations: [
      {
        label: "Production readiness",
        value: `${prodIds.filter((id) => done(x.activation, id)).length} of ${prodIds.length}`,
        source: "Activation Desk production items done; npm run preflight is the check",
      },
      {
        label: "AI verification",
        value:
          x.aiModelCalls == null
            ? "Unreadable"
            : x.integrations.find((i) => i.key === "anthropic")?.configured
              ? `${x.aiModelCalls} model calls this month`
              : "No model configured",
        source: "AI ledger; the benchmark result is in docs/PHASE-VII.md",
      },
      {
        label: "Workforce activation",
        value: x.agentsEnabled == null ? "Unreadable" : x.agentsEnabled ? "Enabled" : "Not enabled",
        source:
          "Agent workforce setting; AGNTEI runs on the founder's machine and reports nothing here",
      },
      {
        label: "Legal readiness",
        value: `${legalIds.filter((id) => done(x.activation, id)).length} of ${legalIds.length}`,
        source: "Entity, counsel, Seller of Travel, membership agreement (Activation Desk)",
      },
      {
        label: "Insurance",
        value: done(x.activation, "insurance") ? "Bound" : "Not bound",
        source: "Activation Desk: insurance",
      },
      {
        label: "Service capacity",
        value: `About ${x.founderCapacity} Founding members (founder alone, planning hours)`,
        source: "Labour model; a plan, not a measurement",
      },
      {
        label: "Fulfilled requests",
        value: x.requests.filter((r) => r.status === "completed").length,
        source: "Requests in the completed state",
      },
    ] satisfies ScoreRow[],
    economics: [
      {
        label: "Actual cash spent",
        value: null,
        source: "No expense ledger: record each payment as evidence on its Activation Desk item",
      },
      {
        label: "Committed expenses",
        value: null,
        source: "None authorized on the Activation Desk",
      },
      {
        label: "Revenue collected",
        value: usd(collectedMinor),
        source: "Live invoices paid, less refunds",
      },
      {
        label: "Recognized revenue",
        value: usd(recognizedMinor),
        source:
          "Membership fees earned day by day over the year of service; collected is not the same as recognized",
      },
      {
        label: "Commercial pipeline",
        value: `${x.prospects.filter((p) => p.stage === "contacted" || DISCUSSION.has(p.stage)).length} relationships contacted or in discussion`,
        source:
          "Relationship stages; no revenue is attached to a relationship without a signed agreement",
      },
      {
        label: "Service costs",
        value:
          x.aiSpentMicros == null
            ? "Unreadable"
            : `$${(x.aiSpentMicros / 1_000_000).toFixed(2)} AI this month`,
        source: "AI ledger; supplier and staff costs start with the first request",
      },
    ] satisfies ScoreRow[],
  };
}
