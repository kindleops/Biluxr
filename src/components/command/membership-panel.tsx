import {
  addPersonAction,
  advanceCardAction,
  designateFoundingAction,
  issueCardAction,
  renewMembershipAction,
  revokePersonAction,
  transitionMembershipAction,
  updateMembershipAction,
} from "@/app/command/membership-actions";
import { ActionForm } from "@/components/ui/action-form";
import { KeyValue, Panel } from "@/components/command/page";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import type { MembershipRecord } from "@/lib/data/ops/membership";
import {
  CARD_STATUS_LABEL,
  CARD_TONE,
  CARD_TRANSITIONS,
  MEMBERSHIP_KIND_LABEL,
  MEMBERSHIP_STATUS_LABEL,
  MEMBERSHIP_TONE,
  MEMBERSHIP_TRANSITIONS,
  PERSON_ROLE_LABEL,
  effectiveAnnualFee,
  effectiveInitiationFee,
  effectiveInvitationAllowance,
  foundingDesignation,
} from "@/lib/domain/membership";
import {
  MEMBERSHIP_KINDS,
  MEMBERSHIP_PERSON_ROLES,
  type MembershipStatus,
} from "@/lib/domain/types";
import { formatDateLong, formatDateTime, formatMoney } from "@/lib/format";

const TRANSITION_LABEL: Partial<Record<MembershipStatus, string>> = {
  active: "Activate",
  paused: "Suspend",
  lapsed: "Mark lapsed",
  cancelled: "End membership",
};

const EVENT_LABEL: Record<string, string> = {
  created: "Membership created",
  activated: "Activated",
  renewed: "Renewed",
  tier_changed: "Tier changed",
  kind_changed: "Membership kind changed",
  pricing_changed: "Terms changed",
  suspended: "Suspended",
  reinstated: "Reinstated",
  terminated: "Ended",
  owner_assigned: "Relationship owner assigned",
  founding_assigned: "Founding number given",
  note: "Note",
};

