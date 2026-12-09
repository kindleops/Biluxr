import Link from "next/link";
import { CommandPage } from "@/components/command/page";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { DIVISION_LABEL, TERMS_STATUS_LABEL, orUnknown } from "@/lib/domain/commercial";

export const metadata = { title: "Negotiations" };

export default async function NegotiationsPage() {
  const identity = await requireStaff();
  const terms = await (await commercialOps(identity)).terms();
  // The live version of each negotiation, compared side by side, member value first.
  const latest = [...new Map(terms.map((t) => [t.prospectId, t])).values()]
    .filter((t) => t.status !== "superseded")
    .sort((a, b) => b.memberValue - a.memberValue || a.organization.localeCompare(b.organization));
  return (
    <CommandPage eyebrow="Partnership Command" title="Negotiations">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        The current terms of every negotiation, side by side, ordered by what they do for members.
        Commission is a consideration; member value is the first one. Earlier versions are kept on
        each relationship.
      </p>
      {latest.length === 0 ? (
        <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState compact title="No terms recorded yet." />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <table className="w-full min-w-[60rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Partner</th>
                <th className="px-3 py-3 font-normal">Member value</th>
                <th className="px-3 py-3 font-normal">Benefits</th>
                <th className="px-3 py-3 font-normal">Commission</th>
                <th className="px-3 py-3 font-normal">Cancellation</th>
                <th className="px-3 py-3 font-normal">Data</th>
                <th className="px-4 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {latest.map((t) => (
                <tr key={t.id} className="border-b border-white/[0.04] align-top last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/command/partnerships/${t.prospectId}?tab=negotiation`}
                      className="text-bone-50 hover:underline"
                    >
                      {t.organization}
                    </Link>
                    <p className="text-caption text-bone-500">
                      {t.division ? DIVISION_LABEL[t.division] : "—"} · v{t.version}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <span className="font-mono text-bone-100">{t.memberValue}/5</span>
                    <p className="max-w-[14rem] text-caption text-bone-400">{t.memberValueNote}</p>
                  </td>
                  <td className="max-w-[14rem] px-3 py-3 text-bone-300">
                    {orUnknown(t.memberBenefits)}
                  </td>
                  <td className="px-3 py-3 text-bone-300">{orUnknown(t.commission)}</td>
                  <td className="max-w-[12rem] px-3 py-3 text-bone-300">
                    {orUnknown(t.cancellation)}
                  </td>
                  <td className="max-w-[12rem] px-3 py-3 text-bone-300">
                    {orUnknown(t.dataHandling)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      tone={
                        t.status === "accepted"
                          ? "positive"
                          : t.status === "rejected"
                            ? "negative"
                            : "active"
                      }
                    >
                      {TERMS_STATUS_LABEL[t.status]}
                    </StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </CommandPage>
  );
}
