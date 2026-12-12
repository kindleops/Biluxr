import Link from "next/link";
import {
  addSuppressionAction,
  createSenderAction,
  decideSenderAction,
  removeSuppressionAction,
  setOutreachAuthorizedAction,
} from "@/app/command/commercial-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { FounderLedPolicyPanel } from "@/components/command/partnerships/founder-led-policy";
import { OutreachMessageCard } from "@/components/command/partnerships/outreach-panel";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { SUPPRESSION_REASON_LABEL } from "@/lib/domain/commercial";
import { SUPPRESSION_REASONS } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Outreach" };

export default async function OutreachDeskPage() {
  const identity = await requireStaff();
  const desk = await (await commercialOps(identity)).outreachDesk();
  const isAdmin = identity.role === "admin";
  const groups = [
    ["Awaiting a second approval", desk.messages.filter((m) => m.status === "draft")],
    [
      "Approved, waiting to be sent by a person",
      desk.messages.filter((m) => m.status === "approved"),
    ],
    ["Sent", desk.messages.filter((m) => m.status === "sent").slice(0, 20)],
  ] as const;

  return (
    <CommandPage eyebrow="Partnership Command" title="Outreach">
      <div className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Biluxr does not send outreach. Messages are drafted here, approved by a second person from
        an approved sender identity, sent by that person from their own mailbox, and then recorded.
        No message can be recorded as sent until the founder authorizes outreach, and nothing
        reaches a suppressed address, domain or organization.
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 content-start gap-6">
          <FounderLedPolicyPanel policy={desk.policy} isAdmin={isAdmin} />
          {groups.map(([title, list]) => (
            <Panel key={title} title={`${title} · ${list.length}`}>
              {list.length === 0 ? (
                <p className="text-body-sm text-bone-500">None.</p>
              ) : (
                <ul className="grid gap-3">
                  {list.map((m) => (
                    <OutreachMessageCard
                      key={m.id}
                      m={m}
                      viewerId={identity.userId}
                      authorized={desk.authorized}
                      isAdmin={identity.role === "admin"}
                      founderLed={desk.policy.founderLedActive}
                      showOrganization
                    />
                  ))}
                </ul>
              )}
            </Panel>
          ))}
          <Panel title={`Follow-ups due · ${desk.followUpsDue.length}`}>
            <p className="mb-3 text-caption text-bone-500">
              Relationships whose last message is more than {desk.followUpDays} days old, with
              nothing open and no reply logged since.
            </p>
            {desk.followUpsDue.length === 0 ? (
              <p className="text-body-sm text-bone-500">None due.</p>
            ) : (
              <ul className="grid gap-2 text-body-sm">
                {desk.followUpsDue.map((f) => (
                  <li key={f.prospectId} className="flex justify-between gap-3">
                    <Link
                      href={`/command/partnerships/${f.prospectId}?tab=outreach`}
                      className="text-bone-100 hover:underline"
                    >
                      {f.organization}
                    </Link>
                    <span className="text-caption text-bone-500">
                      last sent {formatDate(f.lastSentAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Founder authorization">
            <p className="text-body-sm">
              {desk.authorized ? (
                <span className="text-status-moss">
                  Granted. Approved messages may be recorded as sent.
                </span>
              ) : (
                <span className="text-status-amber">
                  Not granted. Drafting and approval continue; nothing can be recorded as sent.
                </span>
              )}
            </p>
            {isAdmin ? (
              <ActionForm
                action={setOutreachAuthorizedAction}
                hidden={{ authorized: desk.authorized ? "false" : "true" }}
                submit={desk.authorized ? "Withdraw authorization" : "Authorize outreach"}
                variant={desk.authorized ? "ghost" : "secondary"}
                className="mt-3"
              />
            ) : (
              <p className="mt-2 text-caption text-bone-500">
                Only an administrator can change this.
              </p>
            )}
          </Panel>

          <Panel title="Sender identities">
            <ul className="mb-4 grid gap-3">
              {desk.senders.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-body-sm text-bone-100">{s.displayName}</p>
                    <p className="truncate text-caption text-bone-500">
                      {s.email}
                      {s.title ? ` · ${s.title}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill
                      tone={
                        s.status === "approved"
                          ? "positive"
                          : s.status === "pending"
                            ? "attention"
                            : "muted"
                      }
                    >
                      {s.status === "approved"
                        ? "Approved"
                        : s.status === "pending"
                          ? "Pending"
                          : "Revoked"}
                    </StatusPill>
                    {isAdmin && s.status === "pending" && (
                      <ActionForm
                        action={decideSenderAction}
                        hidden={{ senderId: s.id, status: "approved" }}
                        submit="Approve"
                        variant="ghost"
                        inline
                      />
                    )}
                    {s.status === "approved" && (
                      <ActionForm
                        action={decideSenderAction}
                        hidden={{ senderId: s.id, status: "revoked" }}
                        submit="Revoke"
                        variant="ghost"
                        inline
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <ActionForm action={createSenderAction} submit="Add sender" variant="ghost">
              <Field label="Name" htmlFor="si-name">
                <Input id="si-name" name="displayName" dense required />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Email" htmlFor="si-email">
                  <Input id="si-email" name="email" type="email" dense required />
                </Field>
                <Field label="Title" htmlFor="si-title" optional>
                  <Input id="si-title" name="title" dense />
                </Field>
              </div>
              <Field
                label="Postal address"
                htmlFor="si-address"
                hint="Required in every commercial email. Messages cannot be approved without it."
              >
                <Input id="si-address" name="postalAddress" dense />
              </Field>
            </ActionForm>
          </Panel>

          <Panel title={`Suppression list · ${desk.suppressions.length}`}>
            <ul className="mb-4 grid gap-2">
              {desk.suppressions.map((x) => (
                <li
                  key={x.id}
                  className="flex flex-wrap items-center justify-between gap-2 text-body-sm"
                >
                  <span className="min-w-0 truncate text-bone-200">
                    {x.value}{" "}
                    <span className="text-caption text-bone-500">
                      · {x.kind} · {SUPPRESSION_REASON_LABEL[x.reason]}
                    </span>
                  </span>
                  {isAdmin && (
                    <ActionForm
                      action={removeSuppressionAction}
                      hidden={{ suppressionId: x.id }}
                      submit="Remove"
                      variant="ghost"
                      inline
                    />
                  )}
                </li>
              ))}
            </ul>
            <ActionForm action={addSuppressionAction} submit="Suppress" variant="ghost">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Kind" htmlFor="su-kind">
                  <Select id="su-kind" name="kind" dense>
                    <option value="email">Email</option>
                    <option value="domain">Domain</option>
                    <option value="organization">Organization</option>
                  </Select>
                </Field>
                <Field label="Reason" htmlFor="su-reason">
                  <Select id="su-reason" name="reason" dense>
                    {SUPPRESSION_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {SUPPRESSION_REASON_LABEL[r]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="Value" htmlFor="su-value">
                <Input id="su-value" name="value" dense required />
              </Field>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </CommandPage>
  );
}
