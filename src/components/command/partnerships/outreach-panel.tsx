import Link from "next/link";
import {
  authorizeFollowUpAction,
  createMessageAction,
  decideMessageAction,
  founderAuthorizeAction,
  recordOptOutAction,
} from "@/app/command/commercial-actions";
import { Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import type { OutreachRow } from "@/lib/data/ops/commercial";
import {
  OUTREACH_PURPOSE_LABEL,
  OUTREACH_STATUS_LABEL,
  SUPPRESSION_REASON_LABEL,
  frameworkFor,
} from "@/lib/domain/commercial";
import type {
  OutreachStatus,
  PartnershipDraft,
  PartnershipProspect,
  SenderIdentity,
  SuppressionReason,
} from "@/lib/domain/types";
import { OUTREACH_PURPOSES } from "@/lib/domain/types";
import { formatDateTime } from "@/lib/format";
import { founderLedEligible, messageVersion } from "@/lib/outreach/founder-led";

const TONE: Record<OutreachStatus, "attention" | "active" | "positive" | "muted"> = {
  draft: "attention",
  approved: "active",
  sent: "positive",
  cancelled: "muted",
};

/** One message, its approvals and the person who sent it. */
export function OutreachMessageCard({
  m,
  viewerId,
  authorized,
  isAdmin = false,
  showOrganization = false,
  founderLed = false,
}: {
  m: OutreachRow;
  viewerId: string;
  authorized: boolean;
  isAdmin?: boolean;
  showOrganization?: boolean;
  /** Phase VII: the founder-led policy is adopted. */
  founderLed?: boolean;
}) {
  const ownDraft = m.createdBy === viewerId;
  const founderRoute = founderLedEligible(m, { id: viewerId, isAdmin }, founderLed);
  const founderSent = m.approvalPath === "founder_led";
  // A follow-up is its own permission: the founder authorizes each one.
  const needsFollowUpAuthorization =
    m.status === "approved" && m.purpose === "follow_up" && !m.followUpAuthorizedAt;
  return (
    <li className="rounded-md bg-ink-950 p-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-body-sm text-bone-100">
          {showOrganization && (
            <Link
              href={`/command/partnerships/${m.prospectId}?tab=outreach`}
              className="hover:underline"
            >
              {m.organization} ·{" "}
            </Link>
          )}
          {OUTREACH_PURPOSE_LABEL[m.purpose]}: {m.subject}
        </p>
        <StatusPill tone={TONE[m.status]}>{OUTREACH_STATUS_LABEL[m.status]}</StatusPill>
      </div>
      <p className="mt-1 text-caption text-bone-500">
        To {m.recipientEmail ?? m.recipientChannel} · from {m.sender?.displayName ?? "no sender"}
        {m.author && ` · drafted by ${m.author.name}`}
        {m.approver &&
          ` · ${founderSent ? "authorized by the founder (founder-led)" : `approved by ${m.approver.name}`}`}
        {m.sentAt && ` · sent ${formatDateTime(m.sentAt)}`}
        {m.cancelledReason && ` · ${m.cancelledReason}`}
        {m.sentEvidence && ` · evidence: ${m.sentEvidence}`}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-caption text-bone-400">Message</summary>
        <pre className="mt-2 text-caption whitespace-pre-wrap text-bone-200">{m.body}</pre>
      </details>
      {(m.status === "draft" || m.status === "approved") && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {m.status === "draft" &&
            (founderRoute ? (
              <ActionForm
                action={founderAuthorizeAction}
                hidden={{
                  messageId: m.id,
                  prospectId: m.prospectId,
                  version: messageVersion(m.subject, m.body),
                }}
                submit="I have read this version; authorize it"
                variant="secondary"
                inline
              >
                <Input
                  name="note"
                  dense
                  placeholder="What you authorize"
                  aria-label="What you are authorizing"
                  className="w-56"
                />
              </ActionForm>
            ) : ownDraft ? (
              <p className="text-caption text-bone-400">Waiting for a second person to approve.</p>
            ) : (
              <ActionForm
                action={decideMessageAction}
                hidden={{ messageId: m.id, prospectId: m.prospectId, decision: "approved" }}
                submit="Approve"
                variant="secondary"
                inline
              />
            ))}
          {needsFollowUpAuthorization &&
            (isAdmin ? (
              <ActionForm
                action={authorizeFollowUpAction}
                hidden={{ messageId: m.id, prospectId: m.prospectId }}
                submit="Authorize this follow-up"
                variant="secondary"
                inline
              >
                <Input
                  name="note"
                  dense
                  placeholder="What you authorize"
                  aria-label="What you are authorizing"
                  className="w-56"
                />
              </ActionForm>
            ) : (
              <p className="text-caption text-bone-400">
                Approved. Waiting for the founder to authorize this follow-up.
              </p>
            ))}
          {m.status === "approved" && !needsFollowUpAuthorization && (
            <ActionForm
              action={decideMessageAction}
              hidden={{ messageId: m.id, prospectId: m.prospectId, decision: "sent" }}
              submit="Mark as sent"
              variant="secondary"
              inline
            >
              <Input
                name="evidence"
                dense
                required={founderSent}
                placeholder={founderSent ? "Sent-mail reference (required)" : "Sent-mail reference"}
                aria-label="Evidence of sending"
                className="w-56"
              />
            </ActionForm>
          )}
          <ActionForm
            action={decideMessageAction}
            hidden={{ messageId: m.id, prospectId: m.prospectId, decision: "cancelled" }}
            submit="Cancel"
            variant="ghost"
            inline
          >
            <Input
              name="reason"
              dense
              placeholder="Reason"
              aria-label="Reason for cancelling"
              className="w-40"
            />
          </ActionForm>
        </div>
      )}
      {m.status === "approved" && m.purpose !== "follow_up" && !founderSent && !authorized && (
        <p className="mt-2 text-caption text-status-amber">
          Outreach is not yet authorized by the founder, so this cannot be recorded as sent.
        </p>
      )}
    </li>
  );
}

