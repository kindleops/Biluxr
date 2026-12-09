import { createDiscoveryAction, setDiscoveryStatusAction } from "@/app/command/experience-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps, experienceStaff } from "@/lib/data";
import { DISCOVERY_DIVISIONS } from "@/lib/data/ops/experience";
import { DIVISION_LABEL } from "@/lib/domain/commercial";
import { formatDateRange, formatDateTime } from "@/lib/format";
import {
  AVAILABILITY_CLASSES,
  AVAILABILITY_DESCRIPTION,
  AVAILABILITY_LABEL,
} from "@/lib/suppliers/types";

export const metadata = { title: "Discovery" };

const STATUS_TONE = { draft: "neutral", published: "positive", retired: "muted" } as const;

/**
 * What members see on Discover. Every item says how firm it is. Nothing can be
 * published as bookable (no booking connection exists); verified availability
 * needs its source and an expiry; a benefit item needs a live, signed benefit.
 */
export default async function DiscoveryPage() {
  const identity = await requireStaff();
  const [items, benefits] = await Promise.all([
    (await experienceStaff(identity)).curated(),
    (await commercialOps(identity)).benefits(),
  ]);
  const liveBenefits = benefits.filter(
    (b) => b.status === "active" && b.agreementStatus === "signed",
  );
  const now = new Date().toISOString();

  return (
    <CommandPage eyebrow="Members" title="Discovery">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Panel title={`Curated (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-body-sm text-bone-500">
              Nothing curated yet. Members see an honest empty state until something real is
              published.
            </p>
          ) : (
            <ul className="grid gap-2" data-testid="curated-list">
              {items.map((i) => {
                const expired = i.availabilityClass === "verified" && (i.expiresAt ?? "") <= now;
                return (
                  <li
                    key={i.id}
                    className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-body-sm text-bone-100">{i.title}</p>
                        <p className="mt-0.5 text-caption text-bone-500">
                          {DIVISION_LABEL[i.division]}
                          {i.place && ` · ${i.place}`}
                          {(i.startsOn || i.endsOn) &&
                            ` · ${formatDateRange(i.startsOn ?? i.endsOn, i.endsOn)}`}
                          {` · ${AVAILABILITY_LABEL[i.availabilityClass]}`}
                          {i.sourceLabel && ` · source: ${i.sourceLabel}`}
                          {i.expiresAt &&
                            ` · until ${formatDateTime(i.expiresAt, "America/New_York")}`}
                          {i.eligibility.length > 0 && ` · ${i.eligibility.join(", ")} only`}
                        </p>
                        {expired && (
                          <p className="mt-1 text-caption text-status-amber">
                            Expired — members no longer see it. Re-check with the provider.
                          </p>
                        )}
                      </div>
                      <StatusPill tone={STATUS_TONE[i.status]}>{i.status}</StatusPill>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {i.status !== "published" && (
                        <ActionForm
                          action={setDiscoveryStatusAction}
                          hidden={{ itemId: i.id, status: "published" }}
                          submit="Publish"
                          inline
                        />
                      )}
                      {i.status === "published" && (
                        <ActionForm
                          action={setDiscoveryStatusAction}
                          hidden={{ itemId: i.id, status: "draft" }}
                          submit="Unpublish"
                          variant="quiet"
                          inline
                        />
                      )}
                      {i.status !== "retired" && (
                        <ActionForm
                          action={setDiscoveryStatusAction}
                          hidden={{ itemId: i.id, status: "retired" }}
                          submit="Retire"
                          variant="quiet"
                          inline
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <aside className="grid content-start gap-6">
          <Panel title="New opportunity">
            <ActionForm action={createDiscoveryAction} submit="Save as draft" variant="primary">
              <Field label="Title" htmlFor="d-title">
                <Input id="d-title" name="title" />
              </Field>
              <Field
                label="Summary"
                htmlFor="d-summary"
                hint="Plain and specific; say what can change"
              >
                <Textarea id="d-summary" name="summary" rows={3} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Division" htmlFor="d-division">
                  <Select id="d-division" name="division" defaultValue="hospitality">
                    {DISCOVERY_DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {DIVISION_LABEL[d]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Place" htmlFor="d-place">
                  <Input id="d-place" name="place" />
                </Field>
                <Field label="From" htmlFor="d-starts">
                  <Input id="d-starts" name="startsOn" type="date" />
                </Field>
                <Field label="Until" htmlFor="d-ends">
                  <Input id="d-ends" name="endsOn" type="date" />
                </Field>
              </div>
              <Field label="How firm" htmlFor="d-class">
                <Select id="d-class" name="availabilityClass" defaultValue="editorial">
                  {AVAILABILITY_CLASSES.filter((c) => c !== "bookable").map((c) => (
                    <option key={c} value={c}>
                      {AVAILABILITY_LABEL[c]}
                    </option>
                  ))}
                </Select>
              </Field>
              <dl className="grid gap-1 text-caption text-bone-500">
                {AVAILABILITY_CLASSES.filter((c) => c !== "bookable").map((c) => (
                  <div key={c}>
                    <dt className="inline text-bone-300">{AVAILABILITY_LABEL[c]}: </dt>
                    <dd className="inline">{AVAILABILITY_DESCRIPTION[c]}</dd>
                  </div>
                ))}
              </dl>
              <Field label="Source" htmlFor="d-source" hint="Required for indicative and verified">
                <Input id="d-source" name="sourceLabel" placeholder="Operator email, 9 Dec" />
              </Field>
              <div className="grid gap-3">
                <Field label="Checked at" htmlFor="d-verified" hint="Verified only">
                  <Input id="d-verified" name="verifiedAt" type="datetime-local" />
                </Field>
                <Field label="Expires at" htmlFor="d-expires" hint="Verified only">
                  <Input id="d-expires" name="expiresAt" type="datetime-local" />
                </Field>
              </div>
              <Field
                label="Member benefit"
                htmlFor="d-benefit"
                hint="Only live benefits under a signed agreement"
              >
                <Select id="d-benefit" name="benefitId" defaultValue="">
                  <option value="">None</option>
                  {liveBenefits.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.organization} — {b.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </ActionForm>
          </Panel>
        </aside>
      </div>
    </CommandPage>
  );
}
