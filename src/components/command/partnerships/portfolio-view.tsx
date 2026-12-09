import type { ReactNode } from "react";
import { CommandPage } from "@/components/command/page";
import { LinkButton } from "@/components/ui/button";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { parseFilter, rankPortfolio, type PortfolioFilter } from "@/lib/commercial/portfolio";
import { PortfolioFilters } from "./filters";
import { RelationshipTable } from "./relationship-table";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * One register, several lenses. Every Partnership Command list is the same
 * relationship records filtered differently, so there is one source of truth.
 */
export async function PortfolioView({
  title,
  intro,
  fixed = {},
  searchParams,
  show,
  showKind,
  empty,
  aside,
}: {
  title: string;
  intro: ReactNode;
  fixed?: PortfolioFilter & { tiers?: string[] };
  searchParams: SearchParams;
  show?: ("division" | "stage" | "tier" | "kind")[];
  showKind?: boolean;
  empty: { title: string; body?: string };
  aside?: ReactNode;
}) {
  const identity = await requireStaff();
  const ops = await commercialOps(identity);
  const filter = parseFilter(await searchParams);
  const [rows, weights] = await Promise.all([ops.portfolio(), ops.weights()]);
  const { tiers, ...rest } = fixed;
  const scoped = tiers ? rows.filter((r) => r.tier && tiers.includes(r.tier)) : rows;
  const ranked = rankPortfolio(scoped, weights, { ...filter, ...rest });
  return (
    <CommandPage
      eyebrow="Partnership Command"
      title={title}
      actions={
        <LinkButton href="/command/partnerships/new" size="sm" variant="secondary">
          Add relationship
        </LinkButton>
      }
    >
      <div className="mb-6 max-w-3xl text-body-sm text-bone-400">{intro}</div>
      {aside}
      <PortfolioFilters filter={filter} show={show} />
      <p className="mb-3 text-caption text-bone-500">
        {ranked.length} relationship{ranked.length === 1 ? "" : "s"} · ranked by weighted score;
        &ldquo;ev.&rdquo; is the share of the weight resting on cited evidence rather than
        inference.
      </p>
      <RelationshipTable rows={ranked} empty={empty} showKind={showKind} />
    </CommandPage>
  );
}
