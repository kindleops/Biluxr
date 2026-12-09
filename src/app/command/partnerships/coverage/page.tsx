import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps, publicRepository } from "@/lib/data";
import {
  DEFAULT_MARKET_WEIGHTS,
  MARKET_CRITERIA,
  MARKET_CRITERION_LABEL,
  parseMarketWeights,
  scoreMarket,
} from "@/lib/commercial/markets";
import { DIVISION_LABEL } from "@/lib/domain/commercial";
import { DIVISIONS, type PartnershipStage } from "@/lib/domain/types";
import { marketResearch } from "@/lib/research/catalog";

export const metadata = { title: "Market coverage" };

const RESEARCH: PartnershipStage[] = ["discovered", "researched", "qualified", "outreach_prepared"];
const PURSUING: PartnershipStage[] = [
  "contacted",
  "discussion",
  "negotiation",
  "vetting",
  "agreement",
  "integration",
];

type Cell = { research: number; pursuing: number; active: number };

export default async function CoveragePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await requireStaff();
  const pub = await publicRepository();
  const [rows, markets, sp] = await Promise.all([
    (await commercialOps(identity)).portfolio(),
    pub ? pub.listMarkets() : Promise.resolve([]),
    searchParams,
  ]);
  const weights = parseMarketWeights(sp);
  const customised = MARKET_CRITERIA.some((c) => weights[c] !== DEFAULT_MARKET_WEIGHTS[c]);

  const grid = new Map<string, Map<string, Cell>>();
  for (const r of rows) {
    if (!r.division || ["declined", "terminated"].includes(r.stage)) continue;
    const m = r.marketId ?? "none";
    const byDiv = grid.get(m) ?? new Map<string, Cell>();
    const cell = byDiv.get(r.division) ?? { research: 0, pursuing: 0, active: 0 };
    if (r.stage === "active") cell.active++;
    else if (PURSUING.includes(r.stage)) cell.pursuing++;
    else if (RESEARCH.includes(r.stage)) cell.research++;
    byDiv.set(r.division, cell);
    grid.set(m, byDiv);
  }
  const marketRows = [
    ...markets.map((m) => ({ id: m.id, name: m.name, status: m.status as string })),
    { id: "none", name: "No single market", status: "" },
  ].filter((m) => grid.has(m.id) || m.id !== "none");

  const research = marketResearch()
    .map((m) => ({
      ...m,
      result: scoreMarket(m.scores, weights),
      configured: markets.find((x) => m.slug === x.slug || m.slug.startsWith(`${x.slug}-`)),
    }))
    .sort((a, b) => (b.result.total ?? -1) - (a.result.total ?? -1));

  return (
    <CommandPage eyebrow="Partnership Command" title="Market coverage">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Where the network is real and where it is only researched. A market is opened to members
        only by changing its status in the markets register — nothing on this page activates a
        market publicly.
      </p>

      <Panel title="Coverage by market and division" className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left text-caption">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Market</th>
                {DIVISIONS.map((d) => (
                  <th key={d} className="px-2 py-3 font-normal">
                    {DIVISION_LABEL[d]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {marketRows.map((m) => (
                <tr key={m.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="px-4 py-2.5">
                    <p className="text-body-sm text-bone-100">{m.name}</p>
                    {m.status && <p className="text-bone-500">{m.status}</p>}
                  </td>
                  {DIVISIONS.map((d) => {
                    const c = grid.get(m.id)?.get(d);
                    if (!c) {
                      return (
                        <td key={d} className="px-2 py-2.5 text-bone-600">
                          —
                        </td>
                      );
                    }
                    return (
                      <td key={d} className="px-2 py-2.5">
                        <Link
                          href={`/command/partnerships/opportunities?division=${d}${m.id === "none" ? "" : `&market=${m.id}`}`}
                          className="grid gap-0.5 hover:underline"
                        >
                          {c.active > 0 && (
                            <span className="text-status-sage">{c.active} active</span>
                          )}
                          {c.pursuing > 0 && (
                            <span className="text-bone-200">{c.pursuing} pursuing</span>
                          )}
                          {c.research > 0 && (
                            <span className="text-bone-500">{c.research} researched</span>
                          )}
                        </Link>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-white/[0.05] px-4 py-3 text-caption text-bone-500">
          Active means a signed agreement and, for suppliers, an approved provider. Researched means
          cited public information only — no contact has been made.
        </p>
      </Panel>

      <Panel title="Market prioritization (research)">
        <form method="get" className="grid gap-3 border-b border-white/[0.05] px-4 py-4">
          <p className="text-caption text-bone-400">
            Weights apply to this view only. Scores come from the market research file; each shows
            whether it rests on cited evidence or on inference.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {MARKET_CRITERIA.map((c) => (
              <label key={c} className="grid gap-1 text-caption text-bone-400">
                {MARKET_CRITERION_LABEL[c]}
                <input
                  type="number"
                  name={`w_${c}`}
                  min={0}
                  max={100}
                  defaultValue={weights[c]}
                  className="h-9 rounded-md bg-ink-950 px-2 text-body-sm text-bone-100 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                />
              </label>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="submit"
              className="h-9 rounded-md bg-bone-100 px-4 text-body-sm text-ink-950 hover:bg-white"
            >
              Re-rank
            </button>
            {customised && (
              <Link href="/command/partnerships/coverage" className="text-caption text-bone-400">
                Reset to defaults
              </Link>
            )}
          </div>
        </form>
        {research.length === 0 ? (
          <p className="px-4 py-4 text-body-sm text-bone-500">
            No market research file is present (research/markets.json).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-body-sm">
              <thead className="text-label text-bone-500">
                <tr className="border-b border-white/[0.05]">
                  <th className="px-4 py-3 font-normal">#</th>
                  <th className="px-3 py-3 font-normal">Market</th>
                  <th className="px-3 py-3 font-normal">Score</th>
                  <th className="px-3 py-3 font-normal">Readiness</th>
                  <th className="px-3 py-3 font-normal">Seasons</th>
                  <th className="px-4 py-3 font-normal">Register</th>
                </tr>
              </thead>
              <tbody>
                {research.map((m, i) => (
                  <tr key={m.slug} className="border-b border-white/[0.04] align-top last:border-0">
                    <td className="px-4 py-3 text-bone-500">{i + 1}</td>
                    <td className="px-3 py-3">
                      <details>
                        <summary className="cursor-pointer text-bone-50">
                          {m.name}
                          <span className="ml-2 text-caption text-bone-500">{m.country}</span>
                        </summary>
                        <dl className="mt-3 grid max-w-xl gap-2 text-caption text-bone-400">
                          {(
                            [
                              ["Demand", m.demand],
                              ["Hotels", m.hotels],
                              ["Aviation", m.aviation],
                              ["Yachts", m.yachts],
                              ["Mobility", m.mobility],
                              ["Acquisition", m.acquisition_channels],
                              ["Regulatory", m.regulatory],
                              ["Complexity", m.complexity],
                            ] as const
                          ).map(([k, v]) =>
                            v ? (
                              <div key={k}>
                                <dt className="text-bone-500">{k}</dt>
                                <dd>{v}</dd>
                              </div>
                            ) : null,
                          )}
                          {m.evidence?.length > 0 && (
                            <div>
                              <dt className="text-bone-500">Sources</dt>
                              <dd className="grid gap-1">
                                {m.evidence.slice(0, 6).map((e) => (
                                  <a
                                    key={e.source_url + e.claim}
                                    href={e.source_url}
                                    rel="noreferrer noopener"
                                    target="_blank"
                                    className="break-all text-bone-300 hover:underline"
                                  >
                                    {e.claim}
                                  </a>
                                ))}
                              </dd>
                            </div>
                          )}
                          <div className="text-bone-600">Verified {m.verified_on}</div>
                        </dl>
                      </details>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-bone-50">{m.result.total ?? "—"}</span>
                      <span className="ml-2 text-caption text-bone-500">
                        {Math.round((1 - m.result.inferenceShare) * 100)}% ev.
                      </span>
                      {m.result.missing.length > 0 && (
                        <p className="text-caption text-bone-600">
                          {m.result.missing.length} unscored
                        </p>
                      )}
                    </td>
                    <td className="max-w-[16rem] px-3 py-3 text-caption text-bone-400">
                      {m.readiness}
                    </td>
                    <td className="max-w-[14rem] px-3 py-3 text-caption text-bone-400">
                      {m.seasons}
                    </td>
                    <td className="px-4 py-3">
                      {m.configured ? (
                        <StatusPill tone={m.configured.status === "active" ? "positive" : "muted"}>
                          {m.configured.status}
                        </StatusPill>
                      ) : (
                        <span className="text-caption text-bone-500">Not configured</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </CommandPage>
  );
}
