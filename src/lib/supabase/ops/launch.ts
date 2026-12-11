import "server-only";
import { findInRegistry } from "@/lib/outreach/registry";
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
import type { OutreachStatus, SenderIdentity, UUID } from "@/lib/domain/types";
import type { ActivationRecord, ActivationStatus } from "@/lib/launch/activation";
import {
  draftBrief,
  followUpPlan,
  researchSummary,
  type PreparedDraft,
} from "@/lib/outreach/prepared";
import type { Database, Json } from "../database.types";
import { fail, ok } from "../repository";
import type { BiluxrSupabase } from "../server";

type Tables = Database["public"]["Tables"];
type BatchRow = Tables["outreach_batches"]["Row"] & {
  authorizer?: { full_name: string; preferred_name: string | null } | null;
};
type InvoiceRow = Tables["membership_invoices"]["Row"] & {
  member?: { full_name: string; preferred_name: string | null } | null;
};
type Person = { full_name: string; preferred_name: string | null } | null | undefined;
const nameOf = (p: Person) =>
  p
    ? p.preferred_name
      ? `${p.preferred_name} ${p.full_name.split(" ").slice(1).join(" ")}`.trim()
      : p.full_name
    : null;

const toSender = (r: Tables["sender_identities"]["Row"]): SenderIdentity => ({
  id: r.id,
  displayName: r.display_name,
  title: r.title,
  email: r.email,
  status: r.status as SenderIdentity["status"],
  approvedAt: r.approved_at,
});

const toInvoice = (r: InvoiceRow): Invoice => ({
  id: r.id,
  memberId: r.member_id,
  memberName: nameOf(r.member),
  kind: r.kind as Invoice["kind"],
  description: r.description,
  requestId: r.request_id,
  amountMinor: r.amount_minor,
  currency: r.currency,
  status: r.status as Invoice["status"],
  processor: r.processor as Invoice["processor"],
  mode: r.processor_mode as Invoice["mode"],
  checkoutSessionId: r.checkout_session_id,
  paymentReference: r.payment_reference,
  refundedMinor: r.refunded_minor,
  dueOn: r.due_on,
  issuedAt: r.issued_at,
  paidAt: r.paid_at,
  createdAt: r.created_at,
});

export class SupabaseLaunchOps implements LaunchOpsRepository {
  constructor(private db: BiluxrSupabase) {}

  async activation(): Promise<ActivationRecord[]> {
    const rows = ok(
      await this.db
        .from("activation_status")
        .select("*, updater:updated_by(full_name, preferred_name)"),
    );
    return rows.map((r) => ({
      itemId: r.item_id,
      status: r.status as ActivationStatus,
      note: r.note,
      evidence: r.evidence,
      updatedAt: r.updated_at,
      updatedBy: nameOf((r as unknown as { updater: Person }).updater),
    }));
  }

  async setActivation(
    itemId: string,
    status: ActivationStatus,
    note: string | null,
    evidence: string | null,
  ) {
    const { error } = await this.db
      .from("activation_status")
      .upsert({ item_id: itemId, status, note, evidence }, { onConflict: "item_id" });
    if (error) fail(error);
  }

  private async counts(ids: UUID[]) {
    const map = new Map<UUID, Record<OutreachStatus, number>>();
    if (!ids.length) return map;
    const rows = ok(
      await this.db.from("outreach_messages").select("batch_id, status").in("batch_id", ids),
    );
    for (const r of rows) {
      const c = map.get(r.batch_id!) ?? { draft: 0, approved: 0, sent: 0, cancelled: 0 };
      c[r.status as OutreachStatus]++;
      map.set(r.batch_id!, c);
    }
    return map;
  }

  private toBatch(r: BatchRow, counts: Record<OutreachStatus, number> | undefined): OutreachBatch {
    return {
      id: r.id,
      name: r.name,
      purpose: r.purpose,
      status: r.status as BatchStatus,
      authorizedByName: nameOf(r.authorizer),
      authorizedAt: r.authorized_at,
      authorizationNote: r.authorization_note,
      authorizedCount: r.message_count,
      createdAt: r.created_at,
      counts: counts ?? { draft: 0, approved: 0, sent: 0, cancelled: 0 },
    };
  }

