import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addDocumentAction,
  cancelEngagementAction,
  createEngagementAction,
  grantPortalAccessAction,
  reviewDocumentAction,
  revokePortalAccessAction,
  transitionProviderAction,
  updateProviderAction,
} from "@/app/command/network-actions";
import { CommandPage, KeyValue, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { networkOps, publicRepository, staffRepository } from "@/lib/data";
import { NotFoundError } from "@/lib/data/repository";
import {
  DOCUMENT_KIND_LABEL,
  ENGAGEMENT_STATUS_LABEL,
  ENGAGEMENT_TONE,
  PROVIDER_STATUS_LABEL,
  PROVIDER_TONE,
  PROVIDER_TRANSITIONS,
  STAGE_LABEL,
  canTransitionEngagement,
  documentExpiry,
} from "@/lib/domain/network";
import { PROVIDER_DOCUMENT_KINDS } from "@/lib/domain/types";
import { formatDateLong, formatMoney } from "@/lib/format";

export const metadata = { title: "Provider" };

const TEST_REQUEST: Record<string, string> = {
  not_started: "Not started",
  scheduled: "Scheduled",
  passed: "Passed",
  failed: "Failed",
};

export default async function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const identity = await requireStaff();
  const ops = await networkOps(identity);
  const record = await ops.providerRecord(id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const { provider: p, documents, requirements, gaps, engagements, portalUsers, prospect } = record;
  const pub = await publicRepository();
  const staff = await staffRepository(identity);
  const [markets, categories, openRequests] = await Promise.all([
    pub ? pub.listMarkets() : [],
    pub ? pub.listCategories() : [],
    staff.queue({ status: "open", assignee: "all", priority: "all" }),
  ]);
  const live = p.status === "approved" || p.status === "preferred";
  const nextStages = PROVIDER_TRANSITIONS[p.status];

  return (
    <CommandPage
      eyebrow={
        <Link href="/command/providers" className="hover:text-bone-200">
          ← Providers
        </Link>
      }
      title={
        <span className="flex flex-wrap items-center gap-3">
          {p.name}
          <StatusPill tone={PROVIDER_TONE[p.status]} className="font-sans">
            {PROVIDER_STATUS_LABEL[p.status]}
          </StatusPill>
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="grid min-w-0 content-start gap-6">
          <Panel title="Vetting">
            {requirements.length === 0 ? (
              <p className="text-body-sm text-bone-400">
                No documents are required for this category. Vetting rests on the test request and
                the team&rsquo;s judgement.
              </p>
            ) : (
              <ul className="grid gap-2 text-body-sm">
                {requirements.map((r) => {
                  const missing = gaps.includes(r.documentKind);
                  return (
                    <li key={r.documentKind} className="flex items-start gap-3">
                      <span
                        aria-hidden
                        className={`mt-1.5 size-1.5 shrink-0 rounded-full ${missing ? "bg-status-amber" : "bg-status-moss"}`}
                      />
                      <span>
                        <span className="text-bone-100">{DOCUMENT_KIND_LABEL[r.documentKind]}</span>{" "}
                        <span className="text-bone-500">
                          — {missing ? "missing, unverified or expired" : "verified and current"}
                        </span>
                        {r.note && (
                          <span className="block text-caption text-bone-500">{r.note}</span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-caption text-bone-500">
              Test request: {TEST_REQUEST[p.testRequestStatus]}. Approval is refused by the database
              until every requirement is verified and current; preferred also needs a passed test.
            </p>
          </Panel>

          <Panel title="Documents">
            {documents.length === 0 ? (
              <p className="text-body-sm text-bone-500">No documents on file.</p>
            ) : (
              <ul className="grid gap-px overflow-hidden rounded-md bg-white/[0.05]">
                {documents.map((d) => {
                  const expiry = documentExpiry(d);
                  return (
                    <li key={d.id} className="grid gap-2 bg-ink-950 px-3 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-body-sm text-bone-100">
                          {d.title}{" "}
                          <span className="text-bone-500">· {DOCUMENT_KIND_LABEL[d.kind]}</span>
                        </p>
                        <span className="flex gap-2">
                          {expiry === "expired" && <StatusPill tone="negative">Expired</StatusPill>}
                          {expiry === "expiring" && (
                            <StatusPill tone="attention">Expiring</StatusPill>
                          )}
                          <StatusPill
                            tone={
                              d.status === "verified"
                                ? "positive"
                                : d.status === "rejected"
                                  ? "negative"
                                  : "attention"
                            }
                          >
                            {d.status === "verified"
                              ? "Verified"
                              : d.status === "rejected"
                                ? "Rejected"
                                : "Pending review"}
                          </StatusPill>
                        </span>
                      </div>
                      <p className="text-caption text-bone-500">
                        {[
                          d.issuer,
                          d.expiresOn ? `Expires ${formatDateLong(d.expiresOn)}` : "No expiry",
                          d.reference,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      {d.rejectionReason && (
                        <p className="text-caption text-status-clay">{d.rejectionReason}</p>
                      )}
                      {d.status === "pending" && (
                        <div className="flex flex-wrap gap-2">
                          <ActionForm
                            action={reviewDocumentAction}
                            hidden={{ documentId: d.id, decision: "verified", providerId: p.id }}
                            submit="Verify"
                            inline
                          />
                          <ActionForm
                            action={reviewDocumentAction}
                            hidden={{ documentId: d.id, decision: "rejected", providerId: p.id }}
                            submit="Reject"
                            variant="ghost"
                            inline
                          >
                            <Input
                              name="reason"
                              dense
                              aria-label="Reason for rejecting"
                              placeholder="Reason"
                              className="w-48"
                            />
                          </ActionForm>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <details className="mt-4">
              <summary className="cursor-pointer text-body-sm text-bone-300">
                Record a document
              </summary>
              <ActionForm
                action={addDocumentAction}
                hidden={{ providerId: p.id }}
                submit="Record"
                className="mt-4"
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Kind" htmlFor="doc-kind">
                    <Select id="doc-kind" name="kind" dense>
                      {PROVIDER_DOCUMENT_KINDS.map((k) => (
                        <option key={k} value={k}>
                          {DOCUMENT_KIND_LABEL[k]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Title" htmlFor="doc-title">
                    <Input id="doc-title" name="title" dense required />
                  </Field>
                  <Field label="Issuer" htmlFor="doc-issuer" optional>
                    <Input id="doc-issuer" name="issuer" dense />
                  </Field>
                  <Field label="Expires" htmlFor="doc-expires" optional>
                    <Input id="doc-expires" name="expiresOn" type="date" dense />
                  </Field>
                  <Field
                    label="Reference"
                    htmlFor="doc-ref"
                    optional
                    hint="Where the file is kept. Never a public link."
                    className="sm:col-span-2"
                  >
                    <Input id="doc-ref" name="reference" dense />
                  </Field>
                </div>
              </ActionForm>
            </details>
          </Panel>

          <Panel title="Engagements">
            {engagements.length === 0 ? (
              <p className="text-body-sm text-bone-500">No engagements yet.</p>
            ) : (
              <ul className="grid gap-px overflow-hidden rounded-md bg-white/[0.05]">
                {engagements.map((e) => (
                  <li key={e.id} className="grid gap-1.5 bg-ink-950 px-3 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-mono text-caption text-bone-400">
                        {e.reference}
                        {e.serviceDate && ` · ${formatDateLong(e.serviceDate)}`}
                      </p>
                      <StatusPill tone={ENGAGEMENT_TONE[e.status]}>
                        {ENGAGEMENT_STATUS_LABEL[e.status]}
                      </StatusPill>
                    </div>
                    <p className="text-body-sm text-bone-100">{e.brief}</p>
                    <p className="text-caption text-bone-500">
                      {[
                        e.quote ? `Quoted ${formatMoney(e.quote)}` : null,
                        e.confirmationReference ? `Partner ref ${e.confirmationReference}` : null,
                        e.partnerNote,
                        e.requestId ? "Linked to a request" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Awaiting the partner."}
                    </p>
                    {e.requestId && (
                      <Link
                        href={`/command/requests/${e.requestId}`}
                        className="text-caption text-bone-300 underline-offset-4 hover:underline"
                      >
                        Open request
                      </Link>
                    )}
                    {canTransitionEngagement(e.status, "cancelled") && (
                      <ActionForm
                        action={cancelEngagementAction}
                        hidden={{ engagementId: e.id, providerId: p.id }}
                        submit="Cancel engagement"
                        variant="ghost"
                        inline
                      />
                    )}
                  </li>
                ))}
              </ul>
            )}
            {live ? (
              <details className="mt-4">
                <summary className="cursor-pointer text-body-sm text-bone-300">
                  Engage this partner
                </summary>
                <ActionForm
                  action={createEngagementAction}
                  hidden={{ providerId: p.id }}
                  submit="Send to partner portal"
                  className="mt-4"
                >
                  <Field
                    label="Brief"
                    htmlFor="eng-brief"
                    hint="Only what the service needs. The partner never sees the member's name unless you write it below."
                  >
                    <Textarea id="eng-brief" name="brief" rows={3} required />
                  </Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Date" htmlFor="eng-date" optional>
                      <Input id="eng-date" name="serviceDate" type="date" dense />
                    </Field>
                    <Field label="Window" htmlFor="eng-window" optional>
                      <Input id="eng-window" name="serviceWindow" dense placeholder="Morning" />
                    </Field>
                    <Field label="Party" htmlFor="eng-party" optional>
                      <Input id="eng-party" name="partySize" type="number" min={1} dense />
                    </Field>
                  </div>
                  <Field
                    label="Guest name shown to partner"
                    htmlFor="eng-guest"
                    optional
                    hint="Leave empty to show “A Biluxr member”. Add a name only for a check-in or manifest."
                  >
                    <Input id="eng-guest" name="guestDisplay" dense />
                  </Field>
                  <Field label="Request" htmlFor="eng-request" optional>
                    <Select id="eng-request" name="requestId" dense defaultValue="">
                      <option value="">Not linked</option>
                      {openRequests.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} — {r.member.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </ActionForm>
              </details>
            ) : (
              <p className="mt-4 text-caption text-bone-500">
                Engagements open once the provider is approved.
              </p>
            )}
          </Panel>

          <Panel title="Record">
            <ActionForm action={updateProviderAction} hidden={{ providerId: p.id }} submit="Save">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Legal name" htmlFor="pv-legal" optional>
                  <Input id="pv-legal" name="legalName" dense defaultValue={p.legalName ?? ""} />
                </Field>
                <Field label="Test request" htmlFor="pv-test">
                  <Select
                    id="pv-test"
                    name="testRequestStatus"
                    dense
                    defaultValue={p.testRequestStatus}
                  >
                    {Object.entries(TEST_REQUEST).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Service areas" htmlFor="pv-areas" optional hint="Comma separated">
                  <Input
                    id="pv-areas"
                    name="serviceAreas"
                    dense
                    defaultValue={p.serviceAreas.join(", ")}
                  />
                </Field>
                <Field label="Capabilities" htmlFor="pv-caps" optional hint="Comma separated">
                  <Input
                    id="pv-caps"
                    name="capabilities"
                    dense
                    defaultValue={p.capabilities.join(", ")}
                  />
                </Field>
                <Field label="Agreement reference" htmlFor="pv-agr" optional>
                  <Input
                    id="pv-agr"
                    name="agreementReference"
                    dense
                    defaultValue={p.agreementReference ?? ""}
                  />
                </Field>
                <div className="flex items-end pb-2">
                  <Checkbox
                    name="contracted"
                    label="Under signed agreement"
                    defaultChecked={p.contracted}
                  />
                </div>
              </div>
              <Field label="Terms" htmlFor="pv-terms" optional>
                <Textarea
                  id="pv-terms"
                  name="termsSummary"
                  rows={2}
                  defaultValue={p.termsSummary ?? ""}
                />
              </Field>
              <Field
                label="Internal notes"
                htmlFor="pv-notes"
                optional
                hint="Never shown to the partner."
              >
                <Textarea id="pv-notes" name="notes" rows={3} defaultValue={p.notes ?? ""} />
              </Field>
            </ActionForm>
          </Panel>
        </div>

        <div className="grid content-start gap-6">
          <Panel title="Stage">
            {nextStages.length === 0 ? (
              <p className="text-body-sm text-bone-400">Removed providers cannot be reinstated.</p>
            ) : (
              <div className="grid gap-3">
                {nextStages.map((to) => (
                  <ActionForm
                    key={to}
                    action={transitionProviderAction}
                    hidden={{ providerId: p.id, to }}
                    submit={`Move to ${PROVIDER_STATUS_LABEL[to].toLowerCase()}`}
                    variant={to === "removed" ? "ghost" : "secondary"}
                    inline
                  >
                    {to === "paused" && (
                      <Input
                        name="reason"
                        dense
                        aria-label="Reason for pausing"
                        placeholder="Reason"
                        className="min-w-0 flex-1"
                      />
                    )}
                  </ActionForm>
                ))}
                {gaps.length > 0 && nextStages.includes("approved") && (
                  <p className="text-caption text-status-amber">
                    Approval needs:{" "}
                    {gaps.map((g) => DOCUMENT_KIND_LABEL[g].toLowerCase()).join(", ")}.
                  </p>
                )}
                {p.pausedReason && p.status === "paused" && (
                  <p className="text-caption text-bone-500">Paused: {p.pausedReason}</p>
                )}
              </div>
            )}
          </Panel>

          <Panel title="Profile">
            <KeyValue
              items={[
                ["Category", categories.find((c) => c.slug === p.categorySlug)?.name],
                ["Market", markets.find((m) => m.id === p.marketId)?.name],
                ["Website", p.website],
                [
                  "Contact",
                  [p.contactName, p.contactEmail, p.contactPhone].filter(Boolean).join(" · ") ||
                    null,
                ],
                ["Vetted", p.vettedAt ? formatDateLong(p.vettedAt) : "Not yet"],
                [
                  "Performance",
                  p.performanceScore !== null ? `${p.performanceScore} / 100` : "Not yet scored",
                ],
                [
                  "Pipeline",
                  prospect ? (
                    <Link
                      href={`/command/partnerships/${prospect.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {STAGE_LABEL[prospect.stage]}
                    </Link>
                  ) : null,
                ],
              ]}
            />
          </Panel>

          <Panel title="Partner portal">
            {portalUsers.filter((u) => !u.revokedAt).length === 0 ? (
              <p className="mb-4 text-body-sm text-bone-500">No one at this partner has access.</p>
            ) : (
              <ul className="mb-4 grid gap-2">
                {portalUsers
                  .filter((u) => !u.revokedAt)
                  .map((u) => (
                    <li
                      key={u.userId}
                      className="flex items-center justify-between gap-2 text-body-sm"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-bone-100">
                          {u.person?.name ?? u.email}
                        </span>
                        <span className="text-caption text-bone-500">
                          {u.role === "owner" ? "Owner" : "Staff"}
                        </span>
                      </span>
                      <ActionForm
                        action={revokePortalAccessAction}
                        hidden={{ providerId: p.id, userId: u.userId }}
                        submit="Revoke"
                        variant="ghost"
                        inline
                      />
                    </li>
                  ))}
              </ul>
            )}
            <ActionForm
              action={grantPortalAccessAction}
              hidden={{ providerId: p.id }}
              submit="Grant access"
            >
              <Field
                label="Their email"
                htmlFor="portal-email"
                hint="They must have signed in once. Member and staff accounts cannot be given partner access."
              >
                <Input id="portal-email" name="email" type="email" dense />
              </Field>
              <Field label="Role" htmlFor="portal-role">
                <Select id="portal-role" name="role" dense>
                  <option value="staff">Staff</option>
                  <option value="owner">Owner</option>
                </Select>
              </Field>
            </ActionForm>
            <p className="mt-3 text-caption text-bone-500">
              Partners see only their own engagements and documents — never member records,
              requests, notes or other partners.
            </p>
          </Panel>
        </div>
      </div>
    </CommandPage>
  );
}
