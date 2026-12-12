import { decideOutreachPolicyAction } from "@/app/command/commercial-actions";
import { Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Textarea } from "@/components/ui/field";
import type { OutreachPolicyState } from "@/lib/data/ops/commercial";
import { formatDateTime } from "@/lib/format";
import { FOUNDER_LED_POLICY as P } from "@/lib/outreach/founder-led";

/**
 * Phase VII: the one explicit decision on the founder-led route. Shows the
 * exact policy, its recorded state, and (for the founder) adopt or withdraw.
 */
export function FounderLedPolicyPanel({
  policy,
  isAdmin,
}: {
  policy: OutreachPolicyState;
  isAdmin: boolean;
}) {
  const last = policy.decisions[0];
  return (
    <div data-testid="founder-led-policy">
      <Panel title={`Proposed policy · ${P.title}`}>
        <p className="text-body-sm text-bone-200">
          Status:{" "}
          <span
            data-testid="founder-led-status"
            className={policy.founderLedActive ? "text-status-moss" : "text-status-amber"}
          >
            {policy.founderLedActive
              ? "adopted"
              : last
                ? "withdrawn: a second person approves every message"
                : "not adopted: a second person approves every message"}
          </span>
          {last && ` · ${last.decision} ${formatDateTime(last.decidedAt)}: ${last.note}`}
        </p>
        <p className="mt-3 text-body-sm text-bone-300">{P.summary}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {(
            [
              ["Covers", P.covers],
              ["Requires, every time", P.requires],
              ["Never covers", P.excludes],
            ] as const
          ).map(([label, list]) => (
            <div key={label}>
              <p className="text-label text-bone-500">{label}</p>
              <ul className="mt-1 list-disc pl-5 text-caption text-bone-300">
                {list.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-3 text-caption text-bone-500">{P.withdraw}</p>
        {isAdmin && (
          <ActionForm
            action={decideOutreachPolicyAction}
            hidden={{ decision: policy.founderLedActive ? "withdrawn" : "adopted" }}
            submit={policy.founderLedActive ? "Withdraw the policy" : "Adopt the policy"}
            variant={policy.founderLedActive ? "ghost" : "secondary"}
            className="mt-4"
          >
            <Field
              label="Your decision, in a sentence"
              htmlFor="policy-note"
              hint={
                policy.founderLedActive
                  ? undefined
                  : "Adopting needs a sign-in within the last 15 minutes."
              }
            >
              <Textarea id="policy-note" name="note" rows={2} />
            </Field>
          </ActionForm>
        )}
      </Panel>
    </div>
  );
}
