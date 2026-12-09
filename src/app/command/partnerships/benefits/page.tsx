import Link from "next/link";
import { CommandPage } from "@/components/command/page";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import {
  AGREEMENT_STATUS_LABEL,
  BENEFIT_STATUS_LABEL,
  DIVISION_LABEL,
} from "@/lib/domain/commercial";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Member benefits" };

export default async function BenefitsRegistryPage() {
  const identity = await requireStaff();
  const benefits = await (await commercialOps(identity)).benefits();
  return (
    <CommandPage eyebrow="Partnership Command" title="Member benefits">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        The registry of what members receive through partners. Members see a benefit only while it
        is active, within its dates, under a signed and current agreement, and only for eligible
        tiers. Availability-dependent benefits are always presented as such.
      </p>
      {benefits.length === 0 ? (
        <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState
            compact
            title="No benefits yet."
            body="Benefits are added on a relationship, under its agreement."
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <table className="w-full min-w-[54rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Benefit</th>
                <th className="px-3 py-3 font-normal">Partner</th>
                <th className="px-3 py-3 font-normal">Eligibility</th>
                <th className="px-3 py-3 font-normal">Conditions</th>
                <th className="px-3 py-3 font-normal">Agreement</th>
                <th className="px-4 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {benefits.map((b) => (
                <tr key={b.id} className="border-b border-white/[0.04] align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-bone-50">{b.title}</p>
                    <p className="max-w-[18rem] text-caption text-bone-400">{b.description}</p>
                  </td>
                  <td className="px-3 py-3">
                    <Link
                      href={`/command/partnerships/${b.prospectId}?tab=agreements`}
                      className="text-bone-200 hover:underline"
                    >
                      {b.organization}
                    </Link>
                    <p className="text-caption text-bone-500">
                      {b.division ? DIVISION_LABEL[b.division] : "—"}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-bone-300">
                    {b.eligibility.length ? b.eligibility.join(", ") : "All tiers"}
                  </td>
                  <td className="max-w-[14rem] px-3 py-3 text-caption text-bone-400">
                    {[
                      b.availabilityDependent
                        ? "Subject to availability"
                        : "Not availability-dependent",
                      b.confirmationRequired && "confirmed per booking",
                      b.restrictions,
                      b.validUntil && `until ${formatDate(b.validUntil)}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </td>
                  <td className="px-3 py-3 text-caption text-bone-400">
                    {b.agreementStatus ? AGREEMENT_STATUS_LABEL[b.agreementStatus] : "None"}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill
                      tone={
                        b.status === "active"
                          ? "positive"
                          : b.status === "draft"
                            ? "attention"
                            : "muted"
                      }
                    >
                      {BENEFIT_STATUS_LABEL[b.status]}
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
