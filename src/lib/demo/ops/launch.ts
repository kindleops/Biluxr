import "server-only";
import { findInRegistry } from "@/lib/outreach/registry";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type {
  AiBudget,
  AiLedgerRepository,
  AiUsageEntry,
  BatchMessage,
  BatchStatus,
  CredentialCheck,
  ImportResult,
  Invoice,
  InvoiceInput,
  InvoiceMove,
  LaunchOpsRepository,
  MemberCredentialCode,
  MemberCredentialRepository,
  OutreachBatch,
  PartnerCredentialRepository,
  ReconciliationRow,
} from "@/lib/data/ops/launch";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import { STAFF_ROLES, type OutreachStatus, type UUID } from "@/lib/domain/types";
import type { ActivationRecord, ActivationStatus } from "@/lib/launch/activation";
import { OPT_OUT_PATTERN } from "@/lib/outreach/compliance";
import {
  draftBrief,
  followUpPlan,
  researchSummary,
  type PreparedDraft,
} from "@/lib/outreach/prepared";
import { demoStore, summary } from "../repository";

/**
 * Demo mirror of the Phase IV rules. Lives beside the main store and is
 * cleared with it. Every invoice here is test mode; nothing is charged.
 */

interface BatchRecord {
  id: UUID;
  name: string;
  purpose: string | null;
  status: BatchStatus;
  authorizedBy: UUID | null;
  authorizedAt: string | null;
  authorizationNote: string | null;
  messageCount: number | null;
  createdAt: string;
}

