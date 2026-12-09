import { recordValueAction } from "@/app/command/experience-actions";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import type { MemberValueEntry } from "@/lib/data/ops/experience";
import { annualSummary, effectiveBasis, VALUE_KINDS, type ValueKind } from "@/lib/economics/value";
import { formatDateLong, formatMoney } from "@/lib/format";

const KIND: Record<ValueKind, string> = {
  rate_saving: "Rate saving",
  included_benefit: "Included benefit",
  upgrade: "Upgrade",
  credit: "Credit",
  fee_waived: "Fee waived",
};

/**
 * The member-value ledger as staff keep it. Verified needs the document; a
 * saving needs what it was compared with; availability-dependent benefits are
 * estimates. Members see the same entries on their "Your year" page.
 */
export function ValuePanel({
  memberId,
  entries,
  feeMinor,
  currency,
  today,
}: {
  memberId: string;
  entries: MemberValueEntry[];
  feeMinor: number | null;
  currency: string;
  today: string;
}) {
  const year = Number(today.slice(0, 4));
  const s = annualSummary(entries, year, currency, feeMinor);
  const money = (minor: number) => formatMoney({ amountMinor: minor, currency });
  return (
    <div className="grid gap-5" data-testid="value-panel">
      <p className="text-body-sm text-bone-300">
        {year}: <span className="text-bone-50">{money(s.verifiedMinor)}</span> verified
        {s.estimatedMinor > 0 && (
          <span className="text-bone-500"> · {money(s.estimatedMinor)} estimated</span>
        )}
        {s.verifiedMultiple !== null && (
          <span className="text-bone-500"> · {s.verifiedMultiple}× the fee</span>
        )}
      </p>
      {entries.length > 0 && (
        <ul className="grid gap-1.5">
          {entries.slice(0, 8).map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-2 text-caption">
              <span className="text-bone-200">
                {e.description}{" "}
                <span className="text-bone-500">
                  · {formatDateLong(e.occurredOn)} · {KIND[e.kind]} ·{" "}
                  {effectiveBasis(e) === "verified" ? `verified (${e.evidenceRef})` : "estimate"}
                </span>
              </span>
              <span className="text-bone-100">
                {formatMoney({ amountMinor: e.amountMinor, currency: e.currency })}
              </span>
            </li>
          ))}
        </ul>
      )}
      <details className="rounded-md shadow-[inset_0_0_0_1px_var(--line-subtle)]">
        <summary className="cursor-pointer px-4 py-3 text-body-sm text-bone-200 hover:text-bone-50">
          Record value
        </summary>
        <div className="px-4 pb-4">
          <ActionForm
            action={recordValueAction}
            hidden={{ memberId }}
            submit="Record"
            variant="primary"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="What the member received" htmlFor="v-desc" className="sm:col-span-2">
                <Input id="v-desc" name="description" placeholder="Preferred rate, three nights" />
              </Field>
              <Field label="Kind" htmlFor="v-kind">
                <Select id="v-kind" name="kind" defaultValue="credit">
                  {VALUE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Date" htmlFor="v-date">
                <Input id="v-date" name="occurredOn" type="date" defaultValue={today} />
              </Field>
              <Field label="Amount" htmlFor="v-amount" hint="Whole units">
                <Input id="v-amount" name="amountMajor" inputMode="decimal" />
              </Field>
              <Field label="Currency" htmlFor="v-currency">
                <Input id="v-currency" name="currency" defaultValue={currency} maxLength={3} />
              </Field>
              <Field label="Basis" htmlFor="v-basis">
                <Select id="v-basis" name="basis" defaultValue="estimated">
                  <option value="estimated">Estimate</option>
                  <option value="verified">Verified by a document</option>
                </Select>
              </Field>
              <Field
                label="Document"
                htmlFor="v-evidence"
                hint="Invoice, folio or confirmation reference"
              >
                <Input id="v-evidence" name="evidenceRef" />
              </Field>
              <Field
                label="Compared with"
                htmlFor="v-comparison"
                hint="For savings: the same room, dates and terms"
                className="sm:col-span-2"
              >
                <Input id="v-comparison" name="comparison" />
              </Field>
            </div>
            <Checkbox
              name="availabilityDependent"
              label="Depended on availability on the day (recorded as an estimate)"
            />
          </ActionForm>
        </div>
      </details>
    </div>
  );
}
