import {
  addStepAction,
  clearReviewAction,
  moveStepAction,
  verifyOperatorAction,
} from "@/app/command/experience-actions";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import type { PlanEvent, RequestPlanStep } from "@/lib/data/ops/experience";
import { formatDateTime, formatMoney } from "@/lib/format";
import {
  PLAN_STATE_LABEL,
  STEP_CATEGORY_LABEL,
  STEP_STATE_STAFF_LABEL,
  STEP_TONE,
  nextActions,
  planState,
  sourcingBlock,
  validatePlan,
} from "@/lib/orchestration/plan";
import { AVAILABILITY_LABEL, SUPPLIER_CATEGORIES } from "@/lib/suppliers/types";

/**
 * The concierge's view of a request as a plan: steps with dependencies, each
 * with its own approval and booking state. Staff draft and move steps; only
 * the member approves; nothing is confirmed without the supplier's reference.
 */
export function PlanPanel({
  requestId,
  steps,
  events,
  timezone,
  open,
}: {
  requestId: string;
  steps: RequestPlanStep[];
  events: PlanEvent[];
  timezone: string;
  open: boolean;
}) {
  const state = planState(steps);
  const problems = steps.length ? validatePlan(steps) : [];
  const actions = problems.some((p) => p.startsWith("cycle") || p.includes("unknown"))
    ? []
    : nextActions(steps);
  const title = (id: string) => steps.find((s) => s.id === id)?.title ?? "an earlier step";
  const hidden = (s: RequestPlanStep) => ({ stepId: s.id, requestId });

  return (
    <div className="grid gap-5" data-testid="plan-panel">
      {steps.length === 0 ? (
        <p className="text-body-sm text-bone-500">
          No plan yet. Break the request into steps — flight, transfer, stay, dinner — and send each
          to the member for approval. A plan is a proposal until each step is confirmed.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill
              tone={
                state === "confirmed"
                  ? "positive"
                  : state === "needs_attention"
                    ? "negative"
                    : "neutral"
              }
            >
              {PLAN_STATE_LABEL[state]}
            </StatusPill>
            <span className="text-caption text-bone-500">
              {steps.filter((s) => s.state === "confirmed").length} of{" "}
              {steps.filter((s) => s.state !== "cancelled").length} confirmed
            </span>
          </div>
          {problems.length > 0 && (
            <ul className="grid gap-1 text-caption text-status-amber">
              {problems.map((p) => (
                <li key={p}>Timing: {p.replace(/[0-9a-f-]{36}/g, (id) => title(id))}</li>
              ))}
            </ul>
          )}
          {actions.length > 0 && (
            <div className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
              <p className="text-label text-bone-500">Next</p>
              <ul className="mt-2 grid gap-1 text-body-sm">
                {actions.map((a) => (
                  <li key={`${a.stepId}-${a.what}`} className="text-bone-200">
                    <span className="text-bone-500">
                      {a.who === "member" ? "Member · " : "Concierge · "}
                    </span>
                    {a.what}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ol className="grid gap-2">
            {steps.map((s) => (
              <li
                key={s.id}
                data-testid="plan-step"
                className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-body-sm text-bone-100">
                      <span className="text-bone-500">{STEP_CATEGORY_LABEL[s.category]} · </span>
                      {s.title}
                    </p>
                    <p className="mt-0.5 text-caption text-bone-500">
                      {s.startsAt ? formatDateTime(s.startsAt, timezone) : "Time to be set"}
                      {s.provider && ` · ${s.provider}`}
                      {s.estimate && ` · est. ${formatMoney(s.estimate)}`}
                      {` · ${AVAILABILITY_LABEL[s.availabilityClass]}`}
                      {s.confirmationNumber && ` · ref ${s.confirmationNumber}`}
                    </p>
                    {s.operator && (
                      <p className="mt-0.5 text-caption text-bone-500">
                        Operated by {s.operator.name} · certificate {s.operator.certificate}
                        {s.operator.verifiedAt
                          ? ` · checked ${formatDateTime(s.operator.verifiedAt, timezone)}`
                          : " · not checked"}
                      </p>
                    )}
                    {s.quoteExpiresAt && (
                      <p className="mt-0.5 text-caption text-bone-500">
                        Quote valid until {formatDateTime(s.quoteExpiresAt, timezone)}
                      </p>
                    )}
                    {s.dependsOn.length > 0 && (
                      <p className="mt-0.5 text-caption text-bone-600">
                        After {s.dependsOn.map(title).join(", ")}
                      </p>
                    )}
                  </div>
                  <StatusPill tone={STEP_TONE[s.state]}>
                    {STEP_STATE_STAFF_LABEL[s.state]}
                  </StatusPill>
                </div>
                {s.needsReview && s.state !== "cancelled" && (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-caption text-status-amber">
                    <span>Review needed: {s.reviewReason ?? "a step it depends on changed"}.</span>
                    <ActionForm
                      action={clearReviewAction}
                      hidden={hidden(s)}
                      submit="Mark reviewed"
                      variant="quiet"
                      inline
                    />
                  </div>
                )}
                {open && ["proposed", "approved"].includes(s.state) && sourcingBlock(s) && (
                  <p className="mt-3 text-caption text-status-amber">{sourcingBlock(s)}</p>
                )}
                {open &&
                  s.category === "aviation" &&
                  ["proposed", "declined"].includes(s.state) && (
                    <ActionForm
                      action={verifyOperatorAction}
                      hidden={hidden(s)}
                      submit="Record verified operator"
                      variant="quiet"
                      inline
                    >
                      <Input
                        name="name"
                        aria-label="Operating carrier"
                        placeholder="Operating carrier"
                        defaultValue={s.operator?.name ?? ""}
                        className="w-48"
                      />
                      <Input
                        name="certificate"
                        aria-label="Air carrier certificate"
                        placeholder="Certificate no."
                        defaultValue={s.operator?.certificate ?? ""}
                        className="w-36"
                      />
                      <Checkbox name="checked" label="Checked against the regulator's record" />
                    </ActionForm>
                  )}
                {open && s.state !== "cancelled" && (
                  <div className="mt-3 flex flex-wrap items-end gap-2">
                    {s.state === "proposed" && (
                      <ActionForm
                        action={moveStepAction}
                        hidden={{ ...hidden(s), to: "awaiting_member" }}
                        submit="Send for approval"
                        inline
                      />
                    )}
                    {s.state === "awaiting_member" && (
                      <ActionForm
                        action={moveStepAction}
                        hidden={{ ...hidden(s), to: "proposed" }}
                        submit="Withdraw to proposal"
                        variant="quiet"
                        inline
                      />
                    )}
                    {s.state === "approved" && (
                      <ActionForm
                        action={moveStepAction}
                        hidden={{ ...hidden(s), to: "requested" }}
                        submit="Mark requested"
                        inline
                      />
                    )}
                    {s.state === "requested" && (
                      <>
                        <ActionForm
                          action={moveStepAction}
                          hidden={{ ...hidden(s), to: "confirmed" }}
                          submit="Confirm"
                          inline
                        >
                          <Input
                            name="confirmationNumber"
                            aria-label="Supplier reference"
                            placeholder="Supplier reference"
                            className="w-44"
                          />
                        </ActionForm>
                        <ActionForm
                          action={moveStepAction}
                          hidden={{ ...hidden(s), to: "declined" }}
                          submit="Provider declined"
                          variant="quiet"
                          inline
                        />
                      </>
                    )}
                    {s.state === "declined" && (
                      <ActionForm
                        action={moveStepAction}
                        hidden={{ ...hidden(s), to: "proposed" }}
                        submit="Return to proposal"
                        inline
                      />
                    )}
                    <ActionForm
                      action={moveStepAction}
                      hidden={{ ...hidden(s), to: "cancelled" }}
                      submit="Cancel step"
                      variant="quiet"
                      inline
                    />
                  </div>
                )}
              </li>
            ))}
          </ol>
          {events.length > 0 && (
            <details className="text-caption text-bone-500">
              <summary className="cursor-pointer hover:text-bone-300">
                Plan history ({events.length})
              </summary>
              <ol className="mt-2 grid gap-1">
                {events.map((e) => (
                  <li key={e.id}>
                    {formatDateTime(e.createdAt, timezone)} · {title(e.stepId)} →{" "}
                    {STEP_STATE_STAFF_LABEL[e.toState]}
                    {e.actorName && ` · ${e.actorName}`}
                    {e.note && <span className="text-bone-300"> — “{e.note}”</span>}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </>
      )}
      {open && (
        <details className="rounded-md shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <summary className="cursor-pointer px-4 py-3 text-body-sm text-bone-200 hover:text-bone-50">
            Add a step
          </summary>
          <div className="px-4 pb-4">
            <ActionForm
              action={addStepAction}
              hidden={{ requestId }}
              submit="Add as proposal"
              variant="primary"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Kind" htmlFor="step-category">
                  <Select id="step-category" name="category" defaultValue="hotel">
                    {SUPPLIER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {STEP_CATEGORY_LABEL[c]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Title" htmlFor="step-title">
                  <Input
                    id="step-title"
                    name="title"
                    placeholder="Seven nights on the water, Cap Ferrat"
                  />
                </Field>
                <Field label="Starts" htmlFor="step-starts">
                  <Input id="step-starts" name="startsAt" type="datetime-local" />
                </Field>
                <Field label="Ends" htmlFor="step-ends">
                  <Input id="step-ends" name="endsAt" type="datetime-local" />
                </Field>
                <Field label="Provider" htmlFor="step-provider" hint="Shown to the member">
                  <Input id="step-provider" name="provider" />
                </Field>
                <Field
                  label="Reliability"
                  htmlFor="step-class"
                  hint="Verified only when the supplier confirms"
                >
                  <Select id="step-class" name="availabilityClass" defaultValue="request">
                    {(["request", "indicative", "editorial", "member_benefit"] as const).map(
                      (c) => (
                        <option key={c} value={c}>
                          {AVAILABILITY_LABEL[c]}
                        </option>
                      ),
                    )}
                  </Select>
                </Field>
                <Field
                  label="Estimate"
                  htmlFor="step-estimate"
                  hint="Whole units; an estimate, not a quote"
                >
                  <Input id="step-estimate" name="estimateMajor" inputMode="decimal" />
                </Field>
                <Field label="Currency" htmlFor="step-currency">
                  <Input id="step-currency" name="currency" defaultValue="USD" maxLength={3} />
                </Field>
                <Field
                  label="Quote valid until"
                  htmlFor="step-quote"
                  hint="If the supplier gave one"
                >
                  <Input id="step-quote" name="quoteExpiresAt" type="datetime-local" />
                </Field>
              </div>
              <Field label="Detail" htmlFor="step-detail">
                <Textarea id="step-detail" name="detail" rows={2} />
              </Field>
              {steps.filter((s) => s.state !== "cancelled").length > 0 && (
                <fieldset className="grid gap-2">
                  <legend className="text-label mb-1 text-bone-500">Depends on</legend>
                  {steps
                    .filter((s) => s.state !== "cancelled")
                    .map((s) => (
                      <Checkbox key={s.id} name="dependsOn" value={s.id} label={s.title} />
                    ))}
                </fieldset>
              )}
            </ActionForm>
          </div>
        </details>
      )}
    </div>
  );
}