interface CodeRecord {
  id: UUID;
  memberId: UUID;
  hash: string;
  benefitId: UUID | null;
  providerId: UUID | null;
  shareName: boolean;
  expiresAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

interface LaunchState {
  activation: Map<string, ActivationRecord>;
  batches: BatchRecord[];
  invoices: Omit<Invoice, "memberName">[];
  codes: CodeRecord[];
  verifications: {
    providerId: UUID;
    codeId: UUID | null;
    outcome: CredentialCheck["outcome"];
    at: string;
  }[];
}

const g = globalThis as unknown as { __biluxrDemoLaunch?: LaunchState };
export const launchState = (): LaunchState =>
  (g.__biluxrDemoLaunch ??= {
    activation: new Map(),
    batches: [],
    invoices: [],
    codes: [],
    verifications: [],
  });

const nowIso = () => new Date().toISOString();
const hash = (code: string) => createHash("sha256").update(code.trim().toUpperCase()).digest("hex");

export function demoBatchStatus(id: UUID | null | undefined): BatchStatus | null {
  return id ? (launchState().batches.find((b) => b.id === id)?.status ?? null) : null;
}

/** Batch rules for a message moving to approved or sent (called from the outreach demo). */
export function checkBatchRules(
  m: { batchId?: UUID | null; subject: string; body: string },
  to: "approved" | "sent",
  globallyAuthorized: boolean,
) {
  if (to === "approved") {
    if (/\{\{/.test(m.subject) || /\{\{/.test(m.body))
      throw new DomainError("Resolve the sender placeholders before approving.");
    if (m.batchId && !OPT_OUT_PATTERN.test(m.body))
      throw new DomainError("A message in a batch needs an opt-out line.");
  } else if (!globallyAuthorized && demoBatchStatus(m.batchId) !== "authorized") {
    throw new DomainError("Outreach has not been authorized by the founder.");
  }
}

function nameOf(id: UUID | null): string | null {
  const p = id ? demoStore().profiles.find((x) => x.id === id) : null;
  return p ? summary(p).name : null;
}

export class DemoLaunchOps implements LaunchOpsRepository {
  private s = demoStore();
  private role: string;

  constructor(private viewerId: UUID) {
    const me = this.s.profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
    this.role = me.role;
  }

  private get isAdmin() {
    return this.role === "admin";
  }

  async activation() {
    return [...launchState().activation.values()];
  }

  async setActivation(
    itemId: string,
    status: ActivationStatus,
    note: string | null,
    evidence: string | null,
  ) {
    if (!this.isAdmin) throw new ForbiddenError("Only the founder records activation progress.");
    if (!/^[a-z0-9][a-z0-9-]{1,80}$/.test(itemId)) throw new DomainError("Unknown item.");
    if (status === "done" && !evidence?.trim())
      throw new DomainError("Done is a claim about the real world: record the evidence.");
    launchState().activation.set(itemId, {
      itemId,
      status,
      note: note?.trim() || null,
      evidence: evidence?.trim() || null,
      updatedAt: nowIso(),
      updatedBy: nameOf(this.viewerId),
    });
  }

  private messagesOf(batchId: UUID) {
    return this.s.outreach.filter((m) => m.batchId === batchId);
  }

  private toBatch(b: BatchRecord): OutreachBatch {
    const counts: Record<OutreachStatus, number> = { draft: 0, approved: 0, sent: 0, cancelled: 0 };
    for (const m of this.messagesOf(b.id)) counts[m.status]++;
    return {
      id: b.id,
      name: b.name,
      purpose: b.purpose,
      status: b.status,
      authorizedByName: nameOf(b.authorizedBy),
      authorizedAt: b.authorizedAt,
      authorizationNote: b.authorizationNote,
      authorizedCount: b.messageCount,
      createdAt: b.createdAt,
      counts,
    };
  }

  private suppressed(prospectId: UUID, email: string | null) {
    const org = this.s.prospects.find((p) => p.id === prospectId)?.organization.toLowerCase();
    const e = email?.toLowerCase() ?? null;
    return (
      this.s.suppressions.find(
        (x) =>
          (x.kind === "email" && e && x.value.toLowerCase() === e) ||
          (x.kind === "domain" && e && x.value.toLowerCase() === e.split("@")[1]) ||
          (x.kind === "organization" && x.value.toLowerCase() === org),
      )?.reason ?? null
    );
  }

  async batches() {
    return launchState()
      .batches.slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => this.toBatch(b));
  }

  async batch(id: UUID) {
    const b = launchState().batches.find((x) => x.id === id);
    if (!b) throw new NotFoundError("Batch not found");
    const messages: BatchMessage[] = this.messagesOf(id)
      .slice()
      .sort((a, b2) => (a.rank ?? 999) - (b2.rank ?? 999))
      .map((m) => ({
        id: m.id,
        prospectId: m.prospectId,
        organization:
          this.s.prospects.find((p) => p.id === m.prospectId)?.organization ?? "Unknown",
        queue: m.queue ?? null,
        rank: m.rank ?? null,
        recipientEmail: m.recipientEmail,
        recipientChannel: m.recipientChannel,
        subject: m.subject,
        body: m.body,
        objective: m.objective ?? null,
        researchSummary: m.researchSummary ?? null,
        followUpPlan: m.followUpPlan ?? null,
        ownerLabel: m.ownerLabel ?? null,
        status: m.status,
        sender: this.s.senders.find((x) => x.id === m.senderId) ?? null,
        createdBy: m.createdBy,
        createdByName: nameOf(m.createdBy),
        approvedByName: nameOf(m.approvedBy),
        sentAt: m.sentAt,
        cancelledReason: m.cancelledReason,
        suppressed: this.suppressed(m.prospectId, m.recipientEmail),
        brief: m.brief ?? {},
      }));
    return { batch: this.toBatch(b), messages };
  }

  async senders() {
    return this.s.senders;
  }

  async importBatch(name: string, purpose: string, drafts: PreparedDraft[]): Promise<ImportResult> {
    const st = launchState();
    if (st.batches.some((b) => b.name.toLowerCase() === name.trim().toLowerCase()))
      throw new DomainError("A batch with that name already exists.");
    const batch: BatchRecord = {
      id: randomUUID(),
      name: name.trim(),
      purpose: purpose.trim() || null,
      status: "assembling",
      authorizedBy: null,
      authorizedAt: null,
      authorizationNote: null,
      messageCount: null,
      createdAt: nowIso(),
    };
    st.batches.push(batch);
    const skipped: ImportResult["skipped"] = [];
    let imported = 0;
    for (const d of drafts) {
      let p = findInRegistry(this.s.prospects, d);
      if (p && !p.researchRef) p.researchRef = d.prospectRef;
      if (!p) {
        p = {
          ...structuredClone(this.s.prospects[0]!),
          id: randomUUID(),
          organization: d.organization,
          stage: "discovered",
          kind: d.kind,
          tier: null,
          division: null,
          providerId: null,
          agreementReference: null,
          signedAt: null,
          activatedAt: null,
          contactEmail: d.recipientEmail,
          contactName: null,
          contactRole: d.decisionMakerRole,
          contactPhone: null,
          valueHypothesis: d.whySelected.slice(0, 2000),
          nextStep: null,
          nextStepDue: null,
          declinedReason: null,
          pausedReason: null,
          inactiveReason: null,
          terminatedReason: null,
          researchRef: d.prospectRef,
          ownerId: null,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        this.s.prospects.push(p);
      }
      if (
        this.s.outreach.some(
          (m) => m.prospectId === p.id && (m.status === "draft" || m.status === "approved"),
        )
      ) {
        skipped.push({ organization: d.organization, reason: "already has an open message" });
        continue;
      }
      if (
        this.s.outreach.some(
          (m) => m.prospectId === p.id && m.purpose === "introduction" && m.status === "sent",
        )
      ) {
        skipped.push({ organization: d.organization, reason: "already received an introduction" });
        continue;
      }
      this.s.outreach.push({
        id: randomUUID(),
        prospectId: p.id,
        draftId: null,
        purpose: "introduction",
        senderId: null,
        recipientEmail: d.recipientEmail,
        recipientChannel: d.recipientEmail ? null : d.recipientChannel,
        subject: d.subject,
        body: d.body,
        status: "draft",
        approvedBy: null,
        approvedAt: null,
        sentAt: null,
        sentBy: null,
        followUpDue: null,
        cancelledReason: null,
        createdBy: this.viewerId,
        createdAt: nowIso(),
        batchId: batch.id,
        queue: d.queue,
        objective: d.objective.slice(0, 1000),
        researchSummary: researchSummary(d),
        followUpPlan: followUpPlan(d),
        ownerLabel: d.owner,
        rank: d.rank,
        brief: draftBrief(d),
      });
      imported++;
    }
    return { batchId: batch.id, imported, skipped };
  }

  async assignBatchSender(batchId: UUID, senderId: UUID) {
    const b = launchState().batches.find((x) => x.id === batchId);
    if (!b) throw new NotFoundError("Batch not found");
    if (b.status !== "assembling")
      throw new DomainError("A sender is assigned while the batch is being assembled.");
    const s = this.s.senders.find((x) => x.id === senderId);
    if (!s || s.status !== "approved") throw new DomainError("Choose an approved sender identity.");
    let n = 0;
    for (const m of this.messagesOf(batchId)) {
      if (m.status !== "draft") continue;
      const fill = (t: string) =>
        t
          .replaceAll("{{sender_name}}", s.displayName)
          .replaceAll("{{sender_title}}", s.title ?? "Biluxr")
          // No address: the placeholder stays and approval is refused.
          .replaceAll(
            "{{sender_postal_address}}",
            s.postalAddress?.trim() || "{{sender_postal_address}}",
          );
      m.senderId = s.id;
      m.subject = fill(m.subject);
      m.body = fill(m.body);
      n++;
    }
    return n;
  }

  async setBatchStatus(batchId: UUID, status: BatchStatus, note?: string | null) {
    const b = launchState().batches.find((x) => x.id === batchId);
    if (!b) throw new NotFoundError("Batch not found");
    const ok =
      (b.status === "assembling" && status === "ready") ||
      (b.status === "ready" && (status === "assembling" || status === "authorized")) ||
      (b.status === "authorized" && status === "closed") ||
      ((b.status === "assembling" || b.status === "ready") && status === "closed");
    if (!ok) throw new DomainError(`A batch cannot move from ${b.status} to ${status}.`);
    const live = this.messagesOf(batchId).filter((m) => m.status !== "cancelled");
    const unapproved = live.filter((m) => m.status !== "approved").length;
    if (status === "ready") {
      if (!live.length) throw new DomainError("A batch needs at least one message.");
      if (unapproved)
        throw new DomainError(`${unapproved} message(s) still need a second person's approval.`);
    }
    if (status === "authorized") {
      if (!this.isAdmin)
        throw new ForbiddenError(
          "Only the founder (an administrator) authorizes an outreach batch.",
        );
      if (!note?.trim())
        throw new DomainError("Authorizing a batch needs a note of what is authorized.");
      if (unapproved || !live.length)
        throw new DomainError("Every message in the batch must be approved first.");
      const blocked = live
        .filter((m) => {
          const s = this.s.senders.find((x) => x.id === m.senderId);
          return s?.status !== "approved" || this.suppressed(m.prospectId, m.recipientEmail);
        })
        .map((m) => this.s.prospects.find((p) => p.id === m.prospectId)?.organization);
      if (blocked.length)
        throw new DomainError(
          `Not authorizable — sender revoked or recipient suppressed: ${blocked.join(", ")}`,
        );
      b.authorizedBy = this.viewerId;
      b.authorizedAt = nowIso();
      b.authorizationNote = note.trim();
      b.messageCount = live.length;
    }
    b.status = status;
  }

  async invoices(): Promise<Invoice[]> {
    return launchState()
      .invoices.slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((i) => ({ ...i, memberName: nameOf(i.memberId) }));
  }

  async createInvoice(input: InvoiceInput) {
    if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0)
      throw new DomainError("Enter an amount greater than zero.");
    if (input.kind === "service_fee" && !input.requestId)
      throw new DomainError("A service fee belongs to a request.");
    if (!this.s.profiles.some((p) => p.id === input.memberId))
      throw new NotFoundError("Member not found");
    const id = randomUUID();
    launchState().invoices.push({
      id,
      memberId: input.memberId,
      kind: input.kind,
      description: input.description,
      requestId: input.requestId ?? null,
      amountMinor: input.amountMinor,
      currency: input.currency,
      status: "draft",
      processor: input.processor,
      mode: "test",
      checkoutSessionId: null,
      paymentReference: null,
      refundedMinor: 0,
      dueOn: input.dueOn ?? null,
      issuedAt: null,
      paidAt: null,
      createdAt: nowIso(),
    });
    return id;
  }

  async moveInvoice(id: UUID, move: InvoiceMove) {
    const inv = launchState().invoices.find((x) => x.id === id);
    if (!inv) throw new NotFoundError("Invoice not found");
    const from = inv.status;
    const allowed: Record<string, string[]> = {
      draft: ["open", "void"],
      open: ["paid", "void"],
      paid: ["partially_refunded", "refunded"],
      partially_refunded: ["refunded"],
    };
    if (!allowed[from]?.includes(move.to))
      throw new DomainError(`An invoice cannot move from ${from} to ${move.to}.`);
    if (move.to === "paid") {
      if (inv.processor !== "bank_transfer" || !this.isAdmin)
        throw new ForbiddenError("A card payment is confirmed only by the processor.");
      if (!move.reference.trim())
        throw new DomainError("A paid invoice needs the payment reference.");
      inv.paymentReference = move.reference.trim();
      inv.paidAt = nowIso();
    }
    if (
      (move.to === "refunded" || move.to === "partially_refunded" || move.to === "void") &&
      !this.isAdmin
    )
      throw new ForbiddenError("Refunds and voids are recorded by an administrator.");
    if (move.to === "partially_refunded") {
      if (move.refundedMinor <= 0 || move.refundedMinor >= inv.amountMinor)
        throw new DomainError("A partial refund is more than nothing and less than the whole.");
      inv.refundedMinor = move.refundedMinor;
    }
    if (move.to === "refunded") inv.refundedMinor = inv.amountMinor;
    if (move.to === "open") inv.issuedAt = nowIso();
    inv.status = move.to;
  }

  async attachCheckout(id: UUID, checkoutSessionId: string) {
    const inv = launchState().invoices.find((x) => x.id === id);
    if (!inv) throw new NotFoundError("Invoice not found");
    if (inv.status !== "open") throw new DomainError("Only an open invoice can be paid.");
    inv.checkoutSessionId = checkoutSessionId;
  }

  async reconciliation(): Promise<ReconciliationRow[]> {
    const rows = new Map<string, ReconciliationRow>();
    for (const i of launchState().invoices) {
      if (!i.paidAt || !["paid", "partially_refunded", "refunded"].includes(i.status)) continue;
      const month = `${i.paidAt.slice(0, 7)}-01`;
      const key = `${month}|${i.mode}|${i.currency}`;
      const r = rows.get(key) ?? {
        month,
        source: "membership_fee",
        mode: i.mode,
        currency: i.currency,
        collectedMinor: 0,
        items: 0,
      };
      r.collectedMinor += i.amountMinor - i.refundedMinor;
      r.items++;
      rows.set(key, r);
    }
    return [...rows.values()];
  }

  async liveAuthorized() {
    return false;
  }

  async aiBudget(): Promise<AiBudget> {
    return new DemoAiLedger().budget();
  }
}

export class DemoMemberCredentials implements MemberCredentialRepository {
  private s = demoStore();
  constructor(private viewerId: UUID) {}

  async codes(): Promise<MemberCredentialCode[]> {
    return launchState()
      .codes.filter((c) => c.memberId === this.viewerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((c) => ({
        id: c.id,
        benefitTitle: this.s.benefits.find((b) => b.id === c.benefitId)?.title ?? null,
        shareName: c.shareName,
        expiresAt: c.expiresAt,
        usedAt: c.usedAt,
        revokedAt: c.revokedAt,
        createdAt: c.createdAt,
      }));
  }

  async issue(benefitId: UUID | null, shareName: boolean) {
    const active = this.s.memberships.some(
      (m) => m.memberId === this.viewerId && m.status === "active",
    );
    if (!active) throw new ForbiddenError("An active membership is needed.");
    const now = Date.now();
    const live = launchState().codes.filter(
      (c) =>
        c.memberId === this.viewerId && !c.usedAt && !c.revokedAt && Date.parse(c.expiresAt) > now,
    );
    if (live.length >= 3)
      throw new DomainError("You already have three codes waiting; use or cancel one first.");
    let providerId: UUID | null = null;
    if (benefitId) {
      const b = this.s.benefits.find((x) => x.id === benefitId && x.status === "active");
      if (!b) throw new DomainError("That benefit is not available to you.");
      providerId = this.s.prospects.find((p) => p.id === b.prospectId)?.providerId ?? null;
    }
    const hex = randomBytes(5).toString("hex").toUpperCase();
    const code = `BXV-${hex.slice(0, 5)}-${hex.slice(5)}`;
    const expiresAt = new Date(now + 10 * 60_000).toISOString();
    launchState().codes.push({
      id: randomUUID(),
      memberId: this.viewerId,
      hash: hash(code),
      benefitId,
      providerId,
      shareName,
      expiresAt,
      usedAt: null,
      revokedAt: null,
      createdAt: nowIso(),
    });
    return { code, expiresAt };
  }

  async revoke(id: UUID) {
    const c = launchState().codes.find((x) => x.id === id && x.memberId === this.viewerId);
    if (c && !c.usedAt && !c.revokedAt) c.revokedAt = nowIso();
  }

  async invoices(): Promise<Invoice[]> {
    return launchState()
      .invoices.filter((i) => i.memberId === this.viewerId && i.status !== "draft")
      .map((i) => ({ ...i, memberName: null }));
  }
}

export class DemoPartnerCredentials implements PartnerCredentialRepository {
  private s = demoStore();
  private providerId: UUID;

  constructor(viewerId: UUID) {
    const link = this.s.providerUsers.find((u) => u.userId === viewerId && !u.revokedAt);
    if (!link) throw new ForbiddenError("Only a signed-in partner can redeem a code.");
    this.providerId = link.providerId;
  }

  async redeem(raw: string): Promise<CredentialCheck> {
    const st = launchState();
    const hourAgo = Date.now() - 3_600_000;
    const none = {
      designation: null,
      memberSince: null,
      benefitTitle: null,
      benefitRestrictions: null,
      memberName: null,
    };
    if (
      st.verifications.filter((v) => v.providerId === this.providerId && Date.parse(v.at) > hourAgo)
        .length >= 30
    ) {
      st.verifications.push({
        providerId: this.providerId,
        codeId: null,
        outcome: "rate_limited",
        at: nowIso(),
      });
      return { valid: false, outcome: "rate_limited", ...none };
    }
    const c = st.codes.find((x) => x.hash === hash(raw));
    let outcome: CredentialCheck["outcome"];
    const membership = c ? this.s.memberships.find((m) => m.memberId === c.memberId) : undefined;
    if (!c) outcome = "not_found";
    else if (c.revokedAt) outcome = "revoked";
    else if (c.usedAt) outcome = "used";
    else if (Date.parse(c.expiresAt) <= Date.now()) outcome = "expired";
    else if (c.providerId && c.providerId !== this.providerId) outcome = "wrong_partner";
    else outcome = membership?.status === "active" ? "valid" : "inactive";
    st.verifications.push({
      providerId: this.providerId,
      codeId: c?.id ?? null,
      outcome,
      at: nowIso(),
    });
    if (outcome !== "valid" || !c) return { valid: false, outcome, ...none };
    c.usedAt = nowIso();
    const benefit = this.s.benefits.find((b) => b.id === c.benefitId);
    const person = this.s.profiles.find((p) => p.id === c.memberId);
    const [first, last] = (person?.fullName ?? "").split(" ");
    return {
      valid: true,
      outcome,
      designation: membership?.isFounding ? "Founding member" : "Member",
      memberSince: membership?.startedAt ? new Date(membership.startedAt).getFullYear() : null,
      benefitTitle: benefit?.title ?? null,
      benefitRestrictions: benefit?.restrictions ?? null,
      memberName:
        c.shareName && person
          ? `${person.preferredName || first} ${last ? last[0] : ""}`.trim()
          : null,
    };
  }

  async recent() {
    return launchState()
      .verifications.filter((v) => v.providerId === this.providerId)
      .slice(-10)
      .reverse()
      .map((v) => ({ outcome: v.outcome, at: v.at }));
  }
}

type DemoAiState = { entries: (AiUsageEntry & { at: string })[] };
const aiGlobal = globalThis as typeof globalThis & { __biluxrDemoAi?: DemoAiState };

/** Demo ledger: calls made with a real key in demo mode still count. */
export class DemoAiLedger implements AiLedgerRepository {
  private get state(): DemoAiState {
    aiGlobal.__biluxrDemoAi ??= { entries: [] };
    return aiGlobal.__biluxrDemoAi;
  }

  async budget(): Promise<AiBudget> {
    const month = new Date().toISOString().slice(0, 7);
    const current = this.state.entries.filter((e) => e.at.startsWith(month));
    return {
      spentMicros: current.reduce((sum, e) => sum + e.costMicros, 0),
      capMicros: 50_000_000,
      calls: current.filter((e) => e.outcome === "ok").length,
    };
  }

  /** Synchronous check-and-push: no await between them, so no race. */
  async reserve(feature: string, model: string, worstMicros: number): Promise<number | null> {
    const month = new Date().toISOString().slice(0, 7);
    // Mirrors the database: an abandoned reservation expires at its worst case.
    const stale = Date.now() - 15 * 60_000;
    for (const e of this.state.entries)
      if (e.outcome === "reserved" && Date.parse(e.at) < stale) e.outcome = "expired";
    const spent = this.state.entries
      .filter((e) => e.at.startsWith(month))
      .reduce((sum, e) => sum + e.costMicros, 0);
    const at = new Date().toISOString();
    const base = { feature, model, inputTokens: 0, outputTokens: 0, at };
    if (worstMicros > 2_000_000) {
      this.state.entries.push({ ...base, costMicros: 0, outcome: "refused_rate" });
      return null;
    }
    if (spent + worstMicros > 50_000_000) {
      this.state.entries.push({ ...base, costMicros: 0, outcome: "refused_budget" });
      return null;
    }
    this.state.entries.push({ ...base, costMicros: Math.ceil(worstMicros), outcome: "reserved" });
    return this.state.entries.length - 1;
  }

  async settle(
    reservation: number,
    e: Omit<AiUsageEntry, "feature" | "outcome"> & { outcome: "ok" | "error" },
  ): Promise<void> {
    const row = this.state.entries[reservation];
    if (!row || row.outcome !== "reserved") throw new Error("no open reservation");
    Object.assign(row, e);
  }
}
