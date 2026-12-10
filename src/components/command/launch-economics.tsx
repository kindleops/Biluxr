import { Panel } from "@/components/command/page";
import { cn } from "@/lib/cn";
import {
  BUDGET_SCENARIOS,
  COSTS_VERIFIED_ON,
  FOUNDING_OFFERS,
  breakEven,
  budgetTotal,
  contributionPerMember,
  feeSensitivity,
  firstYearTiming,
} from "@/lib/economics/launch";

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

/**
 * The founding-cohort launch plan: offers for the founder's decision, three
 * sourced first-year budgets, break-even and its sensitivity, and the
 * difference between cash, recognized revenue and run rate.
 */
export function LaunchEconomics({ liveCashMinor }: { liveCashMinor: number | null }) {
  const plans = BUDGET_SCENARIOS.map((s) => ({
    s,
    total: budgetTotal(s),
    be: breakEven(s),
    sens: feeSensitivity(s),
  }));
  const founding = FOUNDING_OFFERS[0]!;
  const timing = firstYearTiming(founding.seats, founding.annualFee, 14);

  return (
    <section className="mb-10" data-testid="launch-economics">
      <h2 className="mb-2 font-display text-xl text-bone-50">Founding launch plan</h2>
      <p className="mb-2 max-w-3xl text-body-sm text-bone-400">
        The scenario break-evens below count no founder time; read them with the corrected model
        that follows.
      </p>
      <p className="mb-4 max-w-3xl text-body-sm text-bone-400">
        Cash collected (live payments only):{" "}
        <span className="text-bone-50" data-testid="cash-collected">
          {liveCashMinor === null ? "not readable" : usd(liveCashMinor / 100)}
        </span>
        . Everything else on this page is a model. Costs cite research verified {COSTS_VERIFIED_ON};
        supplier commission is left out of break-even because no partner agreement exists.
      </p>

      <Panel title="Founding offers (for the founder's decision; not published)" className="mb-6">
        <div className="grid gap-4 px-4 py-4 md:grid-cols-3">
          {FOUNDING_OFFERS.map((o) => (
            <div key={o.slug} className="grid content-start gap-1.5 text-body-sm">
              <p className="text-bone-50">{o.name}</p>
              <p className="text-bone-200">
                {usd(o.annualFee)} a year
                {o.initiationFee ? ` + ${usd(o.initiationFee)} initiation` : ", no initiation"}
              </p>
              <p className="text-caption text-bone-500">
                {o.seats} {o.seats === 1 ? "seat" : "seats"} · about {o.serviceHours} service hours
                a year · {o.term}
              </p>
              <ul className="mt-1 grid gap-0.5 text-caption text-bone-400">
                {o.includes.map((x) => (
                  <li key={x}>+ {x}</li>
                ))}
                {o.limits.map((x) => (
                  <li key={x} className="text-bone-500">
                    − {x}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="First-year budget, break-even and sensitivity" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Scenario</th>
                <th className="px-3 py-3 font-normal">First-year cost</th>
                <th className="px-3 py-3 font-normal">Break-even (all Founding)</th>
                <th className="px-3 py-3 font-normal">On cohort mix</th>
                <th className="px-3 py-3 font-normal">Hours needed / capacity</th>
                <th className="px-4 py-3 font-normal">Fee −25% … +25%</th>
              </tr>
            </thead>
            <tbody>
              {plans.map(({ s, total, be, sens }) => (
                <tr key={s.id} className="border-b border-white/[0.04] align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-bone-50">{s.name}</p>
                    <p className="max-w-[18rem] text-caption text-bone-500">{s.note}</p>
                  </td>
                  <td className="px-3 py-3 text-bone-200">
                    {usd(total.known)}
                    {total.unpriced.length > 0 && (
                      <p className="max-w-[14rem] text-caption text-status-clay">
                        Plus unpriced: {total.unpriced.join("; ")}
                      </p>
                    )}
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3",
                      be.withinCohort ? "text-bone-50" : "text-status-clay",
                    )}
                  >
                    {be.members ?? "—"} members
                    <p className="text-caption text-bone-500">of {be.seats} founding seats</p>
                  </td>
                  <td className="px-3 py-3 text-bone-300">{be.membersOnCohortMix ?? "—"}</td>
                  <td className="px-3 py-3 text-bone-300">
                    {be.serviceHoursAtBreakEven ?? "—"} / {be.capacityHours}
                  </td>
                  <td className="px-4 py-3 text-caption text-bone-300">
                    {sens.map((x) => x.members ?? "—").join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-2 border-t border-white/[0.05] px-4 py-3 text-caption text-bone-500">
          <p>
            Contribution per Founding member before fixed costs (moderate):{" "}
            {usd(contributionPerMember(founding, BUDGET_SCENARIOS[1]!).contribution)}, after payment
            processing, the member card and {founding.serviceHours} service hours.
          </p>
          <details>
            <summary className="cursor-pointer text-bone-400">Budget lines and sources</summary>
            {plans.map(({ s }) => (
              <div key={s.id} className="mt-3">
                <p className="text-bone-300">{s.name}</p>
                <ul className="grid gap-0.5">
                  {s.lines.map((l) => (
                    <li key={l.label}>
                      {l.label}: {l.amount === null ? "unpriced" : usd(l.amount)}
                      {l.basis && ` — ${l.basis}`}{" "}
                      <span className="text-bone-600">[{l.sources.join(", ")}]</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </details>
        </div>
      </Panel>

      <Panel title="Cash, recognized revenue and run rate are different numbers">
        <p className="px-4 pt-4 text-caption text-bone-500">
          Illustration: all {founding.seats} Founding seats sign, one every two weeks, each paying{" "}
          {usd(founding.annualFee)} up front.
        </p>
        <dl className="grid grid-cols-1 gap-3 px-4 py-4 text-body-sm sm:grid-cols-3">
          <div>
            <dt className="text-caption text-bone-500">Cash collected in year one</dt>
            <dd className="text-bone-100">{usd(timing.cash)}</dd>
          </div>
          <div>
            <dt className="text-caption text-bone-500">Revenue recognized in year one</dt>
            <dd className="text-bone-100">{usd(timing.recognized)}</dd>
          </div>
          <div>
            <dt className="text-caption text-bone-500">Annualized run rate at year end</dt>
            <dd className="text-bone-100">{usd(timing.runRate)}</dd>
          </div>
        </dl>
      </Panel>
    </section>
  );
}
