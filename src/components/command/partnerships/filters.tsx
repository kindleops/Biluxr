import { DIVISION_LABEL, KIND_LABEL, TIER_LABEL } from "@/lib/domain/commercial";
import { STAGE_LABEL } from "@/lib/domain/network";
import {
  DIVISIONS,
  PARTNERSHIP_STAGES,
  RELATIONSHIP_KINDS,
  RELATIONSHIP_TIERS,
} from "@/lib/domain/types";
import type { PortfolioFilter } from "@/lib/commercial/portfolio";
import { Input, Select } from "@/components/ui/field";

/** A plain GET form: filters live in the URL and survive a reload or a share. */
export function PortfolioFilters({
  filter,
  show = ["division", "stage", "tier", "kind"],
}: {
  filter: PortfolioFilter;
  show?: ("division" | "stage" | "tier" | "kind")[];
}) {
  return (
    <form method="get" className="mb-4 flex flex-wrap items-end gap-2" role="search">
      <label className="sr-only" htmlFor="pf-q">
        Search
      </label>
      <Input
        id="pf-q"
        name="q"
        dense
        placeholder="Search"
        defaultValue={filter.q ?? ""}
        className="w-48"
      />
      {show.includes("division") && (
        <Select
          name="division"
          dense
          aria-label="Division"
          defaultValue={filter.division ?? ""}
          className="w-40"
        >
          <option value="">All divisions</option>
          {DIVISIONS.map((d) => (
            <option key={d} value={d}>
              {DIVISION_LABEL[d]}
            </option>
          ))}
        </Select>
      )}
      {show.includes("stage") && (
        <Select
          name="stage"
          dense
          aria-label="Stage"
          defaultValue={filter.stage ?? ""}
          className="w-44"
        >
          <option value="">All stages</option>
          {PARTNERSHIP_STAGES.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABEL[s]}
            </option>
          ))}
        </Select>
      )}
      {show.includes("tier") && (
        <Select
          name="tier"
          dense
          aria-label="Tier"
          defaultValue={filter.tier ?? ""}
          className="w-36"
        >
          <option value="">All tiers</option>
          {RELATIONSHIP_TIERS.map((t) => (
            <option key={t} value={t}>
              {TIER_LABEL[t]}
            </option>
          ))}
        </Select>
      )}
      {show.includes("kind") && (
        <Select
          name="kind"
          dense
          aria-label="Kind"
          defaultValue={filter.kind ?? ""}
          className="w-48"
        >
          <option value="">All kinds</option>
          {RELATIONSHIP_KINDS.map((k) => (
            <option key={k} value={k}>
              {KIND_LABEL[k]}
            </option>
          ))}
        </Select>
      )}
      <button
        type="submit"
        className="h-10 rounded-md px-4 text-body-sm text-bone-200 shadow-[inset_0_0_0_1px_var(--line-subtle)] hover:bg-ink-800"
      >
        Apply
      </button>
    </form>
  );
}