  async batches() {
    const rows = ok(
      await this.db
        .from("outreach_batches")
        .select("*, authorizer:authorized_by(full_name, preferred_name)")
        .order("created_at", { ascending: false }),
    ) as unknown as BatchRow[];
    const counts = await this.counts(rows.map((r) => r.id));
    return rows.map((r) => this.toBatch(r, counts.get(r.id)));
  }

  async batch(id: UUID) {
    const row = ok(
      await this.db
        .from("outreach_batches")
        .select("*, authorizer:authorized_by(full_name, preferred_name)")
        .eq("id", id)
        .single(),
    ) as unknown as BatchRow;
    const rows = ok(
      await this.db
        .from("outreach_messages")
        .select(
          "*, prospect:prospect_id(organization), sender:sender_id(*), author:created_by(full_name, preferred_name), approver:approved_by(full_name, preferred_name)",
        )
        .eq("batch_id", id)
        .order("rank", { nullsFirst: false }),
    );
    const counts = await this.counts([id]);
    const messages: BatchMessage[] = await Promise.all(
      rows.map(async (m) => {
        const x = m as unknown as {
          prospect: { organization: string } | null;
          sender: Tables["sender_identities"]["Row"] | null;
          author: Person;
          approver: Person;
        };
        const { data: suppressed } = await this.db.rpc("outreach_suppressed", {
          p_prospect: m.prospect_id,
          p_email: m.recipient_email ?? "",
        });
        return {
          id: m.id,
          prospectId: m.prospect_id,
          organization: x.prospect?.organization ?? "Unknown",
          queue: m.queue as BatchMessage["queue"],
          rank: m.rank,
          recipientEmail: m.recipient_email,
          recipientChannel: m.recipient_channel,
          subject: m.subject,
          body: m.body,
          objective: m.objective,
          researchSummary: m.research_summary,
          followUpPlan: m.follow_up_plan,
          ownerLabel: m.owner_label,
          status: m.status as OutreachStatus,
          sender: x.sender ? toSender(x.sender) : null,
          createdBy: m.created_by,
          createdByName: nameOf(x.author),
          approvedByName: nameOf(x.approver),
          sentAt: m.sent_at,
          cancelledReason: m.cancelled_reason,
          suppressed: (suppressed as string | null) ?? null,
          brief: (m.brief ?? {}) as Record<string, unknown>,
        };
      }),
    );
    return { batch: this.toBatch(row, counts.get(id)), messages };
  }

  async senders() {
    return ok(await this.db.from("sender_identities").select("*").order("display_name")).map(
      toSender,
    );
  }

  async importBatch(name: string, purpose: string, drafts: PreparedDraft[]): Promise<ImportResult> {
    const batch = ok(
      await this.db
        .from("outreach_batches")
        .insert({ name: name.trim(), purpose: purpose.trim() || null })
        .select("id")
        .single(),
    );
    const skipped: ImportResult["skipped"] = [];
    let imported = 0;
    // The registry: one relationship per organization (research reference first, then name).
    const registry = ok(
      await this.db.from("partnership_prospects").select("id, organization, research_ref"),
    ).map((r) => ({ id: r.id, organization: r.organization, researchRef: r.research_ref }));
    for (const d of drafts) {
      const existing = findInRegistry(registry, d);
      let prospectId = existing?.id;
      if (existing && !existing.researchRef) {
        // Found by name: record where the research came from.
        const linked = await this.db
          .from("partnership_prospects")
          .update({ research_ref: d.prospectRef })
          .eq("id", existing.id);
        if (linked.error) fail(linked.error);
        existing.researchRef = d.prospectRef;
      }
      if (!prospectId) {
        prospectId = ok(
          await this.db
            .from("partnership_prospects")
            .insert({
              organization: d.organization,
              kind: d.kind,
              research_ref: d.prospectRef,
              contact_email: d.recipientEmail,
              contact_role: d.decisionMakerRole,
              value_hypothesis: d.whySelected.slice(0, 2000) || null,
              source: `Prepared outreach (${d.set})`,
            })
            .select("id")
            .single(),
        ).id;
        registry.push({ id: prospectId, organization: d.organization, researchRef: d.prospectRef });
      }
      const { error } = await this.db.from("outreach_messages").insert({
        prospect_id: prospectId,
        purpose: "introduction",
        recipient_email: d.recipientEmail,
        recipient_channel: d.recipientEmail ? null : d.recipientChannel,
        subject: d.subject,
        body: d.body,
        batch_id: batch.id,
        queue: d.queue,
        objective: d.objective.slice(0, 1000) || null,
        research_summary: researchSummary(d) || null,
        follow_up_plan: followUpPlan(d),
        owner_label: d.owner,
        rank: d.rank,
        brief: draftBrief(d) as unknown as Json,
      });
      if (error) {
        if (error.code === "23505") {
          skipped.push({
            organization: d.organization,
            reason: "already has an open message or an introduction",
          });
          continue;
        }
        fail(error);
      }
      imported++;
    }
    return { batchId: batch.id, imported, skipped };
  }

