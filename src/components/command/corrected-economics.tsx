import { Panel } from "@/components/command/page";
import {
  CATEGORY_LABEL,
  CONCIERGE_HOURLY,
  FOUNDER_COMMERCIAL_HOURLY,
  FOUNDER_YEAR,
  MINIMUM_BUDGET,
  SERVICE_COMMITMENTS,
  budgetByCategory,
  cashFlow,
  correctedBreakEven,
  memberEconomics,
} from "@/lib/economics/corrected";
import { FOUNDING_OFFERS } from "@/lib/economics/launch";

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const th = "px-3 py-3 font-normal";
const td = "px-3 py-2.5";

/**
 * The corrected launch model: costs by category with the founder's time
 * shown (imputed, not paid), break-even three ways, what each offer commits
 * Biluxr to, and cash kept apart from recognized revenue.
 */
export function CorrectedEconomics() {
  const budget = budgetByCategory();
  const ends = (["low", "plan", "high"] as const).map((h) => ({ h, be: correctedBreakEven(h) }));
  const flow = cashFlow();
  const last = flow[flow.length - 1]!;
  const recognizedYear = flow.reduce((s, r) => s + r.recognized, 0);
  const cashYear = flow.reduce((s, r) => s + r.cashIn, 0);

  return (
    <section className="mb-10" data-testid="corrected-economics">
      <h2 className="mb-2 font-display text-xl text-bone-50">Corrected launch model</h2>
      <p className="mb-4 max-w-3xl text-body-sm text-bone-400">
        The earlier lean plan broke even at one member because it counted no founder time, no
        per-member fulfilment and no reserve. This model counts them. Hours, fulfilment costs and
        the reserve are assumptions for you to change; every other amount cites the cost research.
        Supplier commission is excluded: no agreement exists.
      </p>

      <Panel title="Minimum year-one budget, by category" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className={`${th} pl-4`}>Line</th>
                <th className={th}>Category</th>
                <th className={th}>Amount</th>
                <th className={th}>Basis</th>
              </tr>
            </thead>
            <tbody>
              {MINIMUM_BUDGET.map((l) => (
                <tr key={l.label} className="border-b border-white/[0.04] align-top">
                  <td className={`${td} pl-4 text-bone-100`}>{l.label}</td>
                  <td className={`${td} text-bone-400`}>{CATEGORY_LABEL[l.category]}</td>
                  <td className={`${td} text-bone-100 tabular-nums`}>
                    {usd(l.amount)}
                    {l.cash ? "" : " (imputed)"}
                  </td>
                  <td className={`${td} text-caption text-bone-500`}>{l.basis}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-body-sm text-bone-300" data-testid="minimum-budget">
          Cash: <span className="text-bone-50">{usd(budget.cash)}</span>. Founder time, imputed and
          not paid: <span className="text-bone-50">{usd(budget.imputed)}</span> (
          {FOUNDER_YEAR.commercialHours} commercial hours at {usd(FOUNDER_COMMERCIAL_HOURLY)}). Each
          service hour is costed at {usd(CONCIERGE_HOURLY)}, whoever delivers it. Not priced yet:
          the City of Miami tax receipt and a written regulatory opinion.
        </p>
      </Panel>

      <Panel title="Break-even, three ways (Founding Membership, $15,000)" className="mb-6">
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[40rem] text-left text-body-sm"
            data-testid="break-even-three"
          >
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className={`${th} pl-4`}>Service hours per member</th>
                <th className={th}>Cash (founder unpaid)</th>
                <th className={th}>Economic (founder costed)</th>
                <th className={th}>Founder can serve</th>
                <th className={th}>With first concierge hired</th>
              </tr>
            </thead>
            <tbody>
              {ends.map(({ h, be }) => (
                <tr key={h} className="border-b border-white/[0.04]">
                  <td className={`${td} pl-4 text-bone-100`}>
                    {h} ({SERVICE_COMMITMENTS[0]!.hours[h]} h)
                  </td>
                  <td className={`${td} text-bone-100 tabular-nums`}>{be.cash}</td>
                  <td className={`${td} text-bone-100 tabular-nums`}>{be.economic}</td>
                  <td
                    className={`${td} tabular-nums ${be.economicWithinFounder ? "text-bone-100" : "text-status-amber"}`}
                  >
                    {be.founderCapacity}
                    {be.economicWithinFounder ? "" : " — short"}
                  </td>
                  <td className={`${td} text-bone-100 tabular-nums`}>{be.economicWithConcierge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-body-sm text-bone-300">
          One member covers the cash. Covering the founder&rsquo;s time takes about as many members
          as the founder can personally serve, so the founding fee leaves no margin unless service
          hours are held near plan. Black and Private cannot be sold before a hire.
        </p>
      </Panel>

      <Panel title="What each offer commits Biluxr to" className="mb-6">
        <div className="grid gap-5 px-4 py-4 lg:grid-cols-3">
          {SERVICE_COMMITMENTS.map((c) => {
            const offer = FOUNDING_OFFERS.find((o) => o.slug === c.slug)!;
            const m = memberEconomics(offer);
            return (
              <div
                key={c.slug}
                className="grid content-start gap-1.5 text-body-sm"
                data-testid={`commitment-${c.slug}`}
              >
                <p className="text-bone-50">
                  {offer.name} · {usd(offer.annualFee)}
                </p>
                <p className="text-bone-300">
                  {c.availability}; acknowledged {c.acknowledgement.toLowerCase()}.
                </p>
                <p className="text-bone-400">
                  Owner: {c.owner}. Household: {c.household}.
                </p>
                <p className="text-bone-400">After hours: {c.afterHours}.</p>
                <p className="text-bone-400">Separately charged: {c.charged.join("; ")}.</p>
                <p className="text-caption text-bone-500">
                  Plan {c.hours.plan} h a year ({c.hours.low}–{c.hours.high}); one concierge serves{" "}
                  {m.perConcierge}. Per member: {usd(m.economicContribution)} after labour,
                  fulfilment, processing and the 5% reserve.
                </p>
                <p className="text-caption text-bone-500">Before selling: {c.prerequisite}.</p>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Cash versus recognized revenue (illustration, not a forecast)">
        <p className="px-4 pt-3 text-caption text-bone-500">
          Three months of setup, then one Founding member a month, each paying the year up front.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-left text-body-sm" data-testid="cash-flow">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className={`${th} pl-4`}>Month</th>
                <th className={th}>Members</th>
                <th className={th}>Cash in</th>
                <th className={th}>Cash out</th>
                <th className={th}>Cumulative cash</th>
                <th className={th}>Recognized</th>
                <th className={th}>Not yet earned</th>
              </tr>
            </thead>
            <tbody>
              {flow.map((r) => (
                <tr key={r.month} className="border-b border-white/[0.04] tabular-nums">
                  <td className={`${td} pl-4 text-bone-100`}>{r.month}</td>
                  <td className={`${td} text-bone-300`}>{r.members}</td>
                  <td className={`${td} text-bone-300`}>{usd(r.cashIn)}</td>
                  <td className={`${td} text-bone-300`}>{usd(r.cashOut)}</td>
                  <td className={`${td} text-bone-100`}>{usd(r.cumulativeCash)}</td>
                  <td className={`${td} text-bone-300`}>{usd(r.recognized)}</td>
                  <td className={`${td} text-bone-300`}>{usd(r.deferred)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-4 py-3 text-body-sm text-bone-300">
          Year one in this illustration: {usd(cashYear)} collected, {usd(recognizedYear)}{" "}
          recognized, {usd(last.deferred)} still owed as service (refundable under the agreement)
          and {usd(last.reserveHeld)} held as reserve. Collected cash is not revenue until it is
          earned.
        </p>
      </Panel>
    </section>
  );
}
