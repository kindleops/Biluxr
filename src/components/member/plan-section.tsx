"use client";

import { useActionState, useState } from "react";
import { decideStepAction } from "@/app/app/experience-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { cn } from "@/lib/cn";
import type { RequestPlanStep } from "@/lib/data/ops/experience";
import { formatDateTime, formatMoney } from "@/lib/format";
import { IDLE } from "@/lib/forms/state";
import {
  PLAN_STATE_LABEL,
  STEP_CATEGORY_LABEL,
  STEP_STATE_MEMBER_LABEL,
  STEP_TONE,
  planState,
} from "@/lib/orchestration/plan";
import { AVAILABILITY_DESCRIPTION, AVAILABILITY_LABEL } from "@/lib/suppliers/types";

/**
 * The member's view of their plan: only steps the concierge has shown them.
 * Each step is approved on its own; approving is not booking.
 */
export function PlanSection({
  requestId,
  steps,
  timezone,
}: {
  requestId: string;
  steps: RequestPlanStep[];
  timezone: string;
}) {
  if (steps.length === 0) return null;
  const state = planState(steps);
  const title = (id: string) => steps.find((s) => s.id === id)?.title;
  return (
    <section aria-labelledby="plan" data-testid="member-plan">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 id="plan" className="text-label text-bone-400">
          Your plan
        </h2>
        <span className="text-caption text-bone-500">{PLAN_STATE_LABEL[state]}</span>
      </div>
      <p className="mb-5 text-body-sm text-bone-400">
        Approve each part when it suits you. Approving asks your concierge to request it; nothing is
        booked until the provider confirms, and you will see the confirmation here.
      </p>
      <ol className="grid gap-3">
        {steps.map((s) => (
          <li
            key={s.id}
            data-testid="member-plan-step"
            className={cn(
              "rounded-lg bg-ink-900 px-5 py-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]",
              s.state === "cancelled" && "opacity-60",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-caption text-bone-500">{STEP_CATEGORY_LABEL[s.category]}</p>
                <p className="mt-1 text-body text-bone-50">{s.title}</p>
                <p className="mt-1 text-caption text-bone-400">
                  {s.startsAt ? formatDateTime(s.startsAt, timezone) : "Time to be confirmed"}
                  {s.provider && ` · ${s.provider}`}
                  {s.estimate && ` · about ${formatMoney(s.estimate)}`}
                </p>
                {s.operator && (
                  <p className="mt-1 text-caption text-bone-400">
                    Operated by {s.operator.name}. Biluxr arranges the flight; it does not operate
                    aircraft.
                  </p>
                )}
                {s.quoteExpiresAt && s.state === "awaiting_member" && (
                  <p className="mt-1 text-caption text-bone-400">
                    Quote valid until {formatDateTime(s.quoteExpiresAt, timezone)}
                  </p>
                )}
                {s.detail && <p className="mt-2 text-body-sm text-bone-300">{s.detail}</p>}
                {s.dependsOn.length > 0 && (
                  <p className="mt-1 text-caption text-bone-600">
                    Arranged after{" "}
                    {s.dependsOn.map(title).filter(Boolean).join(", ") || "an earlier step"}
                  </p>
                )}
                <p
                  className="mt-2 text-caption text-bone-500"
                  title={AVAILABILITY_DESCRIPTION[s.availabilityClass]}
                >
                  {AVAILABILITY_LABEL[s.availabilityClass]} —{" "}
                  {AVAILABILITY_DESCRIPTION[s.availabilityClass]}
                </p>
                {s.confirmationNumber && (
                  <p className="mt-1 font-mono text-caption text-bone-300">
                    Confirmation {s.confirmationNumber}
                  </p>
                )}
              </div>
              <StatusPill tone={STEP_TONE[s.state]}>{STEP_STATE_MEMBER_LABEL[s.state]}</StatusPill>
            </div>
            {s.state === "awaiting_member" && <Decide requestId={requestId} stepId={s.id} />}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Decide({ requestId, stepId }: { requestId: string; stepId: string }) {
  const [state, action, pending] = useActionState(decideStepAction, IDLE);
  const [revising, setRevising] = useState(false);
  return (
    <form action={action} className="mt-4 grid gap-3">
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="stepId" value={stepId} />
      {revising && (
        <Textarea
          name="note"
          rows={2}
          aria-label="What would you like changed?"
          placeholder="What would you like changed?"
        />
      )}
      <div className="flex flex-wrap items-center gap-3">
        {revising ? (
          <>
            <Button
              type="submit"
              name="decision"
              value="revise"
              size="sm"
              variant="secondary"
              pending={pending}
            >
              Send to my concierge
            </Button>
            <Button type="button" size="sm" variant="quiet" onClick={() => setRevising(false)}>
              Back
            </Button>
          </>
        ) : (
          <>
            <Button
              type="submit"
              name="decision"
              value="approve"
              size="sm"
              variant="primary"
              pending={pending}
            >
              Approve
            </Button>
            <Button type="button" size="sm" variant="quiet" onClick={() => setRevising(true)}>
              Ask for changes
            </Button>
          </>
        )}
        {state.status !== "idle" && state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={cn(
              "text-caption",
              state.status === "error" ? "text-status-clay" : "text-status-moss",
            )}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
