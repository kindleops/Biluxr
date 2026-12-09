import Link from "next/link";
import { importBatchAction } from "@/app/command/launch-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { launchOps } from "@/lib/data";
import { BATCH_LABEL, BATCH_TONE } from "@/lib/outreach/batch-labels";
import { formatDateTime } from "@/lib/format";
import { complianceChecks, complianceStatus } from "@/lib/outreach/compliance";
import { PREPARED_SETS, type PreparedSet } from "@/lib/outreach/queue";

export const metadata = { title: "Outreach batches" };

/**
 * Outreach the founder authorizes as a defined batch. The research team's
 * prepared queue is imported as drafts; each draft needs a second person's
 * approval; the founder authorizes the batch with a note. Nothing here sends
 * email: an authorized message is sent by a person from their own mailbox and
 * then recorded.
 */
export default async function BatchesPage() {
  const identity = await requireStaff();
  const batches = await (await launchOps(identity)).batches();
  const today = new Date().toISOString().slice(0, 10);

  return (
    <CommandPage eyebrow="Partnership Command" title="Outreach batches">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <Panel title={`Batches (${batches.length})`}>
          {batches.length === 0 ? (
            <p className="text-body-sm text-bone-500">
              No batches yet. Import a prepared set to start one. Importing creates drafts only.
            </p>
          ) : (
            <ul className="grid gap-2" data-testid="batch-list">
              {batches.map((b) => (
                <li
                  key={b.id}
                  className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/command/partnerships/outreach/batches/${b.id}`}
                        className="decoration-bone-700 text-body-sm text-bone-100 underline underline-offset-4 hover:text-bone-50"
                      >
                        {b.name}
                      </Link>
                      <p className="mt-0.5 text-caption text-bone-500">
                        {b.counts.draft} draft · {b.counts.approved} approved · {b.counts.sent} sent
                        {b.counts.cancelled > 0 && ` · ${b.counts.cancelled} cancelled`}
                        {b.authorizedAt &&
                          ` · authorized ${formatDateTime(b.authorizedAt, "America/New_York")} by ${b.authorizedByName ?? "the founder"}`}
                      </p>
                    </div>
                    <StatusPill tone={BATCH_TONE[b.status]}>{BATCH_LABEL[b.status]}</StatusPill>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Prepared by research">
          <p className="mb-4 text-caption text-bone-500">
            Individually written for each organization, with sources, contacts checked on the
            organization&apos;s own site, a commercial objective and a follow-up plan. Import a
            range as a batch; nothing is sent.
          </p>
          <ul className="grid gap-4">
            {(Object.keys(PREPARED_SETS) as PreparedSet[]).map((key) => {
              const set = PREPARED_SETS[key];
              const statuses = set.drafts.map((d) =>
                complianceStatus(
                  complianceChecks({
                    subject: d.subject,
                    body: d.body,
                    recipientEmail: d.recipientEmail,
                    recipientChannel: d.recipientChannel,
                    evidenceCount: d.evidence.length,
                  }).filter((c) => c.key !== "sender"),
                ),
              );
              const blocked = statuses.filter((s) => s === "blocked").length;
              return (
                <li
                  key={key}
                  className="rounded-md bg-ink-950 p-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  data-testid="prepared-set"
                >
                  <p className="text-body-sm text-bone-100">
                    {set.label} · {set.drafts.length} drafts
                  </p>
                  <p className="mt-0.5 text-caption text-bone-500">
                    {blocked
                      ? `${blocked} need changes before approval`
                      : "No blocking issues before a sender is assigned"}
                    {" · "}
                    {set.drafts
                      .slice(0, 3)
                      .map((d) => d.organization)
                      .join(", ")}
                    {set.drafts.length > 3 && "…"}
                  </p>
                  <ActionForm
                    action={importBatchAction}
                    hidden={{ set: key }}
                    submit="Import as a batch"
                    className="mt-3"
                  >
                    <Field label="Batch name" htmlFor={`name-${key}`}>
                      <Input
                        id={`name-${key}`}
                        name="name"
                        defaultValue={`${set.label} — ${today}`}
                      />
                    </Field>
                    <div className="grid grid-cols-2 gap-3">
                      <Field label="From rank" htmlFor={`from-${key}`}>
                        <Input
                          id={`from-${key}`}
                          name="from"
                          inputMode="numeric"
                          defaultValue="1"
                        />
                      </Field>
                      <Field label="To rank" htmlFor={`to-${key}`}>
                        <Input
                          id={`to-${key}`}
                          name="to"
                          inputMode="numeric"
                          defaultValue={String(Math.min(5, set.drafts.length))}
                        />
                      </Field>
                    </div>
                  </ActionForm>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </CommandPage>
  );
}
