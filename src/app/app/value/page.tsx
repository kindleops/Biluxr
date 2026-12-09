import { MemberContainer, MemberPageHeader, SectionHeading } from "@/components/member/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { requireMember } from "@/lib/auth/session";
import { experienceMember } from "@/lib/data";
import { annualSummary, effectiveBasis, VALUE_KINDS, type ValueKind } from "@/lib/economics/value";
import { formatDateLong, formatMoney } from "@/lib/format";

export const metadata = { title: "Your year" };

const KIND_LABEL: Record<ValueKind, string> = {
  rate_saving: "Preferred rates",
  included_benefit: "Included benefits",
  upgrade: "Upgrades",
  credit: "Credits",
  fee_waived: "Fees waived",
};

/**
 * What the membership returned this year, kept honest: verified figures are
 * backed by a supplier document; everything else is shown separately as an
 * estimate. Other currencies are listed, never converted silently.
 */
export default async function ValuePage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const identity = await requireMember();
  const { entries, fee } = await (await experienceMember(identity)).value();
  const { year: y } = await searchParams;
  const thisYear = new Date().getUTCFullYear();
  const year = /^\d{4}$/.test(y ?? "") ? Number(y) : thisYear;
  const currency = fee?.currency ?? entries[0]?.currency ?? "USD";
  const summary = annualSummary(entries, year, currency, fee?.amountMinor ?? null);
  const yearEntries = entries.filter((e) => e.occurredOn.startsWith(String(year)));
  const years = [
    ...new Set([thisYear, ...entries.map((e) => Number(e.occurredOn.slice(0, 4)))]),
  ].sort((a, b) => b - a);
  const money = (minor: number) => formatMoney({ amountMinor: minor, currency });

  return (
    <MemberContainer>
      <MemberPageHeader eyebrow="Your year" title="What Biluxr returned." />

      {years.length > 1 && (
        <nav aria-label="Year" className="-mt-6 mb-8 flex gap-4 text-caption">
          {years.map((yy) => (
            <a
              key={yy}
              href={`/app/value?year=${yy}`}
              aria-current={yy === year ? "page" : undefined}
              className={yy === year ? "text-bone-50" : "text-bone-500 hover:text-bone-200"}
            >
              {yy}
            </a>
          ))}
        </nav>
      )}

      {yearEntries.length === 0 ? (
        <div className="rounded-card shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState
            title={`Nothing recorded for ${year} yet.`}
            body="When a preferred rate, credit or upgrade is confirmed for you, your concierge records it here with the document behind it. Nothing is estimated on your behalf without saying so."
          />
        </div>
      ) : (
        <>
          <section
            aria-labelledby="totals"
            className="grid gap-3 sm:grid-cols-2"
            data-testid="value-totals"
          >
            <h2 id="totals" className="sr-only">
              Totals
            </h2>
            <div className="rounded-card bg-ink-900 p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
              <p className="text-label text-bone-500">Verified</p>
              <p className="mt-3 font-display text-headline font-light text-bone-50">
                {money(summary.verifiedMinor)}
              </p>
              <p className="mt-2 text-caption text-bone-500">
                Backed by an invoice, folio or confirmation.
                {summary.verifiedMultiple !== null &&
                  ` ${summary.verifiedMultiple}× your annual membership.`}
              </p>
            </div>
            <div className="rounded-card p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
              <p className="text-label text-bone-500">Estimated</p>
              <p className="mt-3 font-display text-headline font-light text-bone-300">
                {money(summary.estimatedMinor)}
              </p>
              <p className="mt-2 text-caption text-bone-500">
                Our best estimate — for example an upgrade that depended on the day. Not added to
                the verified figure.
              </p>
            </div>
          </section>

          <section className="mt-12" aria-labelledby="by-kind">
            <SectionHeading>
              <span id="by-kind">By kind</span>
            </SectionHeading>
            <dl className="grid gap-2 text-body-sm">
              {VALUE_KINDS.filter(
                (k) => summary.byKind[k].verifiedMinor + summary.byKind[k].estimatedMinor > 0,
              ).map((k) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-white/[0.05] pb-2"
                >
                  <dt className="text-bone-300">{KIND_LABEL[k]}</dt>
                  <dd className="text-bone-100">
                    {money(summary.byKind[k].verifiedMinor)}
                    {summary.byKind[k].estimatedMinor > 0 && (
                      <span className="text-bone-500">
                        {" "}
                        + {money(summary.byKind[k].estimatedMinor)} est.
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="mt-12" aria-labelledby="entries">
            <SectionHeading>
              <span id="entries">Each one</span>
            </SectionHeading>
            <ul className="grid gap-3">
              {yearEntries.map((e) => (
                <li
                  key={e.id}
                  className="rounded-lg px-5 py-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <p className="text-body-sm text-bone-100">{e.description}</p>
                    <p className="text-body-sm text-bone-100">
                      {formatMoney({ amountMinor: e.amountMinor, currency: e.currency })}
                    </p>
                  </div>
                  <p className="mt-1 text-caption text-bone-500">
                    {formatDateLong(e.occurredOn)} · {KIND_LABEL[e.kind]} ·{" "}
                    {effectiveBasis(e) === "verified" ? "Verified" : "Estimate"}
                    {e.comparison && ` · Compared with ${e.comparison}`}
                    {e.currency !== currency && " · Other currency, not included in the totals"}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </MemberContainer>
  );
}
