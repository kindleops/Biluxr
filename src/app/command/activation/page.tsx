import Link from "next/link";
import { setActivationAction } from "@/app/command/launch-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { launchOps } from "@/lib/data";
import type { StatusTone } from "@/lib/domain/requests";
import { integrationStatus } from "@/lib/env";
import { formatDateTime } from "@/lib/format";
import { formatUsd } from "@/lib/ai/pricing";
import {
  ACTIVATION_GROUPS,
  ACTIVATION_GROUP_LABEL,
  ACTIVATION_ITEMS,
  ACTIVATION_STATUSES,
  ACTIVATION_STATUS_LABEL,
  activationSummary,
  activationView,
  type ActivationStatus,
} from "@/lib/launch/activation";

export const metadata = { title: "Activation" };

const TONE: Record<ActivationStatus, StatusTone> = {
  not_started: "neutral",
  in_progress: "active",
  waiting_external: "attention",
  done: "positive",
  not_applicable: "muted",
};

/**
 * The Founder Activation Desk. Every item says what is required, why, the next
 * action, its cost, owner and dependencies, and whether it blocks the first
 * paying member. Status changes only when the founder records it; "done" needs
 * evidence. The software never marks anything done.
 */
export default async function ActivationPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const identity = await requireStaff();
  const isFounder = identity.role === "admin";
  const { group } = await searchParams;
  const ops = await launchOps(identity);
  const view = activationView(await ops.activation());
  const budget = await ops.aiBudget().catch(() => null);
  const summary = activationSummary(view);
  const configured = new Map(integrationStatus().map((c) => [c.key, c.configured]));
  const title = (id: string) => ACTIVATION_ITEMS.find((i) => i.id === id)?.title ?? id;
  const groups = ACTIVATION_GROUPS.filter((g) => !group || g === group);

  return (
    <CommandPage eyebrow="Business" title="Activation">
      <div
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="activation-summary"
      >
        <Panel>
          <p className="text-label text-bone-500">Recorded as done</p>
          <p className="mt-1 font-display text-2xl text-bone-50">
            {summary.done} <span className="text-body-sm text-bone-500">of {summary.total}</span>
          </p>
        </Panel>
        <Panel>
          <p className="text-label text-bone-500">Open launch blockers</p>
          <p className="mt-1 font-display text-2xl text-bone-50">{summary.launchBlockers}</p>
        </Panel>
        <Panel>
          <p className="text-label text-bone-500">Can start now</p>
          <p className="mt-1 font-display text-2xl text-bone-50">{summary.actionable.length}</p>
        </Panel>
        <Panel>
          <p className="text-label text-bone-500">AI spend this month</p>
          {budget ? (
            <p className="mt-1 font-display text-2xl text-bone-50" data-testid="ai-budget">
              {formatUsd(budget.spentMicros)}{" "}
              <span className="text-body-sm text-bone-500">
                of {formatUsd(budget.capMicros)} · {budget.calls} calls
              </span>
            </p>
          ) : (
            <p className="mt-1 text-body-sm text-bone-500">Not readable; AI calls are refused.</p>
          )}
        </Panel>
      </div>

      <Panel title="Next actions" className="mb-6">
        <ol className="grid gap-1.5 text-body-sm" data-testid="activation-next">
          {summary.actionable.slice(0, 6).map((i) => (
            <li key={i.id} className="text-bone-200">
              <a
                href={`#${i.id}`}
                className="underline decoration-bone-600 underline-offset-4 hover:text-bone-50"
              >
                {i.title}
              </a>
              <span className="text-bone-500">
                {" "}
                — {i.nextAction}
                {i.blocksLaunch && " · blocks launch"}
              </span>
            </li>
          ))}
        </ol>
        {!isFounder && (
          <p className="mt-3 text-caption text-bone-500">Only the founder records progress here.</p>
        )}
      </Panel>

      <nav aria-label="Groups" className="mb-4 flex flex-wrap gap-2 text-caption">
        <Link
          href="/command/activation"
          className={`rounded-full px-3 py-1 shadow-[inset_0_0_0_1px_var(--line-subtle)] ${!group ? "text-bone-50" : "text-bone-400"}`}
        >
          All
        </Link>
        {ACTIVATION_GROUPS.map((g) => (
          <Link
            key={g}
            href={`/command/activation?group=${g}`}
            className={`rounded-full px-3 py-1 shadow-[inset_0_0_0_1px_var(--line-subtle)] ${group === g ? "text-bone-50" : "text-bone-400"}`}
          >
            {ACTIVATION_GROUP_LABEL[g]}
          </Link>
        ))}
      </nav>

      <div className="grid gap-6">
        {groups.map((g) => {
          const items = view.filter((v) => v.group === g);
          return (
            <Panel
              key={g}
              title={`${ACTIVATION_GROUP_LABEL[g]} · ${items.filter((i) => i.status === "done").length}/${items.length}`}
            >
              <ul className="grid gap-3">
                {items.map((i) => (
                  <li
                    key={i.id}
                    id={i.id}
                    data-testid="activation-item"
                    className="scroll-mt-24 rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-body-sm text-bone-100">
                          {i.title}
                          {i.blocksLaunch && (
                            <span className="ml-2 text-caption text-status-amber">
                              Blocks launch
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-caption text-bone-400">{i.required}</p>
                      </div>
                      <StatusPill tone={TONE[i.status]}>
                        {ACTIVATION_STATUS_LABEL[i.status]}
                      </StatusPill>
                    </div>
                    <dl className="mt-3 grid gap-1.5 text-caption sm:grid-cols-[8rem_1fr]">
                      <dt className="text-bone-500">Why</dt>
                      <dd className="text-bone-300">{i.why}</dd>
                      <dt className="text-bone-500">Next action</dt>
                      <dd className="text-bone-300">
                        {i.nextAction}
                        {i.link && (
                          <>
                            {" "}
                            <a
                              href={i.link.href}
                              className="text-bone-100 underline decoration-bone-600 underline-offset-4"
                              {...(i.link.href.startsWith("http")
                                ? { target: "_blank", rel: "noreferrer" }
                                : {})}
                            >
                              {i.link.label}
                            </a>
                          </>
                        )}
                      </dd>
                      <dt className="text-bone-500">Cost</dt>
                      <dd className="text-bone-300">{i.cost}</dd>
                      <dt className="text-bone-500">Owner</dt>
                      <dd className="text-bone-300">{i.owner}</dd>
                      {i.dependsOn.length > 0 && (
                        <>
                          <dt className="text-bone-500">Depends on</dt>
                          <dd className="text-bone-300">
                            {i.dependsOn.map(title).join(", ")}
                            {i.waitingOn.length > 0 && (
                              <span className="text-status-amber">
                                {" "}
                                · waiting on {i.waitingOn.map(title).join(", ")}
                              </span>
                            )}
                          </dd>
                        </>
                      )}
                      {i.needsAuthorization && (
                        <>
                          <dt className="text-bone-500">Authorization</dt>
                          <dd className="text-status-amber">{i.needsAuthorization}</dd>
                        </>
                      )}
                      {i.signal && (
                        <>
                          <dt className="text-bone-500">Detected</dt>
                          <dd className="text-bone-300">
                            {configured.get(i.signal)
                              ? "Credentials are set in this environment (status still needs recording)."
                              : "Not configured in this environment."}
                          </dd>
                        </>
                      )}
                      {(i.note || i.evidence) && (
                        <>
                          <dt className="text-bone-500">Recorded</dt>
                          <dd className="text-bone-300">
                            {i.note}
                            {i.evidence && (
                              <span className="text-bone-400"> · evidence: {i.evidence}</span>
                            )}
                            {i.updatedAt && (
                              <span className="text-bone-500">
                                {" "}
                                · {formatDateTime(i.updatedAt, "America/New_York")}
                              </span>
                            )}
                          </dd>
                        </>
                      )}
                    </dl>
                    {isFounder && (
                      <details className="mt-3 text-caption">
                        <summary className="cursor-pointer text-bone-400 hover:text-bone-200">
                          Record progress
                        </summary>
                        <ActionForm
                          action={setActivationAction}
                          hidden={{ itemId: i.id }}
                          submit="Save"
                          className="mt-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
                            <Field label="Status" htmlFor={`status-${i.id}`}>
                              <Select id={`status-${i.id}`} name="status" defaultValue={i.status}>
                                {ACTIVATION_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {ACTIVATION_STATUS_LABEL[s]}
                                  </option>
                                ))}
                              </Select>
                            </Field>
                            <Field label="Note" htmlFor={`note-${i.id}`}>
                              <Input id={`note-${i.id}`} name="note" defaultValue={i.note ?? ""} />
                            </Field>
                          </div>
                          <Field
                            label="Evidence"
                            htmlFor={`evidence-${i.id}`}
                            hint="Required for done: a filing number, a signed document's reference, a receipt."
                          >
                            <Input
                              id={`evidence-${i.id}`}
                              name="evidence"
                              defaultValue={i.evidence ?? ""}
                            />
                          </Field>
                        </ActionForm>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          );
        })}
      </div>
    </CommandPage>
  );
}