  async assignBatchSender(batchId: UUID, senderId: UUID) {
    const { data, error } = await this.db.rpc("staff_assign_batch_sender", {
      p_batch: batchId,
      p_sender: senderId,
    });
    if (error) fail(error);
    return data ?? 0;
  }

  async setBatchStatus(batchId: UUID, status: BatchStatus, note?: string | null) {
    const { error } = await this.db
      .from("outreach_batches")
      .update(status === "authorized" ? { status, authorization_note: note ?? null } : { status })
      .eq("id", batchId);
    if (error) fail(error);
  }

  async invoices() {
    const rows = ok(
      await this.db
        .from("membership_invoices")
        .select("*, member:member_id(full_name, preferred_name)")
        .order("created_at", { ascending: false }),
    );
    return (rows as unknown as InvoiceRow[]).map(toInvoice);
  }

  async createInvoice(input: InvoiceInput) {
    return ok(
      await this.db
        .from("membership_invoices")
        .insert({
          member_id: input.memberId,
          kind: input.kind,
          description: input.description,
          request_id: input.requestId ?? null,
          amount_minor: input.amountMinor,
          currency: input.currency,
          processor: input.processor,
          due_on: input.dueOn ?? null,
        })
        .select("id")
        .single(),
    ).id;
  }

  async moveInvoice(id: UUID, move: InvoiceMove) {
    const patch: Tables["membership_invoices"]["Update"] = { status: move.to };
    if (move.to === "paid") patch.payment_reference = move.reference;
    if (move.to === "partially_refunded") patch.refunded_minor = move.refundedMinor;
    const { error } = await this.db.from("membership_invoices").update(patch).eq("id", id);
    if (error) fail(error);
  }

  async attachCheckout(id: UUID, checkoutSessionId: string) {
    const { error } = await this.db
      .from("membership_invoices")
      .update({ checkout_session_id: checkoutSessionId })
      .eq("id", id)
      .eq("status", "open");
    if (error) fail(error);
  }

  async reconciliation(): Promise<ReconciliationRow[]> {
    const rows = ok(await this.db.rpc("payments_reconciliation"));
    return rows.map((r) => ({
      month: r.month,
      source: r.source as ReconciliationRow["source"],
      mode: r.mode as ReconciliationRow["mode"],
      currency: r.currency,
      collectedMinor: Number(r.collected_minor ?? 0),
      items: r.items,
    }));
  }

  async liveAuthorized() {
    const { data } = await this.db.rpc("payments_live_authorized");
    return data === true;
  }

  async aiBudget(): Promise<AiBudget> {
    const { data, error } = await this.db.rpc("ai_budget_status");
    if (error) fail(error);
    const r = data?.[0];
    return {
      spentMicros: Number(r?.spent_micros ?? 0),
      capMicros: Number(r?.cap_micros ?? 50_000_000),
      calls: r?.calls ?? 0,
    };
  }
}

export class SupabaseMemberCredentials implements MemberCredentialRepository {
  constructor(
    private db: BiluxrSupabase,
    private viewerId: UUID,
  ) {}

