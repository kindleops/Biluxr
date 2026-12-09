import Link from "next/link";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import type { RankedRow } from "@/lib/commercial/portfolio";
import { DIVISION_LABEL, KIND_LABEL, TIER_LABEL } from "@/lib/domain/commercial";
import { STAGE_LABEL, STAGE_TONE } from "@/lib/domain/network";
import { formatRelative } from "@/lib/format";

/**
 * The register of relationships. Score shows the weighted total and how much
 * of it rests on cited evidence; an unscored relationship shows a dash, never
 * a guess.
 */
export function RelationshipTable({
  rows,
  empty,
  showKind = false,
}: {
  rows: RankedRow[];
  empty: { title: string; body?: string };
  showKind?: boolean;
}) {
  if (rows.length === 0)
    return (
      <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
        <EmptyState compact title={empty.title} body={empty.body} />
      </div>
    );
  return (
    <div className="overflow-x-auto rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
      <table className="w-full min-w-[52rem] text-left text-body-sm">
        <thead className="text-label text-bone-500">
          <tr className="border-b border-white/[0.05]">
            <th className="px-4 py-3 font-normal">Relationship</th>
            <th className="px-3 py-3 font-normal">Division · tier</th>
            <th className="px-3 py-3 font-normal">Stage</th>
            <th className="px-3 py-3 text-right font-normal">Score</th>
            <th className="px-3 py-3 text-right font-normal">Evidence</th>
            <th className="px-4 py-3 font-normal">Next</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.id}
              className="relative border-b border-white/[0.04] last:border-0 hover:bg-ink-900"
            >
              <td className="max-w-[18rem] px-4 py-3">
                <Link
                  href={`/command/partnerships/${r.id}`}
                  className="text-bone-50 after:absolute after:inset-0"
                >
                  {r.organization}
                </Link>
                <p className="mt-0.5 truncate text-caption text-bone-500">
                  {[showKind ? KIND_LABEL[r.kind] : null, r.program?.programName, r.coverage]
                    .filter(Boolean)
                    .join(" · ") || "—"}
                </p>
              </td>
              <td className="px-3 py-3 text-bone-300">
                {[r.division && DIVISION_LABEL[r.division], r.tier && TIER_LABEL[r.tier]]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </td>
              <td className="px-3 py-3">
                <StatusPill tone={STAGE_TONE[r.stage]}>{STAGE_LABEL[r.stage]}</StatusPill>
              </td>
              <td className="px-3 py-3 text-right font-mono">
                {r.score.total === null ? (
                  <span
                    className="text-bone-600"
                    title={`${r.score.missing.length} criteria unscored`}
                  >
                    —
                  </span>
                ) : (
                  <span className="text-bone-100">
                    {r.score.total}
                    <span className="ml-1.5 text-caption text-bone-500">
                      {Math.round((1 - r.score.inferenceShare) * 100)}% ev.
                    </span>
                  </span>
                )}
              </td>
              <td className="px-3 py-3 text-right font-mono text-bone-300">{r.evidenceCount}</td>
              <td className="max-w-[16rem] px-4 py-3 text-caption text-bone-400">
                {r.nextStep ??
                  (r.lastInteractionAt
                    ? `Last contact ${formatRelative(r.lastInteractionAt)}`
                    : "—")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
