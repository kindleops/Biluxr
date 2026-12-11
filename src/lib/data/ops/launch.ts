import type { ActivationRecord, ActivationStatus } from "@/lib/launch/activation";
import type { OutreachQueue, PreparedDraft } from "@/lib/outreach/prepared";
import type { OutreachStatus, SenderIdentity, UUID } from "@/lib/domain/types";

/**
 * Phase IV commercial activation: the Founder Activation Desk, outreach
 * batches the founder authorizes, test-mode payments and the AI budget. The
 * database enforces every rule (migrations 20261213000100–500); the demo store
 * mirrors them.
 */

export type BatchStatus = "assembling" | "ready" | "authorized" | "closed";

export interface OutreachBatch {
  id: UUID;
  name: string;
  purpose: string | null;
  status: BatchStatus;
  authorizedByName: string | null;
  authorizedAt: string | null;
  authorizationNote: string | null;
  authorizedCount: number | null;
  createdAt: string;
  counts: Record<OutreachStatus, number>;
}

export interface BatchMessage {
  id: UUID;
  prospectId: UUID;
  organization: string;
  queue: OutreachQueue | null;
  rank: number | null;
  recipientEmail: string | null;
  recipientChannel: string | null;
  subject: string;
  body: string;
  objective: string | null;
  researchSummary: string | null;
  followUpPlan: string | null;
  ownerLabel: string | null;
  status: OutreachStatus;
  sender: SenderIdentity | null;
  createdBy: UUID | null;
  createdByName: string | null;
  approvedByName: string | null;
  sentAt: string | null;
  cancelledReason: string | null;
  suppressed: string | null;
  brief: Record<string, unknown>;
}

export interface ImportResult {
  batchId: UUID;
  imported: number;
  skipped: { organization: string; reason: string }[];
}

export type InvoiceKind = "initiation" | "annual" | "service_fee";
export type InvoiceStatus = "draft" | "open" | "paid" | "partially_refunded" | "refunded" | "void";

export interface Invoice {
  id: UUID;
  memberId: UUID;
  memberName: string | null;
  kind: InvoiceKind;
  description: string;
  requestId: UUID | null;
  amountMinor: number;
  currency: string;
  status: InvoiceStatus;
  processor: "stripe" | "bank_transfer";
  mode: "test" | "live";
  checkoutSessionId: string | null;
  paymentReference: string | null;
  refundedMinor: number;
  dueOn: string | null;
  issuedAt: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface InvoiceInput {
  memberId: UUID;
  kind: InvoiceKind;
  description: string;
  requestId?: UUID | null;
  amountMinor: number;
  currency: string;
  processor: "stripe" | "bank_transfer";
  dueOn?: string | null;
}

export type InvoiceMove =
  | { to: "open" }
  | { to: "void" }
  | { to: "paid"; reference: string }
  | { to: "refunded" }
  | { to: "partially_refunded"; refundedMinor: number };

export interface ReconciliationRow {
  month: string;
  source: "membership_fee" | "supplier_commission";
  mode: "test" | "live";
  currency: string;
  collectedMinor: number;
  items: number;
}

export interface AiBudget {
  spentMicros: number;
  capMicros: number;
  calls: number;
}

export type AiOutcome = "ok" | "error" | "refused_budget" | "refused_rate" | "reserved" | "expired";

export interface AiUsageEntry {
  feature: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costMicros: number;
  outcome: AiOutcome;
}

/**
 * Monthly AI spend. A call reserves its worst-case cost atomically before it
 * is made (null = refused, already recorded) and settles to the real cost.
 */
export interface AiLedgerRepository {
  budget(): Promise<AiBudget>;
  reserve(feature: string, model: string, worstMicros: number): Promise<number | null>;
  settle(
    reservation: number,
    entry: Omit<AiUsageEntry, "feature" | "outcome"> & { outcome: "ok" | "error" },
  ): Promise<void>;
}

export interface LaunchOpsRepository {
  activation(): Promise<ActivationRecord[]>;
  /** Founder (administrator) only; "done" needs evidence. */
  setActivation(
    itemId: string,
    status: ActivationStatus,
    note: string | null,
    evidence: string | null,
  ): Promise<void>;

  batches(): Promise<OutreachBatch[]>;
  batch(id: UUID): Promise<{ batch: OutreachBatch; messages: BatchMessage[] }>;
  senders(): Promise<SenderIdentity[]>;
  /** Imports prepared drafts as a new batch of drafts. Sends nothing. */
  importBatch(name: string, purpose: string, drafts: PreparedDraft[]): Promise<ImportResult>;
  assignBatchSender(batchId: UUID, senderId: UUID): Promise<number>;
  setBatchStatus(batchId: UUID, status: BatchStatus, note?: string | null): Promise<void>;

  invoices(): Promise<Invoice[]>;
  createInvoice(input: InvoiceInput): Promise<UUID>;
  moveInvoice(id: UUID, move: InvoiceMove): Promise<void>;
  attachCheckout(id: UUID, checkoutSessionId: string): Promise<void>;
  reconciliation(): Promise<ReconciliationRow[]>;
  liveAuthorized(): Promise<boolean>;

  aiBudget(): Promise<AiBudget>;
}

export interface MemberCredentialCode {
  id: UUID;
  benefitTitle: string | null;
  shareName: boolean;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface CredentialCheck {
  valid: boolean;
  outcome:
    | "valid"
    | "expired"
    | "used"
    | "revoked"
    | "not_found"
    | "wrong_partner"
    | "inactive"
    | "rate_limited";
  designation: string | null;
  memberSince: number | null;
  benefitTitle: string | null;
  benefitRestrictions: string | null;
  memberName: string | null;
}

export interface MemberCredentialRepository {
  codes(): Promise<MemberCredentialCode[]>;
  issue(benefitId: UUID | null, shareName: boolean): Promise<{ code: string; expiresAt: string }>;
  revoke(id: UUID): Promise<void>;
  invoices(): Promise<Invoice[]>;
}

export interface PartnerCredentialRepository {
  redeem(code: string): Promise<CredentialCheck>;
  recent(): Promise<{ outcome: CredentialCheck["outcome"]; at: string }[]>;
}

export const CREDENTIAL_OUTCOME_LABEL: Record<CredentialCheck["outcome"], string> = {
  valid: "Valid — current member",
  expired: "Expired — ask the member for a new code",
  used: "Already used",
  revoked: "Cancelled by the member",
  not_found: "Not recognised",
  wrong_partner: "Issued for another partner",
  inactive: "Membership not current",
  rate_limited: "Too many checks — try again later",
};
