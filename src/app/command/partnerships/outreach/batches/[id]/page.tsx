import Link from "next/link";
import { notFound } from "next/navigation";
import { decideMessageAction } from "@/app/command/commercial-actions";
import { assignBatchSenderAction, setBatchStatusAction } from "@/app/command/launch-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { OUTREACH_STATUS_LABEL } from "@/lib/domain/commercial";
import { requireStaff } from "@/lib/auth/session";
import { launchOps } from "@/lib/data";
import { NotFoundError } from "@/lib/data/repository";
import { formatDateTime } from "@/lib/format";
import { BATCH_LABEL, BATCH_TONE } from "@/lib/outreach/batch-labels";
import { complianceChecks, complianceStatus } from "@/lib/outreach/compliance";
import { QUEUE_LABEL } from "@/lib/outreach/prepared";

export const metadata = { title: "Outreach batch" };

const MESSAGE_TONE = {
  draft: "neutral",
  approved: "active",
  sent: "positive",
  cancelled: "muted",
} as const;
const COMPLIANCE_TONE = { clear: "positive", checks: "attention", blocked: "negative" } as const;
const COMPLIANCE_LABEL = {
  clear: "Clear",
  checks: "Checks to confirm",
  blocked: "Blocked",
} as const;

/**
 * The founder's approval interface for one batch: recipient, organization,
 * message, objective, research, follow-up, owner, sender and compliance for
 * every message. Messages are approved one by one by a second person; the
 * founder then authorizes the batch with a note. Sending happens outside the
 * software, from the sender's own mailbox, and is then recorded here.
 */
