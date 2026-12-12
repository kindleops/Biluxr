import Link from "next/link";
import { Panel } from "@/components/command/page";
import type { DecisionRow } from "@/lib/launch/decisions";
import { permissionLabel } from "@/lib/outreach/permissions";

const STATUS_LABEL: Record<DecisionRow["status"], string> = {
  not_started: "Not started",
  in_progress: "In progress",
  waiting_external: "Waiting on others",
  done: "Done",
  not_applicable: "Not applicable",
};
const yes = (b: boolean) => (b ? "Yes" : "—");

/**
 * The founder's single decision sheet (Phase VII): what to do today, every
 * open Activation Desk item once under the heaviest thing it needs, and the
 * checklist before a paying member. Recording happens on the item below.
 */
export function DecisionSheet({
  sheet,
}: {
  sheet: {
    sections: { id: string; title: string; rows: DecisionRow[] }[];
    doNow: DecisionRow[];
    beforeFirstMember: DecisionRow[];
    total: number;
  };
}) {
  return (
    <section className="mb-6" data-testid="decision-sheet">
      <Panel title={`Do today, at no cost (${sheet.doNow.length})`} className="mb-4">
        {sheet.doNow.length === 0 ? (
          <p className="text-body-sm text-bone-500">Nothing is free and ready.</p>
        ) : (
          <ol
            className="grid list-decimal gap-1 pl-5 text-body-sm text-bone-200"
            data-testid="sheet-do-now"
          >
            {sheet.doNow.map((r) => (
              <li key={r.id}>
                <a href={`#${r.id}`} className="underline underline-offset-4">
                  {r.action}
                </a>
                <span className="text-bone-500"> · {r.recommendation}</span>
              </li>
            ))}
          </ol>
        )}
      </Panel>
      {sheet.sections.map((c) => (
        <Table
          key={c.id}
          title={`${c.title} (${c.rows.length})`}
          rows={c.rows}
          testId={`sheet-${c.id}`}
        />
      ))}
      <Panel
        title={`Required before accepting a paying member (${sheet.beforeFirstMember.length})`}
        className="mb-4"
      >
        <ul
          className="grid gap-1 text-body-sm text-bone-300 sm:grid-cols-2"
          data-testid="sheet-before-member"
        >
          {sheet.beforeFirstMember.map((r) => (
            <li key={r.id}>
              <a href={`#${r.id}`} className="underline underline-offset-4">
                {r.action}
              </a>
              {r.needs.length > 0 && <span className="text-bone-500"> · waits</span>}
            </li>
          ))}
        </ul>
      </Panel>
    </section>
  );
}

function Table({ title, rows, testId }: { title: string; rows: DecisionRow[]; testId: string }) {
  return (
    <Panel title={title} className="mb-4">
      {rows.length === 0 ? (
        <p className="text-body-sm text-bone-500">Nothing here.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[56rem] text-caption" data-testid={testId}>
            <thead className="text-left text-bone-500">
              <tr>
                <th className="py-1 pr-3 font-normal">Action</th>
                <th className="py-1 pr-3 font-normal">Why</th>
                <th className="py-1 pr-3 font-normal">Recommendation</th>
                <th className="py-1 pr-3 font-normal">Cost</th>
                <th className="py-1 pr-2 font-normal">Spends</th>
                <th className="py-1 pr-2 font-normal">Contract</th>
                <th className="py-1 pr-2 font-normal">Counsel</th>
                <th className="py-1 pr-2 font-normal">Blocks launch</th>
                <th className="py-1 pr-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="align-top text-bone-300">
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-white/[0.05]">
                  <td className="py-1.5 pr-3 text-bone-100">
                    <a href={`#${r.id}`} className="underline underline-offset-4">
                      {r.action}
                    </a>
                    {r.permissions.length > 0 && (
                      <span className="block text-bone-500">
                        {r.permissions.map(permissionLabel).join(" · ")}
                      </span>
                    )}
                  </td>
                  <td className="py-1.5 pr-3">{r.why}</td>
                  <td className="py-1.5 pr-3">
                    {r.recommendation}
                    {r.link && (
                      <>
                        {" "}
                        {r.link.href.startsWith("/") ? (
                          <Link className="underline underline-offset-4" href={r.link.href}>
                            {r.link.label}
                          </Link>
                        ) : (
                          <a
                            className="underline underline-offset-4"
                            href={r.link.href}
                            rel="noreferrer"
                          >
                            {r.link.label}
                          </a>
                        )}
                      </>
                    )}
                    {r.needs.length > 0 && (
                      <span className="block text-bone-500">{r.needs.join("; ")}</span>
                    )}
                  </td>
                  <td className="py-1.5 pr-3">{r.cost}</td>
                  <td className="py-1.5 pr-2">{yes(r.spending)}</td>
                  <td className="py-1.5 pr-2">{yes(r.contractual)}</td>
                  <td className="py-1.5 pr-2">{yes(r.legal)}</td>
                  <td className="py-1.5 pr-2">{yes(r.blocksLaunch)}</td>
                  <td className="py-1.5 pr-3">{STATUS_LABEL[r.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
