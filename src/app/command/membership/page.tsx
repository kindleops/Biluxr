import Link from "next/link";
import {
  issueInvitationAction,
  revokeInvitationAction,
  updateTierAction,
} from "@/app/command/membership-actions";
import { ActionForm } from "@/components/ui/action-form";
import { CommandPage, Panel } from "@/components/command/page";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { membershipOps } from "@/lib/data";
import {
  foundingDesignation,
  MEMBERSHIP_STATUS_LABEL,
  MEMBERSHIP_TONE,
} from "@/lib/domain/membership";
import { formatDateLong, formatMoney, formatRelative } from "@/lib/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Membership and pricing" };

const PRIORITY: Record<string, string> = {
  standard: "Standard",
  priority: "Priority",
  urgent: "Urgent",
};

export default async function MembershipAdminPage() {
  const identity = await requireStaff();
  const ops = await membershipOps(identity);
  const [model, founding, invitations] = await Promise.all([
    ops.pricingModel(),
    ops.founding(),
    ops.listInvitations(),
  ]);
  const admin = identity.role === "admin";
  const pct = founding.capacity ? Math.min(100, (founding.taken / founding.capacity) * 100) : 0;

  const rows: [string, (r: (typeof model)[number]) => React.ReactNode][] = [
    [
      "Annual",
      (r) =>
        r.tier.annualFee ? (
          formatMoney(r.tier.annualFee)
        ) : (
          <span className="text-bone-500">Unpublished</span>
        ),
    ],
    [
      "Initiation",
      (r) =>
        r.tier.initiationFee ? (
          formatMoney(r.tier.initiationFee)
        ) : (
          <span className="text-bone-500">—</span>
        ),
    ],
    ["Response", (r) => PRIORITY[r.tier.responsePriority]],
    [
      "Household",
      (r) => `${r.tier.maxHouseholdMembers} member${r.tier.maxHouseholdMembers === 1 ? "" : "s"}`,
    ],
    ["Delegates", (r) => r.tier.maxDelegates],
    ["Lifestyle manager", (r) => (r.tier.dedicatedLifestyleManager ? "Dedicated" : "—")],
    ["Invitations", (r) => r.tier.invitationAllowance],
    ["Memberships", (r) => `${r.active} active · ${r.memberships} total`],
  ];

  return (
    <CommandPage eyebrow="Business" title="Membership and pricing">
      <div className="grid gap-6">
        <Panel title="The pricing model">
          <p className="mb-5 max-w-3xl text-body-sm text-bone-400">
            Every tier is an exceptional relationship; the difference is depth, availability and the
            size of the household. Tiers marked <em className="text-bone-200">hypothesis</em> are
            internal planning figures — not approved prices — and can never be published or given to
            a new member by default (enforced in the database).
          </p>
          <div className="-mx-4 overflow-x-auto px-4">
            <table className="w-full min-w-[56rem] border-collapse text-left text-body-sm">
              <thead>
                <tr>
                  <th className="w-36 pb-4" />
                  {model.map((r) => (
                    <th key={r.tier.id} scope="col" className="pr-4 pb-4 align-bottom font-normal">
                      <p className="font-display text-title text-bone-50">{r.tier.name}</p>
                      <p
                        className={cn(
                          "mt-1 text-[0.625rem] tracking-[0.14em] uppercase",
                          r.tier.isHypothesis ? "text-status-amber" : "text-status-moss",
                        )}
                      >
                        {r.tier.isHypothesis
                          ? "Hypothesis · internal"
                          : r.tier.isPublic
                            ? "Public"
                            : "Not public"}
                      </p>
                      <p className="mt-2 max-w-[14rem] text-caption text-bone-400">
                        {r.tier.positioning}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, cell]) => (
                  <tr key={label} className="border-t border-white/[0.05]">
                    <th scope="row" className="py-2.5 pr-4 font-normal text-bone-500">
                      {label}
                    </th>
                    {model.map((r) => (
                      <td key={r.tier.id} className="py-2.5 pr-4 text-bone-200 tabular-nums">
                        {cell(r)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-white/[0.05] align-top">
                  <th scope="row" className="py-3 pr-4 font-normal text-bone-500">
                    Service depth
                  </th>
                  {model.map((r) => (
                    <td key={r.tier.id} className="py-3 pr-4">
                      <ul className="grid gap-2">
                        {r.tier.serviceDepth.map((d) => (
                          <li key={d.label} className="text-caption">
                            <span className="text-bone-500">{d.label}. </span>
                            <span className="text-bone-200">{d.value}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          {admin && (
            <div className="mt-6 grid gap-3 border-t border-white/[0.05] pt-5">
              <p className="text-label text-bone-500">Adjust (administrators)</p>
              {model.map((r) => (
                <details
                  key={r.tier.id}
                  className="disclosure group rounded-md shadow-[inset_0_0_0_1px_var(--line-subtle)] [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="cursor-pointer list-none px-4 py-3 text-body-sm text-bone-200 hover:text-bone-50">
                    {r.tier.name}
                  </summary>
                  <div className="px-4 pb-4">
                    <ActionForm
                      action={updateTierAction}
                      hidden={{ tierId: r.tier.id }}
                      submit="Save tier"
                      pendingLabel="Saving"
                    >
                      <div className="grid gap-3 sm:grid-cols-3">
                        <Field
                          label="Annual fee (USD)"
                          htmlFor={`a-${r.tier.id}`}
                          hint="Blank = unpublished"
                        >
                          <Input
                            id={`a-${r.tier.id}`}
                            name="annualFeeMinor"
                            dense
                            defaultValue={
                              r.tier.annualFee ? r.tier.annualFee.amountMinor / 100 : ""
                            }
                          />
                        </Field>
                        <Field label="Initiation (USD)" htmlFor={`i-${r.tier.id}`}>
                          <Input
                            id={`i-${r.tier.id}`}
                            name="initiationFeeMinor"
                            dense
                            defaultValue={
                              r.tier.initiationFee ? r.tier.initiationFee.amountMinor / 100 : ""
                            }
                          />
                        </Field>
                        <Field label="Invitations" htmlFor={`inv-${r.tier.id}`}>
                          <Input
                            id={`inv-${r.tier.id}`}
                            name="invitationAllowance"
                            type="number"
                            min={0}
                            dense
                            defaultValue={r.tier.invitationAllowance}
                          />
                        </Field>
                        <Field label="Household members" htmlFor={`h-${r.tier.id}`}>
                          <Input
                            id={`h-${r.tier.id}`}
                            name="maxHouseholdMembers"
                            type="number"
                            min={0}
                            dense
                            defaultValue={r.tier.maxHouseholdMembers}
                          />
                        </Field>
                        <Field label="Delegates" htmlFor={`d-${r.tier.id}`}>
                          <Input
                            id={`d-${r.tier.id}`}
                            name="maxDelegates"
                            type="number"
                            min={0}
                            dense
                            defaultValue={r.tier.maxDelegates}
                          />
                        </Field>
                      </div>
                      <Field label="Positioning" htmlFor={`p-${r.tier.id}`}>
                        <Input
                          id={`p-${r.tier.id}`}
                          name="positioning"
                          dense
                          defaultValue={r.tier.positioning}
                        />
                      </Field>
                    </ActionForm>
                  </div>
                </details>
              ))}
            </div>
          )}
        </Panel>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <Panel title="Founding membership">
            <p className="font-display text-headline font-light text-bone-50 tabular-nums">
              {founding.taken} <span className="text-bone-500">of {founding.capacity}</span>
            </p>
            <div className="mt-3 h-px w-full bg-white/10">
              <div className="h-px bg-sable-300" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-3 text-caption text-bone-500">
              {founding.marketName ? `Beginning in ${founding.marketName}. ` : ""}Capacity is the
              configured operating limit; founding numbers are given in order and never reused.
            </p>
            {founding.members.length > 0 ? (
              <ul className="mt-5 grid gap-px overflow-hidden rounded-md bg-white/[0.05]">
                {founding.members.map(({ profile, membership }) => (
                  <li
                    key={membership.id}
                    className="relative flex items-center justify-between gap-3 bg-ink-900 px-3 py-2.5 hover:bg-ink-850"
                  >
                    <Link
                      href={`/command/members/${profile.id}`}
                      className="text-body-sm text-bone-100 after:absolute after:inset-0"
                    >
                      {profile.fullName}
                    </Link>
                    <span className="flex items-center gap-3">
                      <span className="font-mono text-caption text-bone-400">
                        {foundingDesignation(membership)?.replace("Founding member ", "")}
                      </span>
                      <StatusPill tone={MEMBERSHIP_TONE[membership.status]}>
                        {MEMBERSHIP_STATUS_LABEL[membership.status]}
                      </StatusPill>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-body-sm text-bone-500">No founding numbers given yet.</p>
            )}
          </Panel>

          <Panel title="Private invitations">
            <ActionForm
              action={issueInvitationAction}
              submit="Prepare invitation"
              pendingLabel="Preparing"
              variant="primary"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" htmlFor="inv-name">
                  <Input id="inv-name" name="name" dense required />
                </Field>
                <Field label="Email" htmlFor="inv-email">
                  <Input id="inv-email" name="email" type="email" dense required />
                </Field>
                <Field label="Kind" htmlFor="inv-kind">
                  <Select id="inv-kind" name="kind" dense defaultValue="founder">
                    <option value="founder">Founding membership</option>
                    <option value="staff">From the team</option>
                  </Select>
                </Field>
                <Field label="Valid for (days)" htmlFor="inv-days">
                  <Input
                    id="inv-days"
                    name="validDays"
                    type="number"
                    min={1}
                    max={120}
                    dense
                    defaultValue={30}
                  />
                </Field>
              </div>
              <Field
                label="A personal note"
                htmlFor="inv-msg"
                optional
                hint="Shown on the invitation, exactly as written."
              >
                <Textarea id="inv-msg" name="message" rows={3} className="min-h-20 text-body-sm" />
              </Field>
              <p className="text-caption text-bone-500">
                Nothing is sent from here. You receive a private link once; deliver it personally.
              </p>
            </ActionForm>
            <ul className="mt-6 grid gap-px overflow-hidden rounded-md bg-white/[0.05]">
              {invitations.slice(0, 12).map((i) => (
                <li
                  key={i.id}
                  className="grid gap-1 bg-ink-900 px-3 py-3 sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="truncate text-body-sm text-bone-100">
                      {i.inviteeName ?? i.email ?? "Unnamed"}{" "}
                      <span className="text-caption text-bone-500">
                        ·{" "}
                        {i.kind === "founder" ? "Founding" : i.kind === "staff" ? "Team" : "Member"}{" "}
                        · from {i.senderDisplay ?? "—"}
                      </span>
                    </p>
                    <p className="text-caption text-bone-500">
                      {i.status === "issued"
                        ? `${i.openedAt ? `Opened ${formatRelative(i.openedAt)}` : "Not yet opened"} · expires ${formatDateLong(i.expiresAt)}`
                        : i.status === "accepted"
                          ? `Applied ${i.acceptedAt ? formatRelative(i.acceptedAt) : ""}`
                          : i.status === "expired"
                            ? "Expired"
                            : "Revoked"}{" "}
                      · {i.code}
                    </p>
                  </div>
                  {i.status === "issued" && (
                    <ActionForm
                      action={revokeInvitationAction}
                      hidden={{ invitationId: i.id }}
                      submit="Revoke"
                      variant="quiet"
                    />
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </CommandPage>
  );
}
