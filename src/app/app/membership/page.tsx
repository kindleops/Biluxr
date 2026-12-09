import {
  activateCardAction,
  addHouseholdPersonAction,
  revokeHouseholdPersonAction,
} from "@/app/app/actions";
import { MembershipCard, membershipStatusLine } from "@/components/member/membership-card";
import { MemberContainer, MemberPageHeader, SectionHeading } from "@/components/member/page-header";
import { TiltSurface } from "@/components/motion/tilt";
import { ActionForm } from "@/components/ui/action-form";
import { EmptyState } from "@/components/ui/empty-state";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireMember } from "@/lib/auth/session";
import { memberBenefits, memberCredentials, memberRepository } from "@/lib/data";
import { payInvoiceAction } from "@/app/app/credential-actions";
import { CredentialCode } from "@/components/member/credential-code";
import {
  CARD_STATUS_LABEL,
  CARD_TONE,
  PERSON_ROLE_LABEL,
  foundingDesignation,
} from "@/lib/domain/membership";
import { MEMBERSHIP_PERSON_ROLES } from "@/lib/domain/types";
import { formatDateLong, formatMoney } from "@/lib/format";

export const metadata = { title: "Membership" };

export default async function MembershipPage({
  searchParams,
}: {
  searchParams: Promise<{ paid?: string }>;
}) {
  const identity = await requireMember();
  const repo = await memberRepository(identity);
  const credentials = await memberCredentials(identity);
  const [detail, bundle, home, household, invoices, benefits, { paid }] = await Promise.all([
    repo.membership(),
    repo.profile(),
    repo.home(),
    repo.household().catch(() => null),
    credentials.invoices(),
    (await memberBenefits(identity)).mine(),
    searchParams,
  ]);
  const { membership, tier } = detail;
  const card = detail.cards.find((c) => !["replaced", "revoked", "expired"].includes(c.status));

  return (
    <MemberContainer>
      <MemberPageHeader eyebrow="Membership" title="Your membership." />
      {!membership ? (
        <EmptyState
          title="No membership on record."
          body="If you believe this is a mistake, write to us from the contact page."
        />
      ) : (
        <>
          <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
            <TiltSurface className="w-full max-w-md">
              <MembershipCard
                name={bundle.profile.fullName}
                membership={membership}
                tierName={tier?.name ?? null}
              />
            </TiltSurface>
            <dl className="grid gap-5">
              <div>
                <dt className="text-label text-bone-500">Status</dt>
                <dd className="mt-1.5 text-body text-bone-100">
                  {membershipStatusLine(membership)}
                </dd>
              </div>
              {foundingDesignation(membership) && (
                <div>
                  <dt className="text-label text-bone-500">Designation</dt>
                  <dd className="mt-1.5 text-body text-bone-100">
                    {foundingDesignation(membership)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-label text-bone-500">Member since</dt>
                <dd className="mt-1.5 text-body text-bone-100">
                  {membership.startedAt ? formatDateLong(membership.startedAt) : "On activation"}
                </dd>
              </div>
              {membership.renewsAt && (
                <div>
                  <dt className="text-label text-bone-500">Renews</dt>
                  <dd className="mt-1.5 text-body text-bone-100">
                    {formatDateLong(membership.renewsAt)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-label text-bone-500">Concierge</dt>
                <dd className="mt-1.5 text-body text-bone-100">
                  {home.relationshipOwner?.name ?? "Being assigned"}
                </dd>
              </div>
            </dl>
          </div>

          <section className="mt-16" aria-labelledby="card">
            <SectionHeading>
              <span id="card">Your card</span>
            </SectionHeading>
            <div className="rounded-card bg-ink-900 p-5 shadow-[inset_0_0_0_1px_var(--line-subtle)] sm:p-6">
              {!card ? (
                <p className="text-body-sm text-bone-400">
                  {membership.status === "active"
                    ? "Your card has not been issued yet. Your concierge will let you know when it is being made."
                    : "Your card is made once your membership is active."}
                </p>
              ) : (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-body text-bone-100">
                      {card.finish[0]!.toUpperCase() + card.finish.slice(1)}
                    </p>
                    <StatusPill tone={CARD_TONE[card.status]}>
                      {CARD_STATUS_LABEL[card.status]}
                    </StatusPill>
                  </div>
                  {(card.status === "shipped" || card.status === "delivered") && (
                    <>
                      <p className="text-body-sm text-bone-400">
                        {card.shippingCarrier
                          ? `With ${card.shippingCarrier}${card.trackingReference ? ` (${card.trackingReference})` : ""}. `
                          : ""}
                        When it is in your hand, activate it with the serial printed on the back.
                      </p>
                      <ActionForm
                        action={activateCardAction}
                        submit="Activate my card"
                        variant="primary"
                        pendingLabel="Activating"
                        inline
                      >
                        <div className="min-w-0 flex-1">
                          <label htmlFor="serial" className="sr-only">
                            Serial
                          </label>
                          <Input
                            id="serial"
                            name="serial"
                            dense
                            placeholder="BX-0000-XXXX"
                            autoComplete="off"
                            className="font-mono uppercase"
                          />
                        </div>
                      </ActionForm>
                    </>
                  )}
                  {card.status === "active" && card.activatedAt && (
                    <p className="text-body-sm text-bone-400">
                      Active since {formatDateLong(card.activatedAt)}.
                    </p>
                  )}
                  {card.status === "in_production" && (
                    <p className="text-body-sm text-bone-400">
                      Being made by hand. We will tell you when it is on its way.
                    </p>
                  )}
                </div>
              )}
              <p className="mt-4 text-caption text-bone-500">
                Your card identifies you to Biluxr partners. It is not a payment card and carries no
                account number.
              </p>
            </div>
          </section>

          {membership.status === "active" && (
            <section className="mt-16" aria-labelledby="verify">
              <SectionHeading>
                <span id="verify">Confirm your membership to a partner</span>
              </SectionHeading>
              <CredentialCode
                benefits={benefits.map((b) => ({ id: b.id, label: `${b.partner} — ${b.title}` }))}
              />
            </section>
          )}

          {invoices.length > 0 && (
            <section className="mt-16" aria-labelledby="invoices">
              <SectionHeading>
                <span id="invoices">Invoices</span>
              </SectionHeading>
              {paid && (
                <p className="mb-4 text-body-sm text-bone-300" role="status">
                  Thank you. The payment shows as paid once the processor confirms it, usually
                  within a minute.
                </p>
              )}
              <ul className="grid gap-3" data-testid="member-invoices">
                {invoices.map((i) => (
                  <li
                    key={i.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-ink-900 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="text-body-sm text-bone-100">
                        {i.description} ·{" "}
                        {formatMoney({ amountMinor: i.amountMinor, currency: i.currency })}
                      </p>
                      <p className="text-caption text-bone-500">
                        {i.status === "paid" && i.paidAt
                          ? `Paid ${formatDateLong(i.paidAt)}`
                          : i.status === "open"
                            ? "Open"
                            : i.status.replace("_", " ")}
                        {i.mode === "test" && " · test invoice, no money is taken"}
                      </p>
                    </div>
                    {i.status === "open" && i.processor === "stripe" && (
                      <ActionForm
                        action={payInvoiceAction}
                        hidden={{ invoiceId: i.id }}
                        submit="Pay securely"
                        inline
                      />
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-caption text-bone-500">
                Payment is taken on the processor&apos;s secure page. Biluxr never sees your card
                details.
              </p>
            </section>
          )}

          {household && (
            <section className="mt-16" aria-labelledby="household">
              <SectionHeading>
                <span id="household">Household and delegates</span>
              </SectionHeading>
              <p className="mb-5 max-w-xl text-body-sm text-bone-400">
                Your membership includes {household.maxHousehold} household member
                {household.maxHousehold === 1 ? "" : "s"} and {household.maxDelegates} delegate
                {household.maxDelegates === 1 ? "" : "s"} — an assistant or house manager who can
                act within the limits you set. Nothing is shared with anyone until your concierge
                has arranged their access.
              </p>
              {household.people.length > 0 && (
                <ul className="mb-6 grid gap-px overflow-hidden rounded-card bg-white/[0.05]">
                  {household.people.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 bg-ink-900 px-5 py-4"
                    >
                      <div>
                        <p className="text-body text-bone-100">{p.fullName}</p>
                        <p className="text-caption text-bone-500">
                          {PERSON_ROLE_LABEL[p.role]}
                          {p.relationship ? ` · ${p.relationship}` : ""} ·{" "}
                          {p.status === "invited" ? "Access being arranged" : "Has access"}
                        </p>
                      </div>
                      {household.canManage && (
                        <ActionForm
                          action={revokeHouseholdPersonAction}
                          hidden={{ personId: p.id }}
                          submit="Remove"
                          variant="quiet"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {household.canManage && (
                <details className="disclosure group rounded-card shadow-[inset_0_0_0_1px_var(--line-subtle)] [&_summary::-webkit-details-marker]:hidden">
                  <summary className="cursor-pointer list-none px-5 py-4 text-body-sm text-bone-200 hover:text-bone-50">
                    Add someone
                  </summary>
                  <div className="px-5 pb-5">
                    <ActionForm
                      action={addHouseholdPersonAction}
                      submit="Add"
                      pendingLabel="Adding"
                      variant="primary"
                    >
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="hp-name">
                          <Input id="hp-name" name="fullName" required />
                        </Field>
                        <Field label="Role" htmlFor="hp-role">
                          <Select id="hp-role" name="role">
                            {MEMBERSHIP_PERSON_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {PERSON_ROLE_LABEL[r]}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label="Email" htmlFor="hp-email" optional>
                          <Input id="hp-email" name="email" type="email" />
                        </Field>
                        <Field label="Relationship" htmlFor="hp-rel" optional>
                          <Input
                            id="hp-rel"
                            name="relationship"
                            placeholder="Husband, chief of staff…"
                          />
                        </Field>
                      </div>
                      <fieldset className="grid gap-2 sm:grid-cols-2">
                        <legend className="mb-2 text-body-sm font-medium text-bone-200">
                          What they may do
                        </legend>
                        <Checkbox name="canRequest" label="Make requests" />
                        <Checkbox name="canViewRequests" label="See requests" />
                        <Checkbox name="canViewJourneys" label="See journeys" />
                        <Checkbox name="canApprove" label="Approve spending" />
                      </fieldset>
                      <Field
                        label="Approval limit (USD)"
                        htmlFor="hp-limit"
                        optional
                        hint="Only if they may approve spending."
                      >
                        <Input id="hp-limit" name="approvalLimitMinor" inputMode="numeric" />
                      </Field>
                    </ActionForm>
                  </div>
                </details>
              )}
            </section>
          )}

          {tier && tier.privileges.length > 0 && (
            <section className="mt-16" aria-labelledby="privileges">
              <SectionHeading>
                <span id="privileges">What your membership holds</span>
              </SectionHeading>
              <ol className="grid gap-px overflow-hidden rounded-card bg-white/[0.05]">
                {tier.privileges.map((p) => (
                  <li
                    key={p.id}
                    className="grid gap-1 bg-ink-900 px-5 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8"
                  >
                    <p className="text-body text-bone-100">{p.title}</p>
                    <p className="text-body-sm text-bone-400">{p.description}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </MemberContainer>
  );
}
