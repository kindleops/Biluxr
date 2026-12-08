import Link from "next/link";
import { notFound } from "next/navigation";
import {
  convertProspectAction,
  decideDraftAction,
  logInteractionAction,
  proposeDraftAction,
  transitionProspectAction,
  updateProspectAction,
} from "@/app/command/network-actions";
import { CommandPage, KeyValue, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { networkOps, publicRepository } from "@/lib/data";
import { NotFoundError } from "@/lib/data/repository";
import {
  DRAFT_KIND_LABEL,
  INTERACTION_LABEL,
  PARTNERSHIP_TRANSITIONS,
  PROVIDER_STATUS_LABEL,
  STAGE_LABEL,
  STAGE_TONE,
  stageBlocker,
} from "@/lib/domain/network";
import { DRAFT_KINDS, PARTNERSHIP_INTERACTION_KINDS } from "@/lib/domain/types";
import { formatDateLong, formatDateTime } from "@/lib/format";

export const metadata = { title: "Prospect" };

export default async function ProspectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const identity = await requireStaff();
  const ops = await networkOps(identity);
  const record = await ops.prospectRecord(id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const { prospect: p, interactions, events, drafts, provider, staff, owner } = record;
  const pub = await publicRepository();
  const [categories, markets] = pub
    ? await Promise.all([pub.listCategories(), pub.listMarkets()])
    : [[], []];
  const next = PARTNERSHIP_TRANSITIONS[p.stage];
  const ctx = {
    interactions,
    agreementReference: p.agreementReference,
    providerId: p.providerId,
    provider,
  };
  const canConvert = !p.providerId && ["negotiating", "agreement_sent", "signed"].includes(p.stage);

  return (
    <CommandPage
      eyebrow={
        <Link href="/command/partnerships" className="hover:text-bone-200">
          ← Partnerships
        </Link>
      }
      title={
        <span className="flex flex-wrap items-center gap-3">
          {p.organization}
          <StatusPill tone={STAGE_TONE[p.stage]} className="font-sans">
            {STAGE_LABEL[p.stage]}
          </StatusPill>
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel title="Log">
            <ActionForm
              action={logInteractionAction}
              hidden={{ prospectId: p.id }}
              submit="Log"
              className="mb-5"
            >
              <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
                <Field label="What happened" htmlFor="int-kind">
                  <Select id="int-kind" name="kind" dense>
                    {PARTNERSHIP_INTERACTION_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {INTERACTION_LABEL[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="When" htmlFor="int-when" optional>
                  <Input id="int-when" name="occurredAt" type="datetime-local" dense />
                </Field>
              </div>
              <Field label="Summary" htmlFor="int-summary">
                <Textarea id="int-summary" name="summary" rows={2} required />
              </Field>
            </ActionForm>
            {interactions.length === 0 ? (
              <p className="text-body-sm text-bone-500">Nothing logged yet.</p>
            ) : (
              <ol className="grid gap-4 border-l border-white/[0.08] pl-4">
                {interactions.map((i) => (
                  <li key={i.id}>
                    <p className="text-caption text-bone-500">
                      {INTERACTION_LABEL[i.kind]} · {formatDateTime(i.occurredAt)}
                      {i.actor && ` · ${i.actor.name}`}
                    </p>
                    <p className="mt-1 text-body-sm whitespace-pre-line text-bone-100">
                      {i.summary}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <Panel title="Drafts">
            <p className="mb-4 text-body-sm text-bone-400">
              Drafts are built only from this record and list every fact they used. Nothing is ever
              sent from Biluxr: approve, send it yourself, then log the email.
            </p>
            <div className="mb-5 flex flex-wrap gap-2">
              {DRAFT_KINDS.map((k) => (
                <ActionForm
                  key={k}
                  action={proposeDraftAction}
                  hidden={{ prospectId: p.id, kind: k }}
                  submit={`Draft ${DRAFT_KIND_LABEL[k].toLowerCase()}`}
                  pendingLabel="Drafting"
                  variant="ghost"
                  inline
                />
              ))}
            </div>
            {drafts.length > 0 && (
              <ul className="grid gap-4">
                {drafts.map((d) => (
                  <li
                    key={d.id}
                    className="rounded-md bg-ink-950 p-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-body-sm text-bone-100">{DRAFT_KIND_LABEL[d.kind]}</p>
                      <StatusPill
                        tone={
                          d.status === "approved"
                            ? "positive"
                            : d.status === "discarded"
                              ? "muted"
                              : "attention"
                        }
                      >
                        {d.status === "approved"
                          ? "Approved"
                          : d.status === "discarded"
                            ? "Discarded"
                            : "For review"}
                      </StatusPill>
                    </div>
                    <p className="mt-1 text-caption text-bone-500">
                      {formatDateTime(d.createdAt)} ·{" "}
                      {d.generator.startsWith("template")
                        ? "Composed from the record"
                        : "Drafted with Biluxr AI"}
                    </p>
                    {d.status === "draft" ? (
                      <ActionForm
                        action={decideDraftAction}
                        hidden={{ draftId: d.id, prospectId: p.id, decision: "approved" }}
                        submit="Approve as edited"
                        className="mt-3"
                      >
                        <label htmlFor={`draft-${d.id}`} className="sr-only">
                          Draft text
                        </label>
                        <Textarea
                          id={`draft-${d.id}`}
                          name="body"
                          rows={9}
                          defaultValue={d.body}
                          className="font-mono text-caption"
                        />
                      </ActionForm>
                    ) : (
                      <pre className="mt-3 text-caption whitespace-pre-wrap text-bone-200">
                        {d.body}
                      </pre>
                    )}
                    {d.status === "draft" && (
                      <ActionForm
                        action={decideDraftAction}
                        hidden={{ draftId: d.id, prospectId: p.id, decision: "discarded" }}
                        submit="Discard"
                        variant="ghost"
                        inline
                        className="mt-2"
                      />
                    )}
                    <details className="mt-3">
                      <summary className="cursor-pointer text-caption text-bone-400">
                        Based on {d.sources.length} fact{d.sources.length === 1 ? "" : "s"}
                      </summary>
                      <ul className="mt-2 grid gap-1 text-caption text-bone-500">
                        {d.sources.map((s) => (
                          <li key={s.label}>
                            {s.label}{" "}
                            <span className="text-bone-600">
                              (
                              {s.origin === "record"
                                ? "record"
                                : s.origin === "staff"
                                  ? "team note"
                                  : "logged interaction"}
                              )
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Details">
            <ActionForm action={updateProspectAction} hidden={{ prospectId: p.id }} submit="Save">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Organization" htmlFor="pr-org">
                  <Input id="pr-org" name="organization" dense defaultValue={p.organization} />
                </Field>
                <Field label="Owner" htmlFor="pr-owner">
                  <Select id="pr-owner" name="ownerId" dense defaultValue={p.ownerId ?? ""}>
                    <option value="">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Category" htmlFor="pr-cat">
                  <Select id="pr-cat" name="categorySlug" dense defaultValue={p.categorySlug ?? ""}>
                    <option value="">—</option>
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Market" htmlFor="pr-mkt">
                  <Select id="pr-mkt" name="marketId" dense defaultValue={p.marketId ?? ""}>
                    <option value="">—</option>
                    {markets.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Priority" htmlFor="pr-pri">
                  <Select id="pr-pri" name="priority" dense defaultValue={String(p.priority)}>
                    <option value="1">High</option>
                    <option value="2">Normal</option>
                    <option value="3">Low</option>
                  </Select>
                </Field>
                <Field label="Source" htmlFor="pr-src" optional>
                  <Input id="pr-src" name="source" dense defaultValue={p.source ?? ""} />
                </Field>
                <Field label="Contact" htmlFor="pr-contact" optional>
                  <Input
                    id="pr-contact"
                    name="contactName"
                    dense
                    defaultValue={p.contactName ?? ""}
                  />
                </Field>
                <Field label="Their role" htmlFor="pr-role" optional>
                  <Input id="pr-role" name="contactRole" dense defaultValue={p.contactRole ?? ""} />
                </Field>
                <Field label="Email" htmlFor="pr-email" optional>
                  <Input
                    id="pr-email"
                    name="contactEmail"
                    type="email"
                    dense
                    defaultValue={p.contactEmail ?? ""}
                  />
                </Field>
                <Field label="Phone" htmlFor="pr-phone" optional>
                  <Input
                    id="pr-phone"
                    name="contactPhone"
                    dense
                    defaultValue={p.contactPhone ?? ""}
                  />
                </Field>
                <Field label="Website" htmlFor="pr-web" optional>
                  <Input id="pr-web" name="website" dense defaultValue={p.website ?? ""} />
                </Field>
                <Field
                  label="Agreement reference"
                  htmlFor="pr-agr"
                  optional
                  hint="Required before signed."
                >
                  <Input
                    id="pr-agr"
                    name="agreementReference"
                    dense
                    defaultValue={p.agreementReference ?? ""}
                  />
                </Field>
              </div>
              <Field label="Why them" htmlFor="pr-why" optional>
                <Textarea
                  id="pr-why"
                  name="valueHypothesis"
                  rows={2}
                  defaultValue={p.valueHypothesis ?? ""}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
                <Field label="Next step" htmlFor="pr-next" optional>
                  <Input id="pr-next" name="nextStep" dense defaultValue={p.nextStep ?? ""} />
                </Field>
                <Field label="By" htmlFor="pr-due" optional>
                  <Input
                    id="pr-due"
                    name="nextStepDue"
                    type="date"
                    dense
                    defaultValue={p.nextStepDue ?? ""}
                  />
                </Field>
              </div>
            </ActionForm>
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Stage">
            {next.length === 0 ? (
              <p className="text-body-sm text-bone-400">No further stages.</p>
            ) : (
              <ul className="grid gap-3">
                {next.map((to) => {
                  const blocker = stageBlocker(to, ctx);
                  return (
                    <li key={to} className="grid gap-1">
                      <ActionForm
                        action={transitionProspectAction}
                        hidden={{ prospectId: p.id, to }}
                        submit={STAGE_LABEL[to]}
                        variant={to === "declined" || to === "paused" ? "ghost" : "secondary"}
                        inline
                      >
                        {(to === "declined" || to === "paused") && (
                          <Input
                            name="reason"
                            dense
                            aria-label={`Reason for ${STAGE_LABEL[to].toLowerCase()}`}
                            placeholder="Reason"
                            className="min-w-0 flex-1"
                          />
                        )}
                      </ActionForm>
                      {blocker && <p className="text-caption text-bone-500">{blocker}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
            {canConvert && (
              <ActionForm
                action={convertProspectAction}
                hidden={{ prospectId: p.id }}
                submit="Create provider record"
                className="mt-4 border-t border-white/[0.05] pt-4"
              >
                <p className="text-caption text-bone-500">
                  Opens a provider record in vetting, carrying the contact and agreement reference.
                </p>
              </ActionForm>
            )}
          </Panel>

          <Panel title="Summary">
            <KeyValue
              items={[
                ["Owner", owner?.name],
                ["Category", categories.find((c) => c.slug === p.categorySlug)?.name],
                ["Market", markets.find((m) => m.id === p.marketId)?.name],
                ["Contact", [p.contactName, p.contactRole].filter(Boolean).join(", ") || null],
                ["Signed", p.signedAt ? formatDateLong(p.signedAt) : null],
                ["Activated", p.activatedAt ? formatDateLong(p.activatedAt) : null],
                [
                  "Provider",
                  provider ? (
                    <Link
                      href={`/command/providers/${provider.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {PROVIDER_STATUS_LABEL[provider.status]}
                    </Link>
                  ) : null,
                ],
              ]}
            />
          </Panel>

          <Panel title="History">
            <ol className="grid gap-2 text-caption">
              {events.map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span className="text-bone-300">{STAGE_LABEL[e.toStage]}</span>
                  <span className="text-bone-500">{formatDateLong(e.createdAt)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </CommandPage>
  );
}
