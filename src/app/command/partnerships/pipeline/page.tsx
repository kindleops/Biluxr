import Link from "next/link";
import { CommandPage } from "@/components/command/page";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { networkOps, publicRepository } from "@/lib/data";
import { PIPELINE_COLUMNS, STAGE_LABEL, STAGE_TONE } from "@/lib/domain/network";
import { formatDate, formatRelative } from "@/lib/format";

export const metadata = { title: "Pipeline" };

const PRIORITY = { 1: "High", 2: "Normal", 3: "Low" } as const;

export default async function PartnershipsPage() {
  const identity = await requireStaff();
  const ops = await networkOps(identity);
  const pub = await publicRepository();
  const [rows, categories, markets] = await Promise.all([
    ops.pipeline(),
    pub ? pub.listCategories() : [],
    pub ? pub.listMarkets() : [],
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const columns = PIPELINE_COLUMNS.map((stage) => ({
    stage,
    items: rows.filter((r) => r.stage === stage),
  })).filter(
    (c) =>
      c.items.length > 0 ||
      ["discovered", "researched", "contacted", "negotiation", "agreement", "active"].includes(
        c.stage,
      ),
  );
  const closed = rows.filter((r) =>
    ["paused", "declined", "inactive", "terminated"].includes(r.stage),
  );

  return (
    <CommandPage
      eyebrow="Partnership Command"
      title="Pipeline"
      actions={
        <LinkButton href="/command/partnerships/new" size="sm" variant="secondary">
          Add relationship
        </LinkButton>
      }
    >
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Each stage is a claim the record must support: researched needs evidence, contacted needs a
        logged message or conversation, agreement needs a signed agreement authorized by an
        administrator, active needs an approved provider with a passed test. No prospect is ever
        shown publicly as a partner.
      </p>
      {rows.length === 0 ? (
        <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState title="No prospects yet." body="Add the partners members will need first." />
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8">
          <ol className="flex min-w-max gap-3">
            {columns.map((c) => (
              <li key={c.stage} className="w-64 shrink-0">
                <h2 className="text-label flex items-baseline justify-between px-1 pb-2 text-bone-400">
                  {STAGE_LABEL[c.stage]}
                  <span className="font-mono text-caption text-bone-600">{c.items.length}</span>
                </h2>
                <ul className="grid gap-2">
                  {c.items.slice(0, 25).map((r) => {
                    const overdue = r.nextStepDue && r.nextStepDue < today;
                    return (
                      <li
                        key={r.id}
                        className="relative rounded-md bg-ink-900 px-3 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)] hover:bg-ink-800"
                      >
                        <Link
                          href={`/command/partnerships/${r.id}`}
                          className="text-body-sm text-bone-50 after:absolute after:inset-0"
                        >
                          {r.organization}
                        </Link>
                        <p className="mt-1 text-caption text-bone-500">
                          {[
                            categories.find((x) => x.slug === r.categorySlug)?.name,
                            markets.find((m) => m.id === r.marketId)?.name,
                            r.priority === 1 ? PRIORITY[1] : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {r.nextStep && (
                          <p
                            className={`mt-2 text-caption ${overdue ? "text-status-amber" : "text-bone-300"}`}
                          >
                            {r.nextStep}
                            {r.nextStepDue &&
                              ` · ${overdue ? "overdue since" : "by"} ${formatDate(r.nextStepDue)}`}
                          </p>
                        )}
                        <p className="mt-2 text-caption text-bone-600">
                          {r.lastInteractionAt
                            ? `Last contact ${formatRelative(r.lastInteractionAt)}`
                            : "No contact logged"}
                        </p>
                      </li>
                    );
                  })}
                  {c.items.length > 25 && (
                    <li className="px-1 text-caption">
                      <Link
                        href={`/command/partnerships/opportunities?stage=${c.stage}`}
                        className="text-bone-400 hover:text-bone-100"
                      >
                        {c.items.length - 25} more in Opportunities →
                      </Link>
                    </li>
                  )}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      )}
      {closed.length > 0 && (
        <section className="mt-8">
          <h2 className="text-label pb-2 text-bone-400">Paused, inactive and closed</h2>
          <ul className="grid gap-px overflow-hidden rounded-lg bg-white/[0.05]">
            {closed.map((r) => (
              <li
                key={r.id}
                className="relative flex flex-wrap items-baseline gap-3 bg-ink-950 px-4 py-3 hover:bg-ink-900"
              >
                <Link
                  href={`/command/partnerships/${r.id}`}
                  className="text-body-sm text-bone-100 after:absolute after:inset-0"
                >
                  {r.organization}
                </Link>
                <StatusPill tone={STAGE_TONE[r.stage]}>{STAGE_LABEL[r.stage]}</StatusPill>
                <span className="text-caption text-bone-500">
                  {r.declinedReason ?? r.pausedReason ?? r.inactiveReason ?? r.terminatedReason}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </CommandPage>
  );
}
