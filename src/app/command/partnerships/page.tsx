import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { LinkButton } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps, publicRepository } from "@/lib/data";
import { scorecard } from "@/lib/commercial/scorecard";
import { rankPortfolio } from "@/lib/commercial/portfolio";
import { AGREEMENT_STATUS_LABEL, DIVISION_LABEL, KIND_LABEL } from "@/lib/domain/commercial";
import { PIPELINE_COLUMNS, STAGE_LABEL, STAGE_TONE } from "@/lib/domain/network";
import { RELATIONSHIP_KINDS } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Partnership Command" };

export default async function PartnershipOverview() {
  const identity = await requireStaff();
  const ops = await commercialOps(identity);
  const pub = await publicRepository();
  const [rows, weights, desk, agreements, markets] = await Promise.all([
    ops.portfolio(),
    ops.weights(),
    ops.outreachDesk(),
    ops.agreements(),
    pub ? pub.listMarkets() : [],
  ]);
  const miami = markets.find((m) => m.slug === "miami")?.id ?? null;
  const lines = scorecard(rows, miami);
  const today = new Date().toISOString().slice(0, 10);
  const due = rows
    .filter((r) => r.nextStep && r.nextStepDue)
    .sort((a, b) => a.nextStepDue!.localeCompare(b.nextStepDue!))
    .slice(0, 8);
  const awaitingApproval = desk.messages.filter((m) => m.status === "draft");
  const approvedUnsent = desk.messages.filter((m) => m.status === "approved");
  const inReview = agreements.filter((a) =>
    ["legal_review", "ready_for_signature"].includes(a.status),
  );
  const top = rankPortfolio(
    rows.filter((r) => !["declined", "terminated", "active"].includes(r.stage)),
    weights,
  )
    .filter((r) => r.score.total !== null)
    .slice(0, 8);

  return (
    <CommandPage
      eyebrow="Biluxr Network"
      title="Partnership Command"
      actions={
        <LinkButton href="/command/partnerships/new" size="sm" variant="secondary">
          Add relationship
        </LinkButton>
      }
    >
      <p className="mb-8 max-w-3xl text-body-sm text-bone-400">
        One register of every supplier, distribution programme and referral relationship. Stages
        move only on recorded events; nothing here sends a message, signs an agreement or shows a
        prospect to members.
      </p>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel title="Operating scorecard">
            <p className="mb-4 text-caption text-bone-500">
              Objectives, counted from evidence. A target is not a result.
            </p>
            <ul className="grid gap-4">
              {lines.map((l) => {
                const pct = l.actual === null ? 0 : Math.min(100, (l.actual / l.target) * 100);
                return (
                  <li key={l.key}>
                    <div className="flex items-baseline justify-between gap-3 text-body-sm">
                      <span className="text-bone-100">{l.label}</span>
                      <span className="font-mono text-bone-300">
                        {l.actual === null ? "—" : l.actual}
                        <span className="text-bone-600"> / {l.target}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-px bg-white/[0.08]">
                      <div className="h-px bg-bone-200" style={{ width: `${pct}%` }} />
                    </div>
                    <p className="mt-1 text-caption text-bone-600">{l.basis}</p>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <Panel title="Highest-scoring open opportunities">
            {top.length === 0 ? (
              <p className="text-body-sm text-bone-500">No fully scored opportunities yet.</p>
            ) : (
              <ol className="grid gap-2">
                {top.map((r, i) => (
                  <li key={r.id} className="flex items-baseline gap-3 text-body-sm">
                    <span className="w-5 font-mono text-caption text-bone-600">{i + 1}</span>
                    <Link
                      href={`/command/partnerships/${r.id}`}
                      className="min-w-0 flex-1 truncate text-bone-100 hover:underline"
                    >
                      {r.organization}
                    </Link>
                    <span className="hidden text-caption text-bone-500 sm:inline">
                      {r.division ? DIVISION_LABEL[r.division] : KIND_LABEL[r.kind]}
                    </span>
                    <StatusPill tone={STAGE_TONE[r.stage]}>{STAGE_LABEL[r.stage]}</StatusPill>
                    <span className="w-8 text-right font-mono text-bone-200">{r.score.total}</span>
                  </li>
                ))}
              </ol>
            )}
            <Link
              href="/command/partnerships/opportunities"
              className="mt-4 inline-block text-caption text-bone-400 hover:text-bone-100"
            >
              All opportunities →
            </Link>
          </Panel>

          <Panel title="Where relationships stand">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-body-sm">
                <thead className="text-label text-bone-500">
                  <tr>
                    <th className="py-2 pr-3 text-left font-normal">Stage</th>
                    {RELATIONSHIP_KINDS.map((k) => (
                      <th key={k} className="px-2 py-2 text-right font-normal">
                        {KIND_LABEL[k]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PIPELINE_COLUMNS.map((s) => (
                    <tr key={s} className="border-t border-white/[0.04]">
                      <td className="py-2 pr-3 text-bone-300">{STAGE_LABEL[s]}</td>
                      {RELATIONSHIP_KINDS.map((k) => {
                        const n = rows.filter((r) => r.stage === s && r.kind === k).length;
                        return (
                          <td key={k} className="px-2 py-2 text-right font-mono">
                            {n === 0 ? (
                              <span className="text-bone-700">·</span>
                            ) : (
                              <Link
                                href={`/command/partnerships/opportunities?stage=${s}&kind=${k}`}
                                className="text-bone-100 hover:underline"
                              >
                                {n}
                              </Link>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Waiting on a person">
            <ul className="grid gap-3 text-body-sm">
              <li className="flex justify-between gap-3">
                <Link
                  href="/command/partnerships/outreach"
                  className="text-bone-200 hover:underline"
                >
                  Outreach awaiting a second approval
                </Link>
                <span className="font-mono text-bone-100">{awaitingApproval.length}</span>
              </li>
              <li className="flex justify-between gap-3">
                <Link
                  href="/command/partnerships/outreach"
                  className="text-bone-200 hover:underline"
                >
                  Approved, not yet sent
                </Link>
                <span className="font-mono text-bone-100">{approvedUnsent.length}</span>
              </li>
              <li className="flex justify-between gap-3">
                <Link
                  href="/command/partnerships/outreach"
                  className="text-bone-200 hover:underline"
                >
                  Follow-ups due
                </Link>
                <span className="font-mono text-bone-100">{desk.followUpsDue.length}</span>
              </li>
              {inReview.map((a) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <Link
                    href={`/command/partnerships/${a.prospectId}?tab=agreements`}
                    className="min-w-0 truncate text-bone-200 hover:underline"
                  >
                    {a.organization}
                  </Link>
                  <span className="text-caption text-status-amber">
                    {AGREEMENT_STATUS_LABEL[a.status]}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-white/[0.05] pt-3 text-caption text-bone-500">
              Outreach authorization:{" "}
              <span className={desk.authorized ? "text-status-moss" : "text-status-amber"}>
                {desk.authorized ? "granted by the founder" : "not granted"}
              </span>
            </p>
          </Panel>

          <Panel title="Next steps">
            {due.length === 0 ? (
              <p className="text-body-sm text-bone-500">No dated next steps.</p>
            ) : (
              <ul className="grid gap-3">
                {due.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/command/partnerships/${r.id}`}
                      className="text-body-sm text-bone-100 hover:underline"
                    >
                      {r.organization}
                    </Link>
                    <p
                      className={`text-caption ${r.nextStepDue! < today ? "text-status-amber" : "text-bone-500"}`}
                    >
                      {r.nextStep} · {r.nextStepDue! < today ? "overdue since" : "by"}{" "}
                      {formatDate(r.nextStepDue)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </CommandPage>
  );
}