export default async function BatchPage({ params }: { params: Promise<{ id: string }> }) {
  const identity = await requireStaff();
  const isFounder = identity.role === "admin";
  const { id } = await params;
  const ops = await launchOps(identity);
  let data;
  try {
    data = await ops.batch(id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  const { batch, messages } = data;
  const senders = (await ops.senders()).filter((s) => s.status === "approved");
  const live = messages.filter((m) => m.status !== "cancelled");
  const approved = live.filter((m) => m.status === "approved" || m.status === "sent").length;

  return (
    <CommandPage
      eyebrow={
        <Link href="/command/partnerships/outreach/batches" className="hover:text-bone-300">
          Outreach batches
        </Link>
      }
      title={batch.name}
      actions={<StatusPill tone={BATCH_TONE[batch.status]}>{BATCH_LABEL[batch.status]}</StatusPill>}
    >
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Batch">
          <dl className="grid gap-1.5 text-body-sm sm:grid-cols-[9rem_1fr]">
            <dt className="text-bone-500">Purpose</dt>
            <dd className="text-bone-200">{batch.purpose ?? "—"}</dd>
            <dt className="text-bone-500">Approved</dt>
            <dd className="text-bone-200" data-testid="batch-approved-count">
              {approved} of {live.length} messages
            </dd>
            {batch.authorizedAt && (
              <>
                <dt className="text-bone-500">Authorized</dt>
                <dd className="text-bone-200">
                  {formatDateTime(batch.authorizedAt, "America/New_York")} by{" "}
                  {batch.authorizedByName ?? "the founder"} · {batch.authorizedCount} messages
                </dd>
                <dt className="text-bone-500">Authorization</dt>
                <dd className="text-bone-200">“{batch.authorizationNote}”</dd>
              </>
            )}
          </dl>
        </Panel>
        <Panel title="Next step">
          {batch.status === "assembling" && (
            <div className="grid gap-4">
              <ActionForm
                action={assignBatchSenderAction}
                hidden={{ batchId: batch.id }}
                submit="Assign sender"
                inline
              >
                <Field label="Approved sender" htmlFor="sender">
                  <Select id="sender" name="senderId" defaultValue="">
                    <option value="" disabled>
                      {senders.length ? "Choose…" : "No approved sender yet"}
                    </option>
                    {senders.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.displayName} · {s.email}
                      </option>
                    ))}
                  </Select>
                </Field>
              </ActionForm>
              <p className="text-caption text-bone-500">
                Assigning fills each draft&apos;s signature. Then a second person approves each
                message, and the batch is marked ready for the founder.
              </p>
              <ActionForm
                action={setBatchStatusAction}
                hidden={{ batchId: batch.id, status: "ready" }}
                submit="Mark ready for the founder"
                variant="primary"
                inline
              />
            </div>
          )}
          {batch.status === "ready" &&
            (isFounder ? (
              <ActionForm
                action={setBatchStatusAction}
                hidden={{ batchId: batch.id, status: "authorized" }}
                submit={`Authorize ${live.length} message${live.length === 1 ? "" : "s"}`}
                variant="primary"
              >
                <Field
                  label="What you are authorizing"
                  htmlFor="note"
                  hint="Recorded with your name. For example: “These five introductions, from Rhea Calder, this week.”"
                >
                  <Textarea id="note" name="note" rows={2} />
                </Field>
              </ActionForm>
            ) : (
              <p className="text-body-sm text-bone-400">
                Waiting for the founder to authorize this batch.
              </p>
            ))}
          {batch.status === "ready" && (
            <ActionForm
              action={setBatchStatusAction}
              hidden={{ batchId: batch.id, status: "assembling" }}
              submit="Reopen for changes"
              variant="quiet"
              className="mt-3"
            />
          )}
          {batch.status === "authorized" && (
            <p className="text-body-sm text-bone-300">
              Send each approved message from {messages[0]?.sender?.displayName ?? "the sender"}
              &apos;s own mailbox, then record it as sent below. Nothing is sent by Biluxr.
            </p>
          )}
          {(batch.status === "assembling" ||
            batch.status === "ready" ||
            batch.status === "authorized") && (
            <ActionForm
              action={setBatchStatusAction}
              hidden={{ batchId: batch.id, status: "closed" }}
              submit="Close batch"
              variant="quiet"
              className="mt-3"
            />
          )}
        </Panel>
      </div>

      <ol className="grid gap-4" data-testid="batch-messages">
        {messages.map((m) => {
          const checks = complianceChecks({
            subject: m.subject,
            body: m.body,
            recipientEmail: m.recipientEmail,
            recipientChannel: m.recipientChannel,
            evidenceCount: Array.isArray(m.brief.evidence) ? m.brief.evidence.length : 0,
            senderApproved: m.sender ? m.sender.status === "approved" : undefined,
            suppressed: m.suppressed,
          });
          const status = complianceStatus(checks);
          const evidence = (Array.isArray(m.brief.evidence) ? m.brief.evidence : []) as {
            claim: string;
            sourceUrl: string;
          }[];
          // No exemption for the founder: whoever drafted or imported a message never approves it.
          const ownMessage = m.createdBy === identity.userId;
          return (
            <li key={m.id} data-testid="batch-message">
              <Panel
                title={`${m.rank ? `${m.rank}. ` : ""}${m.organization}${m.queue ? ` · ${QUEUE_LABEL[m.queue]}` : ""}`}
                action={
                  <div className="flex flex-wrap gap-2">
                    <StatusPill tone={COMPLIANCE_TONE[status]}>
                      {COMPLIANCE_LABEL[status]}
                    </StatusPill>
                    <StatusPill tone={MESSAGE_TONE[m.status]}>
                      {OUTREACH_STATUS_LABEL[m.status]}
                    </StatusPill>
                  </div>
                }
              >
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
                  <div className="min-w-0">
                    <dl className="grid gap-1.5 text-caption sm:grid-cols-[7rem_1fr]">
                      <dt className="text-bone-500">To</dt>
                      <dd className="break-words text-bone-200">
                        {m.recipientEmail ?? m.recipientChannel ?? "No contact"}
                      </dd>
                      <dt className="text-bone-500">From</dt>
                      <dd className="text-bone-200">
                        {m.sender ? `${m.sender.displayName} · ${m.sender.email}` : "No sender yet"}
                      </dd>
                      <dt className="text-bone-500">Subject</dt>
                      <dd className="text-bone-100">{m.subject}</dd>
                    </dl>
                    <pre
                      tabIndex={0}
                      aria-label={`Message to ${m.organization}`}
                      className="mt-3 max-h-80 overflow-auto rounded-md bg-ink-950 p-3 font-sans text-body-sm whitespace-pre-wrap text-bone-200 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                    >
                      {m.body}
                    </pre>
                    <dl className="mt-3 grid gap-1.5 text-caption sm:grid-cols-[7rem_1fr]">
                      <dt className="text-bone-500">Objective</dt>
                      <dd className="text-bone-300">{m.objective ?? "—"}</dd>
                      <dt className="text-bone-500">Research</dt>
                      <dd className="text-bone-300">{m.researchSummary ?? "—"}</dd>
                      <dt className="text-bone-500">Follow-up</dt>
                      <dd className="text-bone-300">{m.followUpPlan ?? "—"}</dd>
                      <dt className="text-bone-500">Owner</dt>
                      <dd className="text-bone-300">{m.ownerLabel ?? "—"}</dd>
                      <dt className="text-bone-500">Drafted</dt>
                      <dd className="text-bone-300">
                        {m.createdByName ?? "—"}
                        {m.approvedByName && ` · approved by ${m.approvedByName}`}
                        {m.sentAt && ` · sent ${formatDateTime(m.sentAt, "America/New_York")}`}
                        {m.cancelledReason && ` · cancelled: ${m.cancelledReason}`}
                      </dd>
                    </dl>
                    {evidence.length > 0 && (
                      <details className="mt-3 text-caption text-bone-400">
                        <summary className="cursor-pointer hover:text-bone-200">
                          Sources ({evidence.length})
                        </summary>
                        <ul className="mt-2 grid gap-1">
                          {evidence.map((e) => (
                            <li key={e.sourceUrl + e.claim}>
                              {e.claim}{" "}
                              <a
                                href={e.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="break-all underline underline-offset-4"
                              >
                                source
                              </a>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {typeof m.brief.risks === "string" && m.brief.risks && (
                      <p className="mt-2 text-caption text-bone-500">Risks: {m.brief.risks}</p>
                    )}
                    {typeof m.brief.financialCommitment === "string" && (
                      <p className="mt-2 text-caption text-bone-400" data-testid="commitment">
                        {m.brief.track === "commitment"
                          ? "Commitment — authorize on the Activation Desk, not here"
                          : "Information request only"}
                        : {m.brief.financialCommitment}
                      </p>
                    )}
                  </div>
                  <div className="grid content-start gap-3">
                    <ul className="grid gap-1 text-caption" aria-label="Compliance">
                      {checks.map((c) => (
                        <li
                          key={c.key}
                          className={
                            c.ok
                              ? "text-bone-400"
                              : c.severity === "blocker"
                                ? "text-status-clay"
                                : "text-status-amber"
                          }
                        >
                          {c.ok ? "✓" : c.severity === "blocker" ? "✕" : "!"} {c.label}
                          {!c.ok && c.detail && (
                            <span className="text-bone-500"> — {c.detail}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                    {m.status === "draft" && (
                      <>
                        {ownMessage ? (
                          <p className="text-caption text-bone-400">
                            You drafted or imported this message, so another person approves it.
                          </p>
                        ) : (
                          <ActionForm
                            action={decideMessageAction}
                            hidden={{ messageId: m.id, decision: "approved" }}
                            submit="Approve"
                            inline
                          />
                        )}
                        <ActionForm
                          action={decideMessageAction}
                          hidden={{ messageId: m.id, decision: "cancelled" }}
                          submit="Cancel"
                          variant="quiet"
                          inline
                        >
                          <Input
                            name="reason"
                            aria-label="Reason for cancelling"
                            placeholder="Reason"
                            className="w-40"
                          />
                        </ActionForm>
                      </>
                    )}
                    {m.status === "approved" && batch.status === "authorized" && (
                      <ActionForm
                        action={decideMessageAction}
                        hidden={{ messageId: m.id, decision: "sent" }}
                        submit="Record as sent"
                        inline
                      />
                    )}
                  </div>
                </div>
              </Panel>
            </li>
          );
        })}
      </ol>
    </CommandPage>
  );
}
