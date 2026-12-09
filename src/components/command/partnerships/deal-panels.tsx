import {
  createAgreementAction,
  createBenefitAction,
  decideTermsAction,
  proposeTermsAction,
  recordIntroductionAction,
  setBenefitStatusAction,
  transitionAgreementAction,
} from "@/app/command/commercial-actions";
import { Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import type { AgreementRow } from "@/lib/data/ops/commercial";
import {
  AGREEMENT_KIND_LABEL,
  AGREEMENT_STATUS_LABEL,
  AGREEMENT_TONE,
  AGREEMENT_TRANSITIONS,
  BENEFIT_STATUS_LABEL,
  TERMS_STATUS_LABEL,
  orUnknown,
} from "@/lib/domain/commercial";
import type {
  MemberBenefit,
  PartnerTerms,
  PartnershipProspect,
  ReferralIntroduction,
} from "@/lib/domain/types";
import { AGREEMENT_KINDS } from "@/lib/domain/types";
import { formatDate, formatDateLong } from "@/lib/format";

const TERM_FIELDS: [keyof PartnerTerms, string][] = [
  ["memberBenefits", "Member benefits"],
  ["commission", "Commission"],
  ["pricing", "Pricing"],
  ["paymentTerms", "Payment terms"],
  ["cancellation", "Cancellation"],
  ["exclusivity", "Exclusivity"],
  ["marketing", "Marketing"],
  ["dataHandling", "Data handling"],
  ["termLength", "Term"],
];

export function TermsPanel({
  prospect: p,
  terms,
}: {
  prospect: PartnershipProspect;
  terms: PartnerTerms[];
}) {
  return (
    <div className="grid gap-6">
      <Panel title="Record terms">
        <p className="mb-4 text-caption text-bone-500">
          Every version is kept. Member value comes first: say what the arrangement does for members
          before what it does for Biluxr. Recording a proposal is what negotiation relies on.
        </p>
        <ActionForm action={proposeTermsAction} hidden={{ prospectId: p.id }} submit="Record terms">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="From" htmlFor="t-origin">
              <Select id="t-origin" name="origin" dense>
                <option value="biluxr">Biluxr</option>
                <option value="partner">The partner</option>
              </Select>
            </Field>
            <Field label="As" htmlFor="t-status">
              <Select id="t-status" name="status" dense defaultValue="proposed">
                <option value="draft">Internal draft</option>
                <option value="proposed">Proposal</option>
                <option value="countered">Counter-proposal</option>
              </Select>
            </Field>
            <Field label="Member value, 0–5" htmlFor="t-mv">
              <Select id="t-mv" name="memberValue" dense defaultValue="3">
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="What it does for members" htmlFor="t-mvn">
            <Input id="t-mvn" name="memberValueNote" dense required />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            {TERM_FIELDS.map(([k, label]) => (
              <Field key={k} label={label} htmlFor={`t-${k}`} optional>
                <Input id={`t-${k}`} name={k} dense />
              </Field>
            ))}
          </div>
          <Field label="Notes" htmlFor="t-notes" optional>
            <Textarea id="t-notes" name="notes" rows={2} />
          </Field>
        </ActionForm>
      </Panel>

      <Panel title="Versions">
        {terms.length === 0 ? (
          <p className="text-body-sm text-bone-500">No terms recorded.</p>
        ) : (
          <ul className="grid gap-4">
            {terms.map((t) => (
              <li
                key={t.id}
                className="rounded-md bg-ink-950 p-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-body-sm text-bone-100">
                    Version {t.version} · from {t.origin === "biluxr" ? "Biluxr" : "the partner"}
                  </p>
                  <StatusPill
                    tone={
                      t.status === "accepted"
                        ? "positive"
                        : t.status === "rejected"
                          ? "negative"
                          : t.status === "superseded"
                            ? "muted"
                            : "active"
                    }
                  >
                    {TERMS_STATUS_LABEL[t.status]}
                  </StatusPill>
                </div>
                <p className="mt-2 text-body-sm text-bone-200">
                  Member value {t.memberValue}/5 — {t.memberValueNote}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1 text-caption sm:grid-cols-2">
                  {TERM_FIELDS.map(([k, label]) => (
                    <div key={k} className="grid grid-cols-[8rem_1fr] gap-2">
                      <dt className="text-bone-500">{label}</dt>
                      <dd className={t[k] ? "text-bone-300" : "text-bone-600"}>
                        {orUnknown(t[k] as string | null)}
                      </dd>
                    </div>
                  ))}
                </dl>
                {["draft", "proposed", "countered"].includes(t.status) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.status === "draft" && (
                      <ActionForm
                        action={decideTermsAction}
                        hidden={{ termsId: t.id, prospectId: p.id, decision: "proposed" }}
                        submit="Mark as proposed"
                        variant="secondary"
                        inline
                      />
                    )}
                    <ActionForm
                      action={decideTermsAction}
                      hidden={{ termsId: t.id, prospectId: p.id, decision: "accepted" }}
                      submit="Accepted"
                      variant="ghost"
                      inline
                    />
                    <ActionForm
                      action={decideTermsAction}
                      hidden={{ termsId: t.id, prospectId: p.id, decision: "rejected" }}
                      submit="Rejected"
                      variant="ghost"
                      inline
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

export function AgreementsPanel({
  prospect: p,
  agreements,
  benefits,
  introductions,
  isAdmin,
}: {
  prospect: PartnershipProspect;
  agreements: AgreementRow[];
  benefits: MemberBenefit[];
  introductions: ReferralIntroduction[];
  isAdmin: boolean;
}) {
  const signed = agreements.filter((a) => a.status === "signed");
  return (
    <div className="grid gap-6">
      <Panel title="Agreements">
        <p className="mb-4 text-caption text-bone-500">
          Draft → legal review → ready for signature → signed. Signature needs the counsel&rsquo;s
          review on record, the reference, the date, the counterparty signatory, and an
          administrator&rsquo;s authorization. Biluxr never signs from this screen; it records a
          signature that happened.
        </p>
        <ActionForm
          action={createAgreementAction}
          hidden={{ prospectId: p.id }}
          submit="Draft agreement"
          className="mb-5"
        >
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <Field label="Kind" htmlFor="ag-kind">
              <Select
                id="ag-kind"
                name="kind"
                dense
                defaultValue={p.kind === "referral" ? "referral" : "preferred_partner"}
              >
                {AGREEMENT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {AGREEMENT_KIND_LABEL[k]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title" htmlFor="ag-title">
              <Input id="ag-title" name="title" dense defaultValue={`${p.organization} terms`} />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Effective" htmlFor="ag-eff" optional>
              <Input id="ag-eff" name="effectiveOn" type="date" dense />
            </Field>
            <Field label="Expires" htmlFor="ag-exp" optional>
              <Input id="ag-exp" name="expiresOn" type="date" dense />
            </Field>
          </div>
        </ActionForm>
        {agreements.length === 0 ? (
          <p className="text-body-sm text-bone-500">No agreements.</p>
        ) : (
          <ul className="grid gap-4">
            {agreements.map((a) => (
              <li
                key={a.id}
                className="rounded-md bg-ink-950 p-4 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-body-sm text-bone-100">
                    {a.title}{" "}
                    <span className="text-bone-500">· {AGREEMENT_KIND_LABEL[a.kind]}</span>
                  </p>
                  <StatusPill tone={AGREEMENT_TONE[a.status]}>
                    {AGREEMENT_STATUS_LABEL[a.status]}
                  </StatusPill>
                </div>
                <p className="mt-1 text-caption text-bone-500">
                  {[
                    a.reference && `Ref ${a.reference}`,
                    a.signedOn && `signed ${formatDateLong(a.signedOn)}`,
                    a.counterpartySignatory && `by ${a.counterpartySignatory}`,
                    a.authorizer && `authorized by ${a.authorizer.name}`,
                    a.expiresOn && `expires ${formatDate(a.expiresOn)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Not signed"}
                </p>
                {a.legalReviewNote && (
                  <p className="mt-1 text-caption text-bone-400">
                    Legal review: {a.legalReviewNote}
                  </p>
                )}
                {a.terminatedReason && (
                  <p className="mt-1 text-caption text-status-clay">
                    Terminated: {a.terminatedReason}
                  </p>
                )}
                <div className="mt-3 grid gap-2">
                  {AGREEMENT_TRANSITIONS[a.status].map((to) => {
                    if (to === "signed" && !isAdmin)
                      return (
                        <p key={to} className="text-caption text-bone-500">
                          An administrator records the signature.
                        </p>
                      );
                    return (
                      <ActionForm
                        key={to}
                        action={transitionAgreementAction}
                        hidden={{ agreementId: a.id, prospectId: p.id, to }}
                        submit={to === "signed" ? "Record signature" : AGREEMENT_STATUS_LABEL[to]}
                        variant={to === "terminated" ? "ghost" : "secondary"}
                        inline={to !== "signed" && to !== "ready_for_signature"}
                      >
                        {to === "ready_for_signature" && !a.legalReviewNote && (
                          <Input
                            name="legalReviewNote"
                            dense
                            placeholder="What counsel said"
                            aria-label="Legal review note"
                            className="min-w-0 flex-1"
                          />
                        )}
                        {to === "signed" && (
                          <div className="grid gap-2 sm:grid-cols-3">
                            <Input
                              name="reference"
                              dense
                              placeholder="Reference"
                              aria-label="Agreement reference"
                            />
                            <Input name="signedOn" type="date" dense aria-label="Signed on" />
                            <Input
                              name="counterpartySignatory"
                              dense
                              placeholder="Their signatory"
                              aria-label="Counterparty signatory"
                            />
                          </div>
                        )}
                        {to === "terminated" && (
                          <Input
                            name="terminatedReason"
                            dense
                            placeholder="Reason"
                            aria-label="Reason for terminating"
                            className="w-48"
                          />
                        )}
                      </ActionForm>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Member benefits">
        <p className="mb-4 text-caption text-bone-500">
          A benefit reaches members only when it is active under a signed, current agreement with
          this partner. Anything that depends on the day, such as an upgrade, is marked so and is
          never shown as guaranteed.
        </p>
        <ActionForm
          action={createBenefitAction}
          hidden={{ prospectId: p.id }}
          submit="Draft benefit"
          className="mb-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Title" htmlFor="b-title">
              <Input id="b-title" name="title" dense required />
            </Field>
            <Field
              label="Eligible tiers"
              htmlFor="b-elig"
              optional
              hint="Comma-separated slugs; blank for all."
            >
              <Input id="b-elig" name="eligibility" dense />
            </Field>
          </div>
          <Field label="Description" htmlFor="b-desc">
            <Textarea id="b-desc" name="description" rows={2} required />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Restrictions" htmlFor="b-res" optional>
              <Input id="b-res" name="restrictions" dense />
            </Field>
            <Field label="Valid from" htmlFor="b-from" optional>
              <Input id="b-from" name="validFrom" type="date" dense />
            </Field>
            <Field label="Valid until" htmlFor="b-until" optional>
              <Input id="b-until" name="validUntil" type="date" dense />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="How members redeem it"
              htmlFor="b-redeem"
              optional
              hint="Required before it goes live."
            >
              <Input id="b-redeem" name="redemptionInstructions" dense />
            </Field>
            <Field
              label="Evidence"
              htmlFor="b-evidence"
              optional
              hint="Agreement clause or written confirmation; required to activate."
            >
              <Input id="b-evidence" name="evidenceRef" dense />
            </Field>
          </div>
          <div className="flex flex-wrap gap-5 text-body-sm text-bone-300">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="availabilityDependent" defaultChecked /> Subject to
              availability
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="confirmationRequired" defaultChecked /> Needs
              confirmation per stay
            </label>
          </div>
        </ActionForm>
        {benefits.length === 0 ? (
          <p className="text-body-sm text-bone-500">No benefits.</p>
        ) : (
          <ul className="grid gap-3">
            {benefits.map((b) => (
              <li
                key={b.id}
                className="flex flex-wrap items-start justify-between gap-3 border-l border-white/[0.08] pl-3"
              >
                <div className="min-w-0">
                  <p className="text-body-sm text-bone-100">
                    {b.title}{" "}
                    <span className="text-caption text-bone-500">
                      · {BENEFIT_STATUS_LABEL[b.status]}
                    </span>
                  </p>
                  <p className="text-caption text-bone-400">{b.description}</p>
                  <p className="text-caption text-bone-600">
                    {[
                      b.availabilityDependent && "subject to availability",
                      b.confirmationRequired && "confirmed per booking",
                      b.restrictions,
                      b.validUntil && `until ${formatDate(b.validUntil)}`,
                      b.evidenceRef ? `evidence: ${b.evidenceRef}` : "no evidence recorded",
                      b.redemptionInstructions
                        ? `redeem: ${b.redemptionInstructions}`
                        : "no redemption instructions",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                {b.status !== "active" ? (
                  <ActionForm
                    action={setBenefitStatusAction}
                    hidden={{ benefitId: b.id, prospectId: p.id, status: "active" }}
                    submit="Activate"
                    variant="secondary"
                    inline
                  >
                    {signed.length > 0 && (
                      <Select
                        name="agreementId"
                        dense
                        aria-label="Under agreement"
                        defaultValue={b.agreementId ?? signed[0]!.id}
                      >
                        {signed.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.reference ?? a.title}
                          </option>
                        ))}
                      </Select>
                    )}
                  </ActionForm>
                ) : (
                  <ActionForm
                    action={setBenefitStatusAction}
                    hidden={{ benefitId: b.id, prospectId: p.id, status: "suspended" }}
                    submit="Suspend"
                    variant="ghost"
                    inline
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {p.kind === "referral" && (
        <Panel title="Introductions">
          <p className="mb-4 text-caption text-bone-500">
            Record that this relationship introduced someone. Record nothing about their finances.
          </p>
          <ActionForm
            action={recordIntroductionAction}
            hidden={{ prospectId: p.id }}
            submit="Record introduction"
            className="mb-4"
          >
            <Field label="Note" htmlFor="ri-note" optional>
              <Input id="ri-note" name="note" dense placeholder="e.g. a relocating client" />
            </Field>
          </ActionForm>
          {introductions.length === 0 ? (
            <p className="text-body-sm text-bone-500">No introductions yet.</p>
          ) : (
            <ul className="grid gap-2 text-body-sm">
              {introductions.map((i) => (
                <li key={i.id} className="text-bone-300">
                  {formatDate(i.introducedOn)} · {i.status}
                  {i.note ? ` · ${i.note}` : ""}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  );
}
