import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { networkOps, publicRepository } from "@/lib/data";
import {
  DOCUMENT_KIND_LABEL,
  PROVIDER_STATUS_LABEL,
  PROVIDER_TONE,
  documentExpiry,
} from "@/lib/domain/network";
import { formatDateLong } from "@/lib/format";

export const metadata = { title: "Providers" };

export default async function ProvidersPage() {
  const identity = await requireStaff();
  const ops = await networkOps(identity);
  const pub = await publicRepository();
  const [overview, markets, categories] = await Promise.all([
    ops.overview(),
    pub ? pub.listMarkets() : [],
    pub ? pub.listCategories() : [],
  ]);
  const { providers, expiring } = overview;
  const live = providers.filter((p) => p.status === "approved" || p.status === "preferred");
  const atRisk = live.filter((p) => p.gaps.length > 0);

  return (
    <CommandPage
      eyebrow="Biluxr Network"
      title="Providers"
      actions={
        <LinkButton href="/command/providers/new" size="sm" variant="secondary">
          Add provider
        </LinkButton>
      }
    >
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg bg-white/[0.05] sm:grid-cols-4">
        {(
          [
            ["Approved or preferred", live.length],
            ["In vetting", providers.filter((p) => p.status === "vetting").length],
            ["Documents to review", overview.pendingDocuments],
            ["Open engagements", overview.openEngagements],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="bg-ink-950 px-4 py-4">
            <dt className="text-caption text-bone-500">{k}</dt>
            <dd className="mt-1 font-display text-headline font-light text-bone-50 tabular-nums">
              {v}
            </dd>
          </div>
        ))}
      </dl>

      {(atRisk.length > 0 || expiring.length > 0) && (
        <Panel title="Needs attention" className="mb-6">
          <ul className="grid gap-2 text-body-sm">
            {atRisk.map((p) => (
              <li key={p.id} className="flex flex-wrap items-baseline gap-x-3">
                <StatusPill tone="negative">Evidence lapsed</StatusPill>
                <Link
                  href={`/command/providers/${p.id}`}
                  className="text-bone-100 underline-offset-4 hover:underline"
                >
                  {p.name}
                </Link>
                <span className="text-bone-400">
                  is {PROVIDER_STATUS_LABEL[p.status].toLowerCase()} but missing{" "}
                  {p.gaps.map((g) => DOCUMENT_KIND_LABEL[g].toLowerCase()).join(", ")}.
                </span>
              </li>
            ))}
            {expiring.map((d) => (
              <li key={d.id} className="flex flex-wrap items-baseline gap-x-3">
                <StatusPill tone={documentExpiry(d) === "expired" ? "negative" : "attention"}>
                  {documentExpiry(d) === "expired" ? "Expired" : "Expiring"}
                </StatusPill>
                <Link
                  href={`/command/providers/${d.providerId}`}
                  className="text-bone-100 underline-offset-4 hover:underline"
                >
                  {d.providerName}
                </Link>
                <span className="text-bone-400">
                  {DOCUMENT_KIND_LABEL[d.kind]} · {formatDateLong(d.expiresOn!)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {providers.length === 0 ? (
        <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState
            title="No providers yet."
            body="Add the hotels, restaurants, operators and specialists you trust. Vet them, test them, then prefer them."
          />
        </div>
      ) : (
        <ul className="grid gap-px overflow-hidden rounded-lg bg-white/[0.05]">
          <li className="hidden bg-ink-950 px-4 py-2.5 text-caption text-bone-500 sm:grid sm:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_4rem] sm:gap-4">
            <span>Provider</span>
            <span>Category</span>
            <span>Market</span>
            <span>Stage</span>
            <span>Evidence</span>
            <span className="text-right">Score</span>
          </li>
          {providers.map((p) => (
            <li
              key={p.id}
              className="relative grid gap-1 bg-ink-950 px-4 py-3.5 hover:bg-ink-900 sm:grid-cols-[1.4fr_1fr_1fr_1fr_1fr_4rem] sm:items-center sm:gap-4"
            >
              <Link
                href={`/command/providers/${p.id}`}
                className="text-body-sm text-bone-50 after:absolute after:inset-0"
              >
                {p.name}
                {p.isFounding && <span className="ml-2 text-caption text-sable-400">Founding</span>}
              </Link>
              <span className="text-caption text-bone-400">
                {categories.find((c) => c.slug === p.categorySlug)?.name ?? "—"}
              </span>
              <span className="text-caption text-bone-400">
                {markets.find((m) => m.id === p.marketId)?.name ?? "—"}
              </span>
              <span>
                <StatusPill tone={PROVIDER_TONE[p.status]}>
                  {PROVIDER_STATUS_LABEL[p.status]}
                </StatusPill>
              </span>
              <span className="text-caption text-bone-400">
                {p.gaps.length === 0 ? (
                  "Nothing outstanding"
                ) : (
                  <span className="text-status-amber">{p.gaps.length} outstanding</span>
                )}
              </span>
              <span className="font-mono text-caption text-bone-500 sm:text-right">
                {p.performanceScore ?? "—"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </CommandPage>
  );
}
