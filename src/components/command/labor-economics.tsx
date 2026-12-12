import { Panel } from "@/components/command/page";
import {
  aiCostPerRequest,
  ARCHETYPES,
  hiringThresholds,
  laborTable,
  MEASUREMENT_PROTOCOL,
  simulate,
  STAGES,
  type StageClass,
} from "@/lib/economics/labor";
import { capitalSummary, totalsByGate } from "@/lib/economics/gates";

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const CLASS_LABEL: Record<StageClass, string> = {
  "ai-draft": "AI drafts, a person decides",
  "ai-assist": "A person, AI assists",
  human: "People only",
  waiting: "Waiting",
};
const TIER_LABEL = { founding: "Founding", black: "Black", private: "Private" } as const;
const SCENARIO_LABEL = (r: number) => (r === 0 ? "No AI (baseline)" : `${r * 100}% hypothesis`);

/**
 * Concierge labour and the budget by gate. Every figure is computed from
 * stated assumptions; none is a measurement. The reductions are hypotheses.
 */
export function LaborEconomics() {
  const table = laborTable();
  const base = hiringThresholds(0);
  const half = hiringThresholds(0.5);
  const gates = totalsByGate();
  const capital = capitalSummary();

  return (
    <section className="mb-10" data-testid="labor-economics">
      <h2 className="mb-2 font-display text-xl text-bone-50">Concierge labour</h2>
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        A simulation over planning assumptions, not a measurement: no timed AI run has been made and
        no member request exists. The 25, 50 and 75 percent reductions are hypotheses about the
        stages AI can draft or assist; they are not demonstrated savings.
      </p>

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Fifteen stages of a request">
          <ol className="grid gap-1 text-caption">
            {STAGES.map((s, i) => (
              <li key={s.key} className="grid grid-cols-[1.5rem_10rem_1fr] gap-2">
                <span className="text-bone-500">{i + 1}</span>
                <span className="text-bone-200">{s.label}</span>
                <span className="text-bone-400">
                  {CLASS_LABEL[s.cls]} — {s.why}
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="Per request (baseline → 50% hypothesis)">
          <div className="overflow-x-auto">
            <table className="w-full text-caption">
              <thead className="text-left text-bone-500">
                <tr>
                  <th className="py-1 pr-3 font-normal">Request</th>
                  <th className="py-1 pr-3 font-normal">Person-minutes</th>
                  <th className="py-1 pr-3 font-normal">Waiting (h)</th>
                  <th className="py-1 pr-3 font-normal">Elapsed (h)</th>
                  <th className="py-1 font-normal">Rework</th>
                </tr>
              </thead>
              <tbody className="text-bone-300">
                {ARCHETYPES.map((a) => {
                  const b = simulate(a, 0);
                  const h = simulate(a, 0.5);
                  return (
                    <tr key={a.key} className="border-t border-white/[0.05]">
                      <td className="py-1 pr-3 text-bone-200">{a.label}</td>
                      <td className="py-1 pr-3">
                        {b.humanMinutes} → {h.humanMinutes}
                        <span className="text-bone-500"> (review {h.reviewMinutes})</span>
                      </td>
                      <td className="py-1 pr-3">{b.waitingHours}</td>
                      <td className="py-1 pr-3">
                        {b.elapsedHours} → {h.elapsedHours}
                      </td>
                      <td className="py-1">{Math.round(b.exceptionShare * 100)}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-caption text-bone-500">
            Waiting on suppliers and members dominates elapsed time, so AI shortens a request far
            less than it shortens the work. AI cost is about {usd(aiCostPerRequest())} per request
            at list prices.
          </p>
        </Panel>
      </div>

      <Panel title="By tier" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-caption" data-testid="labor-table">
            <thead className="text-left text-bone-500">
              <tr>
                <th className="py-1 pr-3 font-normal">Tier</th>
                <th className="py-1 pr-3 font-normal">Scenario</th>
                <th className="py-1 pr-3 font-normal">Hours / member / yr</th>
                <th className="py-1 pr-3 font-normal">Members per concierge</th>
                <th className="py-1 pr-3 font-normal">AI / member</th>
                <th className="py-1 pr-3 font-normal">Labour / member</th>
                <th className="py-1 pr-3 font-normal">Contribution</th>
                <th className="py-1 font-normal">Staff to cover the hours</th>
              </tr>
            </thead>
            <tbody className="text-bone-300">
              {table.map((t) => (
                <tr key={`${t.slug}-${t.reduction}`} className="border-t border-white/[0.05]">
                  <td className="py-1 pr-3 text-bone-200">{TIER_LABEL[t.slug]}</td>
                  <td className="py-1 pr-3">{SCENARIO_LABEL(t.reduction)}</td>
                  <td className="py-1 pr-3">{t.hoursPerMember}</td>
                  <td className="py-1 pr-3">{t.membersPerConcierge}</td>
                  <td className="py-1 pr-3">{usd(t.aiCostPerMember)}</td>
                  <td className="py-1 pr-3">{usd(t.labourPerMember)}</td>
                  <td className="py-1 pr-3">{usd(t.contribution)}</td>
                  <td className="py-1">{t.coverageStaff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-3 grid gap-1 text-caption text-bone-400">
          <li>
            The founder alone can serve about {base.firstConciergeAtFoundingMembers - 1} Founding
            members at baseline ({half.firstConciergeAtFoundingMembers - 1} if the 50% hypothesis
            proves true); the first concierge is needed at member{" "}
            {base.firstConciergeAtFoundingMembers}.
          </li>
          <li>
            Coverage, not load, decides Black and Private: their promised hours need{" "}
            {base.blackRequiresStaffBeforeSale} and {base.privateRequiresStaffBeforeSale} people on
            rota before the first sale, whatever AI saves. Neither is offered until they exist.
          </li>
          <li>
            After hours, Founding promises best effort on active-trip disruptions only; the founder
            is on call.
          </li>
        </ul>
      </Panel>

      <Panel title="How to replace assumptions with measurements" className="mb-10">
        <ol className="list-decimal pl-5 text-caption text-bone-400">
          {MEASUREMENT_PROTOCOL.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      </Panel>

      <h2 className="mb-2 font-display text-xl text-bone-50">Capital sequence</h2>
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Each cost sits at the milestone that makes it necessary. Before the first conversation:{" "}
        {usd(capital.beforeDiscussions)}. Before the first paying member:{" "}
        {usd(capital.beforeFirstMember)} cash
        {capital.unpricedBeforeFirstMember > 0 &&
          ` plus ${capital.unpricedBeforeFirstMember} unpriced (security review)`}
        . Counsel, registration and insurance stay before fees are accepted; dinners and cards are
        discretionary.
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="budget-gates">
        {gates.map((g) => (
          <Panel key={g.id} title={g.label}>
            <p className="mb-1 text-caption text-bone-500">{g.milestone}</p>
            <p className="mb-2 text-body-sm text-bone-100">
              {usd(g.cash)} cash
              {g.imputed > 0 && (
                <span className="text-bone-500"> · {usd(g.imputed)} founder time (imputed)</span>
              )}
              {g.unpriced > 0 && <span className="text-bone-500"> · {g.unpriced} unpriced</span>}
            </p>
            <ul className="grid gap-1 text-caption">
              {g.lines.map((l) => (
                <li key={l.label}>
                  <span className="text-bone-200">{l.label}</span>{" "}
                  <span className="text-bone-400">
                    {l.amount === null ? "unpublished" : usd(l.amount)}
                  </span>
                  <span className="block text-bone-500">{l.why}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </section>
  );
}