  async codes(): Promise<MemberCredentialCode[]> {
    const rows = ok(
      await this.db
        .from("credential_codes")
        .select(
          "id, benefit_id, share_name, expires_at, used_at, revoked_at, created_at, benefit:benefit_id(title)",
        )
        .eq("member_id", this.viewerId)
        .order("created_at", { ascending: false })
        .limit(10),
    );
    return rows.map((r) => ({
      id: r.id,
      benefitTitle: (r as unknown as { benefit: { title: string } | null }).benefit?.title ?? null,
      shareName: r.share_name,
      expiresAt: r.expires_at,
      usedAt: r.used_at,
      revokedAt: r.revoked_at,
      createdAt: r.created_at,
    }));
  }

  async issue(benefitId: UUID | null, shareName: boolean) {
    const { data, error } = await this.db.rpc("member_issue_credential_code", {
      p_benefit: benefitId ?? undefined,
      p_share_name: shareName,
    });
    if (error) fail(error);
    const row = data?.[0];
    if (!row) throw new Error("No code was issued.");
    return { code: row.code, expiresAt: row.expires_at };
  }

  async revoke(id: UUID) {
    const { error } = await this.db.rpc("member_revoke_credential_code", { p_code_id: id });
    if (error) fail(error);
  }

  async invoices() {
    const rows = ok(
      await this.db
        .from("membership_invoices")
        .select("*")
        .eq("member_id", this.viewerId)
        .order("created_at", { ascending: false }),
    );
    return rows.map((r) => toInvoice(r as InvoiceRow));
  }
}

export class SupabasePartnerCredentials implements PartnerCredentialRepository {
  constructor(private db: BiluxrSupabase) {}

  async redeem(code: string): Promise<CredentialCheck> {
    const { data, error } = await this.db.rpc("partner_redeem_credential_code", { p_code: code });
    if (error) fail(error);
    const r = data?.[0];
    return {
      valid: r?.valid ?? false,
      outcome: (r?.outcome ?? "not_found") as CredentialCheck["outcome"],
      designation: r?.designation ?? null,
      memberSince: r?.member_since ?? null,
      benefitTitle: r?.benefit_title ?? null,
      benefitRestrictions: r?.benefit_restrictions ?? null,
      memberName: r?.member_name ?? null,
    };
  }

  async recent() {
    const rows = ok(
      await this.db
        .from("credential_verifications")
        .select("outcome, at")
        .order("at", { ascending: false })
        .limit(10),
    );
    return rows.map((r) => ({ outcome: r.outcome as CredentialCheck["outcome"], at: r.at }));
  }
}

export class SupabaseAiLedger implements AiLedgerRepository {
  /**
   * `db` is the person's session (reads the budget as staff); `admin` is the
   * service role, the only role that may reserve or settle; `actor` is the
   * verified person the reservation is made for.
   */
  constructor(
    private db: BiluxrSupabase,
    private admin: BiluxrSupabase | null = null,
    private actor: string | null = null,
  ) {}

  private service(): BiluxrSupabase {
    if (!this.admin || !this.actor) throw new Error("AI ledger unavailable");
    return this.admin;
  }

  async budget(): Promise<AiBudget> {
    const { data, error } = await this.db.rpc("ai_budget_status");
    if (error) fail(error);
    const r = data?.[0];
    return {
      spentMicros: Number(r?.spent_micros ?? 0),
      capMicros: Number(r?.cap_micros ?? 50_000_000),
      calls: r?.calls ?? 0,
    };
  }

  async reserve(feature: string, model: string, worstMicros: number): Promise<number | null> {
    const { data, error } = await this.service().rpc("reserve_ai_budget", {
      p_actor: this.actor!,
      p_feature: feature,
      p_model: model,
      p_worst_micros: Math.max(1, Math.ceil(worstMicros)),
    });
    if (error) fail(error);
    return data == null ? null : Number(data);
  }

  async settle(
    reservation: number,
    e: Omit<AiUsageEntry, "feature" | "outcome"> & { outcome: "ok" | "error" },
  ): Promise<void> {
    const { error } = await this.service().rpc("settle_ai_usage", {
      p_id: reservation,
      p_model: e.model,
      p_input: e.inputTokens,
      p_output: e.outputTokens,
      p_cost_micros: e.costMicros,
      p_outcome: e.outcome,
    });
    if (error) fail(error);
  }
}