export function OutreachPanel({
  prospect: p,
  messages,
  senders,
  drafts,
  suppressedReason,
  authorized,
  viewerId,
  isAdmin = false,
  founderLed = false,
}: {
  prospect: PartnershipProspect;
  messages: OutreachRow[];
  senders: SenderIdentity[];
  drafts: PartnershipDraft[];
  suppressedReason: string | null;
  authorized: boolean;
  viewerId: string;
  isAdmin?: boolean;
  founderLed?: boolean;
}) {
  const framework = frameworkFor(p.kind, p.division);
  const open = messages.find((m) => m.status === "draft" || m.status === "approved");
  const approvedSenders = senders.filter((s) => s.status === "approved");
  const sent = messages.some((m) => m.status === "sent");
  const approvedDraft = drafts.find((d) => d.status === "approved");
  return (
    <div className="grid gap-6">
      <Panel title="How outreach works here">
        <ol className="grid list-decimal gap-1 pl-5 text-body-sm text-bone-300">
          <li>
            Draft a message from the framework below, addressed to a published business channel.
          </li>
          <li>A second person approves it, from an approved sender identity.</li>
          <li>The sender sends it from their own mailbox. Biluxr never sends outreach itself.</li>
          <li>Mark it as sent; that is logged against the relationship.</li>
        </ol>
        <p className="mt-3 text-caption text-bone-500">
          Founder authorization:{" "}
          <span className={authorized ? "text-status-moss" : "text-status-amber"}>
            {authorized ? "granted" : "not granted — nothing can be recorded as sent"}
          </span>
          {" · "}
          <Link
            href="/command/partnerships/outreach"
            className="underline-offset-4 hover:underline"
          >
            Outreach desk
          </Link>
        </p>
      </Panel>

      {suppressedReason && (
        <p className="rounded-md px-4 py-3 text-body-sm text-status-clay shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          This relationship is suppressed (
          {SUPPRESSION_REASON_LABEL[suppressedReason as SuppressionReason] ?? suppressedReason}). No
          outreach to it can be approved.
        </p>
      )}

      <Panel title={`Framework · ${framework.label}`}>
        <p className="text-body-sm text-bone-200">{framework.opening}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-label text-bone-500">What we can honestly offer</p>
            <ul className="mt-1 list-disc pl-5 text-body-sm text-bone-300">
              {framework.whatWeOffer.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-label text-bone-500">Never claim</p>
            <ul className="mt-1 list-disc pl-5 text-body-sm text-bone-300">
              {framework.neverSay.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-3 text-body-sm text-bone-300">
          <span className="text-bone-500">What we ask: </span>
          {framework.whatWeAsk}
        </p>
      </Panel>

      <Panel title="Messages">
        {open ? (
          <p className="mb-4 text-caption text-bone-500">
            One message is open; decide it before drafting another.
          </p>
        ) : approvedSenders.length === 0 ? (
          <p className="mb-4 text-caption text-status-amber">
            No approved sender identity. An administrator approves one on the outreach desk.
          </p>
        ) : (
          <ActionForm
            action={createMessageAction}
            hidden={{ prospectId: p.id, draftId: approvedDraft?.id ?? "" }}
            submit="Draft for approval"
            className="mb-5"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Purpose" htmlFor="om-purpose">
                <Select
                  id="om-purpose"
                  name="purpose"
                  dense
                  defaultValue={sent ? "follow_up" : "introduction"}
                >
                  {OUTREACH_PURPOSES.map((x) => (
                    <option key={x} value={x}>
                      {OUTREACH_PURPOSE_LABEL[x]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Sender" htmlFor="om-sender">
                <Select id="om-sender" name="senderId" dense>
                  {approvedSenders.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.displayName}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Follow up by" htmlFor="om-due" optional>
                <Input id="om-due" name="followUpDue" type="date" dense />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Business email"
                htmlFor="om-to"
                optional
                hint="A published business address."
              >
                <Input
                  id="om-to"
                  name="recipientEmail"
                  type="email"
                  dense
                  defaultValue={p.contactEmail ?? ""}
                />
              </Field>
              <Field label="Or published channel" htmlFor="om-channel" optional>
                <Input
                  id="om-channel"
                  name="recipientChannel"
                  dense
                  placeholder="Partnerships form URL"
                />
              </Field>
            </div>
            <Field label="Subject" htmlFor="om-subject">
              <Input
                id="om-subject"
                name="subject"
                dense
                defaultValue="An introduction from Biluxr"
              />
            </Field>
            <Field label="Message" htmlFor="om-body">
              <Textarea
                id="om-body"
                name="body"
                rows={8}
                defaultValue={
                  approvedDraft?.body ?? `${framework.opening}\n\n${framework.whatWeAsk}`
                }
              />
            </Field>
          </ActionForm>
        )}
        {messages.length === 0 ? (
          <p className="text-body-sm text-bone-500">No outreach yet.</p>
        ) : (
          <ul className="grid gap-3">
            {messages.map((m) => (
              <OutreachMessageCard
                key={m.id}
                m={m}
                viewerId={viewerId}
                authorized={authorized}
                isAdmin={isAdmin}
                founderLed={founderLed}
              />
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Record an opt-out">
        <ActionForm
          action={recordOptOutAction}
          hidden={{ prospectId: p.id }}
          submit="Record opt-out"
          variant="ghost"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Address that opted out" htmlFor="oo-email">
              <Input id="oo-email" name="email" type="email" dense required />
            </Field>
            <Field label="Note" htmlFor="oo-note" optional>
              <Input id="oo-note" name="note" dense />
            </Field>
          </div>
        </ActionForm>
      </Panel>
    </div>
  );
}
