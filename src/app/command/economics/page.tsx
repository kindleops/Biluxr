import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { requireAdmin } from "@/lib/auth/session";
import { SCENARIOS, runScenario, sensitivity, type Assumptions } from "@/lib/economics/scenarios";
import { cn } from "@/lib/cn";
import { CorrectedEconomics } from "@/components/command/corrected-economics";
import { LaunchEconomics } from "@/components/command/launch-economics";
import { LaborEconomics } from "@/components/command/labor-economics";
import { launchOps } from "@/lib/data";

export const metadata = { title: "Economics" };

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: Math.abs(n) >= 1_000_000 ? "compact" : "standard",
    maximumFractionDigits: Math.abs(n) >= 1_000_000 ? 2 : 0,
  }).format(n);
const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;

function override(a: Assumptions, sp: Record<string, string | string[] | undefined>): Assumptions {
  const num = (k: string, min: number, max: number) => {
    const v = typeof sp[k] === "string" ? Number(sp[k]) : Number.NaN;
    return Number.isFinite(v) && v >= min && v <= max ? v : null;
  };
  const members = num("members", 1, 100_000);
  const rate = num("rate", 0, 30);
  const share = num("share", 0, 100);
  const churn = num("churn", 0, 100);
  return {
    ...a,
    members: members ?? a.members,
    commissionRate: rate !== null ? rate / 100 : a.commissionRate,
    commissionableShare: share !== null ? share / 100 : a.commissionableShare,
    churn: churn !== null ? churn / 100 : a.churn,
  };
}

