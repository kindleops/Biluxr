import { saveWeightsAction } from "@/app/command/commercial-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { CRITERION_LABEL, DIVISION_LABEL, KIND_LABEL } from "@/lib/domain/commercial";
import { DIVISIONS, RELATIONSHIP_KINDS, SCORE_CRITERIA } from "@/lib/domain/types";
import { competitorResearch, regulatoryResearch } from "@/lib/research/catalog";

export const metadata = { title: "Commercial intelligence" };

const APPLIES_TONE = { yes: "attention", depends: "muted", no: "positive" } as const;

export default async function IntelligencePage() {
  const identity = await requireStaff();
  const ops = await commercialOps(identity);
  const [rows, weights] = await Promise.all([ops.portfolio(), ops.weights()]);
  const regulatory = regulatoryResearch();
  const competitors = competitorResearch();
  const isAdmin = identity.role === "admin";

  const fromResearch = rows.filter((r) => r.researchRef);
  const evidenced = rows.filter((r) => r.evidenceCount > 0).length;
  const scored = rows.filter((r) => Object.keys(r.scores).length === SCORE_CRITERIA.length).length;
  const byKind = RELATIONSHIP_KINDS.map((k) => ({
    k,
    n: rows.filter((r) => r.kind === k).length,
  }));
  const byDivision = DIVISIONS.map((d) => ({ d, n: rows.filter((r) => r.division === d).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const totalWeight = SCORE_CRITERIA.reduce((a, c) => a + weights[c], 0);
  const counsel = regulatory
    .filter((r) => r.likely_applies_initially !== "no")
    .flatMap((r) => r.questions_for_counsel.map((q) => ({ q, topic: r.topic })));

  return (
    <CommandPage eyebrow="Partnership Command" title="Commercial intelligence">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        The evidence behind the portfolio: how opportunities are weighted, what the research library
        holds, and the regulatory and competitive findings. Research is public information with
        sources; it is not legal advice and none of it is a relationship.
      </p>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Opportunity weights">
          <div className="px-4 py-4">
            {isAdmin ? (
              <ActionForm action={saveWeightsAction} submit="Save weights">
                <div className="grid grid-cols-2 gap-3">
                  {SCORE_CRITERIA.map((c) => (
                    <label key={c} className="grid gap-1 text-caption text-bone-400">
                      {CRITERION_LABEL[c]}
                      <input
                        type="number"
                        name={c}
                        min={0}
                        max={100}
                        defaultValue={weights[c]}
                        className="h-9 rounded-md bg-ink-950 px-2 text-body-sm text-bone-100 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                      />
                    </label>
                  ))}
                </div>
              </ActionForm>
            ) : (
              <dl className="grid grid-cols-2 gap-2 text-body-sm">
                {SCORE_CRITERIA.map((c) => (
                  <div key={c} className="flex justify-between gap-3">
                    <dt className="text-bone-400">{CRITERION_LABEL[c]}</dt>
                    <dd className="text-bone-100">{weights[c]}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="mt-3 text-caption text-bone-500">
              Weights total {totalWeight}; scores are normalized, so the total need not be 100.
              {!isAdmin && " Only an administrator can change them."}
            </p>
          </div>
        </Panel>

        <Panel title="Research library">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 px-4 py-4 text-body-sm">
            <div>
              <dt className="text-caption text-bone-500">Relationships</dt>
              <dd className="text-title text-bone-50">{rows.length}</dd>
            </div>
            <div>
              <dt className="text-caption text-bone-500">From the research library</dt>
              <dd className="text-title text-bone-50">{fromResearch.length}</dd>
            </div>
            <div>
              <dt className="text-caption text-bone-500">With cited evidence</dt>
              <dd className="text-bone-100">{evidenced}</dd>
            </div>
            <div>
              <dt className="text-caption text-bone-500">Fully scored</dt>
              <dd className="text-bone-100">{scored}</dd>
            </div>
            <div>
              <dt className="text-caption text-bone-500">By kind</dt>
              <dd className="text-bone-300">
                {byKind.map((x) => `${KIND_LABEL[x.k]} ${x.n}`).join(" · ")}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-bone-500">By division</dt>
              <dd className="text-bone-300">
                {byDivision.map((x) => `${DIVISION_LABEL[x.d]} ${x.n}`).join(" · ")}
              </dd>
            </div>
          </dl>
          <p className="border-t border-white/[0.05] px-4 py-3 text-caption text-bone-500">
            Loaded from research/*.json. In Supabase mode, run{" "}
            <code className="text-bone-300">node scripts/import-research.mjs --apply</code> to load
            it; the import is idempotent and never advances a relationship past
            &ldquo;researched&rdquo;.
          </p>
        </Panel>
      </div>

      <Panel title={`Regulatory register (${regulatory.length})`} className="mb-6">
        <p className="px-4 pt-4 text-caption text-bone-400">
          Research findings to take to counsel. Nothing here is a determination that Biluxr is or is
          not compliant.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Topic</th>
                <th className="px-3 py-3 font-normal">Requirement</th>
                <th className="px-3 py-3 font-normal">Likely applies at launch</th>
                <th className="px-3 py-3 font-normal">Cost or bond</th>
                <th className="px-4 py-3 font-normal">Source</th>
              </tr>
            </thead>
            <tbody>
              {regulatory.map((r) => (
                <tr key={r.id} className="border-b border-white/[0.04] align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-bone-50">{r.topic}</p>
                    <p className="text-caption text-bone-500">{r.jurisdiction}</p>
                  </td>
                  <td className="max-w-[24rem] px-3 py-3 text-caption text-bone-300">
                    {r.requirement}
                    {r.applies_when && (
                      <span className="mt-1 block text-bone-500">When: {r.applies_when}</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <StatusPill tone={APPLIES_TONE[r.likely_applies_initially] ?? "muted"}>
                      {r.likely_applies_initially}
                    </StatusPill>
                  </td>
                  <td className="max-w-[12rem] px-3 py-3 text-caption text-bone-400">
                    {r.cost_or_bond || "—"}
                  </td>
                  <td className="px-4 py-3 text-caption">
                    {r.source_url ? (
                      <a
                        href={r.source_url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-bone-300 hover:underline"
                      >
                        {r.authority || "Source"}
                      </a>
                    ) : (
                      "—"
                    )}
                    <p className="text-bone-600">{r.verified_on}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title={`Questions for counsel (${counsel.length})`}>
          <ol className="grid list-decimal gap-2 py-4 pr-4 pl-9 text-body-sm text-bone-300">
            {counsel.map((c, i) => (
              <li key={i}>
                {c.q}
                <span className="ml-2 text-caption text-bone-500">{c.topic}</span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title={`Competitors (${competitors.length})`}>
          <ul className="grid gap-4 px-4 py-4">
            {competitors.map((c) => (
              <li key={c.id} className="grid gap-1 border-l border-white/[0.08] pl-3">
                <p className="text-bone-50">
                  {c.company}
                  <span className="ml-2 text-caption text-bone-500">{c.model}</span>
                </p>
                <p className="text-caption text-bone-400">
                  {c.published_pricing.length
                    ? c.published_pricing.map((p) => `${p.tier}: ${p.price}`).join(" · ")
                    : "No published pricing"}
                </p>
                <p className="text-caption text-bone-500">
                  {c.basis === "estimated" ? "Includes estimates" : "Published figures"} · verified{" "}
                  {c.verified_on}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </CommandPage>
  );
}