export function MembershipPanel({ record }: { record: MembershipRecord }) {
  const { membership: m, tier, profile } = record;
  const memberId = profile.id;
  const annual = effectiveAnnualFee(m, tier);
  const initiation = effectiveInitiationFee(m, tier);
  const liveCard = record.cards.find((c) => !["replaced", "revoked", "expired"].includes(c.status));
  const canFound = !m.foundingNumber && record.foundingTaken < record.foundingCapacity;
  const history = [
    ...record.events.map((e) => ({
      id: e.id,
      at: e.createdAt,
      text: EVENT_LABEL[e.kind] ?? e.kind,
      note: e.note,
    })),
    ...record.cardEvents.map((e) => ({
      id: e.id,
      at: e.createdAt,
      text: `Card ${CARD_STATUS_LABEL[e.toStatus].toLowerCase()}`,
      note: e.note,
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <div className="grid gap-6">
      <Panel
        title="Membership"
        action={
          <StatusPill tone={MEMBERSHIP_TONE[m.status]}>
            {MEMBERSHIP_STATUS_LABEL[m.status]}
          </StatusPill>
        }
      >
        <KeyValue
          items={[
            ["Tier", `${tier.name}${tier.isHypothesis ? " (hypothesis)" : ""}`],
            ["Kind", MEMBERSHIP_KIND_LABEL[m.kind]],
            ["Number", `№ ${m.memberNumber}`],
            ["Founding", foundingDesignation(m) ?? "—"],
            [
              "Annual",
              annual
                ? `${formatMoney(annual)}${m.annualFee ? " · negotiated" : ""}`
                : "Unpublished",
            ],
            [
              "Initiation",
              initiation
                ? `${formatMoney(initiation)}${m.initiationFee ? " · negotiated" : ""}`
                : "—",
            ],
            ["Terms note", m.pricingNote],
            ["Started", m.startedAt ? formatDateLong(m.startedAt) : null],
            [
              "Renews",
              m.renewsAt
                ? `${formatDateLong(m.renewsAt)}${m.autoRenew ? "" : " · not auto-renewing"}`
                : null,
            ],
            ["Invitations", effectiveInvitationAllowance(m, tier)],
            ...(m.suspensionReason
              ? ([["Suspended", m.suspensionReason]] as [string, string][])
              : []),
            ...(m.terminationReason
              ? ([["Ended", m.terminationReason]] as [string, string][])
              : []),
          ]}
        />
        <div className="mt-5 grid gap-3 border-t border-white/[0.05] pt-4">
          {MEMBERSHIP_TRANSITIONS[m.status].map((to) => (
            <ActionForm
              key={to}
              action={transitionMembershipAction}
              hidden={{ memberId, to }}
              submit={TRANSITION_LABEL[to] ?? to}
              variant={to === "active" ? "primary" : to === "cancelled" ? "danger" : "secondary"}
              inline
            >
              {(to === "paused" || to === "cancelled" || to === "lapsed") && (
                <div className="min-w-0 flex-1">
                  <Input
                    name="reason"
                    dense
                    placeholder="Reason (recorded)"
                    aria-label={`Reason to ${TRANSITION_LABEL[to]}`}
                  />
                </div>
              )}
            </ActionForm>
          ))}
          <div className="flex flex-wrap gap-2">
            {m.status === "active" && (
              <ActionForm
                action={renewMembershipAction}
                hidden={{ memberId }}
                submit="Renew a year"
                variant="quiet"
              />
            )}
            {canFound && (
              <ActionForm
                action={designateFoundingAction}
                hidden={{ memberId }}
                submit={`Give founding number (${record.foundingTaken}/${record.foundingCapacity})`}
                variant="quiet"
              />
            )}
          </div>
        </div>
        <details className="disclosure group mt-5 border-t border-white/[0.05] pt-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer list-none text-body-sm text-bone-300 hover:text-bone-50">
            Terms and tier
          </summary>
          <div className="pt-4">
            <ActionForm
              action={updateMembershipAction}
              hidden={{ memberId }}
              submit="Save terms"
              pendingLabel="Saving"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Tier" htmlFor="m-tier">
                  <Select id="m-tier" name="tierId" dense defaultValue={m.tierId}>
                    {record.tiers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                        {t.isHypothesis ? " (hypothesis)" : ""}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Kind" htmlFor="m-kind">
                  <Select id="m-kind" name="kind" dense defaultValue={m.kind}>
                    {MEMBERSHIP_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {MEMBERSHIP_KIND_LABEL[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Negotiated annual (USD)" htmlFor="m-annual" hint="Blank = tier fee">
                  <Input
                    id="m-annual"
                    name="annualFeeMinor"
                    dense
                    defaultValue={m.annualFee ? m.annualFee.amountMinor / 100 : ""}
                  />
                </Field>
                <Field label="Negotiated initiation (USD)" htmlFor="m-init" hint="Blank = tier fee">
                  <Input
                    id="m-init"
                    name="initiationFeeMinor"
                    dense
                    defaultValue={m.initiationFee ? m.initiationFee.amountMinor / 100 : ""}
                  />
                </Field>
                <Field label="Invitations" htmlFor="m-inv" hint="Blank = tier allowance">
                  <Input
                    id="m-inv"
                    name="invitationAllowance"
                    type="number"
                    min={0}
                    dense
                    defaultValue={m.invitationAllowance ?? ""}
                  />
                </Field>
              </div>
              <Field
                label="Why these terms"
                htmlFor="m-note"
                optional
                hint="Recorded with every change in terms."
              >
                <Input id="m-note" name="pricingNote" dense defaultValue={m.pricingNote ?? ""} />
              </Field>
              <Checkbox
                name="autoRenew"
                defaultChecked={m.autoRenew}
                label="Renews automatically"
              />
            </ActionForm>
          </div>
        </details>
      </Panel>

      <Panel
        title={`Household and delegates · ${record.people.filter((p) => p.status !== "revoked").length}`}
      >
        <p className="mb-4 text-caption text-bone-500">
          {tier.name} includes {tier.maxHouseholdMembers} household member
          {tier.maxHouseholdMembers === 1 ? "" : "s"} and {tier.maxDelegates} delegate
          {tier.maxDelegates === 1 ? "" : "s"}. People added here have no access until they accept
          and sign in.
        </p>
        {record.people.filter((p) => p.status !== "revoked").length > 0 && (
          <ul className="mb-4 grid gap-px overflow-hidden rounded-md bg-white/[0.05]">
            {record.people
              .filter((p) => p.status !== "revoked")
              .map((p) => (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-ink-900 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-body-sm text-bone-100">
                      {p.fullName}{" "}
                      <span className="text-caption text-bone-500">
                        · {PERSON_ROLE_LABEL[p.role]}
                        {p.relationship ? `, ${p.relationship}` : ""}
                      </span>
                    </p>
                    <p className="text-caption text-bone-500">
                      {[
                        p.canRequest && "requests",
                        p.canViewRequests && "sees requests",
                        p.canViewJourneys && "sees journeys",
                        p.canApprove &&
                          `approves to ${formatMoney({ amountMinor: p.approvalLimitMinor, currency: "USD" })}`,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "No permissions"}
                      {" · "}
                      {p.status === "invited" ? "Invited" : "Active"}
                    </p>
                  </div>
                  <ActionForm
                    action={revokePersonAction}
                    hidden={{ personId: p.id, memberId }}
                    submit="Revoke"
                    variant="quiet"
                  />
                </li>
              ))}
          </ul>
        )}
        <details className="disclosure group [&_summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer list-none text-body-sm text-bone-300 hover:text-bone-50">
            Add a person
          </summary>
          <div className="pt-4">
            <ActionForm
              action={addPersonAction}
              hidden={{ memberId }}
              submit="Add"
              pendingLabel="Adding"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" htmlFor="p-name">
                  <Input id="p-name" name="fullName" dense required />
                </Field>
                <Field label="Role" htmlFor="p-role">
                  <Select id="p-role" name="role" dense>
                    {MEMBERSHIP_PERSON_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {PERSON_ROLE_LABEL[r]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Email" htmlFor="p-email" optional>
                  <Input id="p-email" name="email" type="email" dense />
                </Field>
                <Field label="Relationship" htmlFor="p-rel" optional>
                  <Input id="p-rel" name="relationship" dense placeholder="Wife, chief of staff…" />
                </Field>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <Checkbox name="canRequest" label="May make requests" />
                <Checkbox name="canViewRequests" label="May see requests" />
                <Checkbox name="canViewJourneys" label="May see journeys" />
                <Checkbox name="canApprove" label="May approve spending" />
              </div>
              <Field
                label="Approval limit (USD)"
                htmlFor="p-limit"
                optional
                hint="Only applies if approval is granted."
              >
                <Input id="p-limit" name="approvalLimitMinor" dense />
              </Field>
            </ActionForm>
          </div>
        </details>
      </Panel>

      <Panel title="Card">
        {record.cards.length === 0 ? (
          <p className="mb-4 text-body-sm text-bone-500">No card issued.</p>
        ) : (
          <ul className="mb-4 grid gap-3">
            {record.cards.map((c) => (
              <li
                key={c.id}
                className="grid gap-2 rounded-md bg-ink-950 p-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-body-sm text-bone-100">{c.serial ?? "—"}</span>
                  <StatusPill tone={CARD_TONE[c.status]}>{CARD_STATUS_LABEL[c.status]}</StatusPill>
                </div>
                <p className="text-caption text-bone-500">
                  {c.finish[0]!.toUpperCase() + c.finish.slice(1)}
                  {c.shippingCarrier ? ` · ${c.shippingCarrier}` : ""}
                  {c.trackingReference ? ` · ${c.trackingReference}` : ""}
                  {c.activatedAt ? ` · activated ${formatDateLong(c.activatedAt)}` : ""}
                  {c.revocationReason ? ` · ${c.revocationReason}` : ""}
                </p>
                {c === liveCard && (
                  <div className="grid gap-2 border-t border-white/[0.05] pt-2">
                    {CARD_TRANSITIONS[c.status]
                      .filter((to) => to !== "replaced" && to !== "expired")
                      .map((to) => (
                        <ActionForm
                          key={to}
                          action={advanceCardAction}
                          hidden={{ cardId: c.id, memberId, to }}
                          submit={
                            to === "shipped"
                              ? "Mark shipped"
                              : to === "delivered"
                                ? "Mark delivered"
                                : to === "active"
                                  ? "Activate on member's behalf"
                                  : to === "suspended"
                                    ? "Suspend"
                                    : to === "revoked"
                                      ? "Revoke"
                                      : CARD_STATUS_LABEL[to]
                          }
                          variant={to === "revoked" ? "danger" : "quiet"}
                          inline
                        >
                          {to === "shipped" && (
                            <>
                              <Input
                                name="carrier"
                                dense
                                placeholder="Carrier"
                                aria-label="Carrier"
                                className="w-36"
                              />
                              <Input
                                name="tracking"
                                dense
                                placeholder="Tracking"
                                aria-label="Tracking reference"
                                className="w-36"
                              />
                            </>
                          )}
                          {(to === "revoked" || to === "suspended") && (
                            <Input
                              name="reason"
                              dense
                              placeholder="Reason"
                              aria-label="Reason"
                              className="w-48"
                            />
                          )}
                        </ActionForm>
                      ))}
                    {["shipped", "delivered", "active", "suspended"].includes(c.status) && (
                      <ActionForm
                        action={issueCardAction}
                        hidden={{ memberId, replaces: c.id, finish: c.finish }}
                        submit="Replace card"
                        variant="quiet"
                      />
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {!liveCard && m.status === "active" && (
          <ActionForm action={issueCardAction} hidden={{ memberId }} submit="Issue a card" inline>
            <div className="w-40">
              <Select name="finish" dense aria-label="Finish" defaultValue="obsidian">
                <option value="obsidian">Obsidian</option>
                <option value="titanium">Titanium</option>
                <option value="ivory">Ivory (Private)</option>
              </Select>
            </div>
          </ActionForm>
        )}
        <p className="mt-3 text-caption text-bone-500">
          A membership credential, never a payment card.
        </p>
      </Panel>

      <Panel title="History">
        <ol className="grid gap-2">
          {history.map((h) => (
            <li key={h.id} className="grid grid-cols-[10.5rem_1fr] gap-3 text-body-sm">
              <span className="font-mono text-caption text-bone-500 tabular-nums">
                {formatDateTime(h.at)}
              </span>
              <span className="text-bone-300">
                {h.text}
                {h.note ? <span className="text-bone-500"> — {h.note}</span> : null}
              </span>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