export default async function EconomicsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await requireAdmin();
  const liveCashMinor = await (
    await launchOps(identity)
  )
    .reconciliation()
    .then((rows) =>
      rows
        .filter((r) => r.mode === "live" && r.currency === "USD")
        .reduce((t, r) => t + r.collectedMinor, 0),
    )
    .catch(() => null);
  const sp = await searchParams;
  const chosen = SCENARIOS.find((s) => s.id === sp.s) ?? SCENARIOS[2]!;
  const a = override(chosen.a, sp);
  const r = runScenario(a);
  const all = SCENARIOS.map((s) => ({ s, r: runScenario(s.a) }));
  const shareSens = sensitivity(a, "commissionableShare");
  const memberSens = sensitivity(a, "members");

  return (
    <CommandPage eyebrow="Business" title="Economics">
      <LaunchEconomics liveCashMinor={liveCashMinor} />
      <CorrectedEconomics />
      <LaborEconomics />
      <h2 className="mb-2 font-display text-xl text-bone-50">Scale scenarios</h2>
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Modelled annual run rates from stated assumptions — not forecasts, bookings or revenue.
        Spend per member is an assumption Biluxr sets; no member&rsquo;s financial information is
        used. Biluxr has no paying members and no commission has been earned.
      </p>

      <Panel title="Scenarios (modelled run rate)" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Scenario</th>
                <th className="px-3 py-3 font-normal">Members</th>
                <th className="px-3 py-3 font-normal">Membership</th>
                <th className="px-3 py-3 font-normal">Commission</th>
                <th className="px-3 py-3 font-normal">Run rate</th>
                <th className="px-3 py-3 font-normal">Contribution</th>
                <th className="px-4 py-3 font-normal">Concierges</th>
              </tr>
            </thead>
            <tbody>
              {all.map(({ s, r: x }) => (
                <tr
                  key={s.id}
                  className={cn(
                    "border-b border-white/[0.04] align-top last:border-0",
                    s.id === chosen.id && "bg-white/[0.03]",
                  )}
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/command/economics?s=${s.id}`}
                      className="text-bone-50 hover:underline"
                    >
                      {s.name}
                    </Link>
                    <p className="max-w-[18rem] text-caption text-bone-500">{s.note}</p>
                  </td>
                  <td className="px-3 py-3 text-bone-300">{s.a.members}</td>
                  <td className="px-3 py-3 text-bone-300">{usd(x.membershipRevenue)}</td>
                  <td className="px-3 py-3 text-bone-300">{usd(x.commissionRevenue)}</td>
                  <td className="px-3 py-3 text-bone-50">{usd(x.totalRunRate)}</td>
                  <td className="px-3 py-3 text-bone-300">
                    {usd(x.contribution)}{" "}
                    <span className="text-caption text-bone-500">{pct(x.contributionMargin)}</span>
                  </td>
                  <td className="px-4 py-3 text-bone-300">{x.conciergesNeeded}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="mb-6 grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <Panel title={`Adjust · ${chosen.name}`}>
          <form method="get" className="grid gap-3 px-4 py-4">
            <input type="hidden" name="s" value={chosen.id} />
            {(
              [
                ["members", "Members", a.members, 1],
                ["rate", "Commission rate %", Math.round(a.commissionRate * 1000) / 10, 0.5],
                ["share", "Spend earning commission %", Math.round(a.commissionableShare * 100), 5],
                ["churn", "Annual churn %", Math.round(a.churn * 100), 1],
              ] as const
            ).map(([name, label, value, step]) => (
              <label key={name} className="grid gap-1 text-caption text-bone-400">
                {label}
                <input
                  type="number"
                  name={name}
                  defaultValue={value}
                  step={step}
                  min={0}
                  className="h-9 rounded-md bg-ink-950 px-2 text-body-sm text-bone-100 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                />
              </label>
            ))}
            <button
              type="submit"
              className="h-9 rounded-md bg-bone-100 px-4 text-body-sm text-ink-950 hover:bg-white"
            >
              Recalculate
            </button>
          </form>
        </Panel>

        <Panel title="Result (modelled annual run rate)">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4 text-body-sm sm:grid-cols-3">
            {(
              [
                ["Membership fees", usd(r.membershipRevenue)],
                ["Commission", usd(r.commissionRevenue)],
                ["Run rate", usd(r.totalRunRate)],
                ["Service cost", usd(r.serviceCost)],
                ["Payment processing", usd(r.paymentCost)],
                ["Fixed costs", usd(r.fixedCosts)],
                ["Contribution", `${usd(r.contribution)} (${pct(r.contributionMargin)})`],
                ["Revenue per member", usd(r.revenuePerMember)],
                ["Concierges needed", String(r.conciergesNeeded)],
                ["Members to replace each year", String(r.membersToReplace)],
              ] as const
            ).map(([k, v]) => (
              <div key={k}>
                <dt className="text-caption text-bone-500">{k}</dt>
                <dd className="text-bone-100">{v}</dd>
              </div>
            ))}
          </dl>
          {r.warnings.length > 0 && (
            <ul className="grid gap-1 border-t border-white/[0.05] px-4 py-3 text-caption text-status-clay">
              {r.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          )}
          <div className="overflow-x-auto border-t border-white/[0.05]">
            <table className="w-full min-w-[34rem] text-left text-caption">
              <thead className="text-bone-500">
                <tr>
                  <th className="px-4 py-2 font-normal">Tier</th>
                  <th className="px-3 py-2 font-normal">Members</th>
                  <th className="px-3 py-2 font-normal">Fees</th>
                  <th className="px-3 py-2 font-normal">Commission</th>
                  <th className="px-4 py-2 font-normal">Service cost</th>
                </tr>
              </thead>
              <tbody className="text-bone-300">
                {r.byTier.map((t, i) => (
                  <tr key={t.slug}>
                    <td className="px-4 py-2">{a.tiers[i]?.name}</td>
                    <td className="px-3 py-2">{t.members}</td>
                    <td className="px-3 py-2">{usd(t.fees)}</td>
                    <td className="px-3 py-2">{usd(t.commission)}</td>
                    <td className="px-4 py-2">{usd(t.serviceCost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {(
          [
            ["Sensitivity · spend earning commission", shareSens, (v: number) => pct(v)],
            ["Sensitivity · members", memberSens, (v: number) => String(Math.round(v))],
          ] as const
        ).map(([title, rows, fmt]) => (
          <Panel key={title} title={title}>
            <table className="w-full text-left text-caption">
              <thead className="text-bone-500">
                <tr>
                  <th className="px-4 py-2 font-normal">Assumption</th>
                  <th className="px-3 py-2 font-normal">Run rate</th>
                  <th className="px-4 py-2 font-normal">Contribution</th>
                </tr>
              </thead>
              <tbody className="text-bone-300">
                {rows.map((x) => (
                  <tr key={x.factor} className={cn(x.factor === 1 && "text-bone-50")}>
                    <td className="px-4 py-2">{fmt(x.value)}</td>
                    <td className="px-3 py-2">{usd(x.totalRunRate)}</td>
                    <td className="px-4 py-2">{usd(x.contribution)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ))}
      </div>
    </CommandPage>
  );
}
