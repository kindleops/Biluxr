import { createInvoiceAction, moveInvoiceAction } from "@/app/command/launch-actions";
import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { launchOps, staffRepository } from "@/lib/data";
import type { InvoiceStatus } from "@/lib/data/ops/launch";
import { env, isProduction } from "@/lib/env";
import { formatDateTime, formatMoney } from "@/lib/format";
import { stripeModeOf } from "@/lib/payments/stripe";

export const metadata = { title: "Payments" };

const TONE: Record<InvoiceStatus, "neutral" | "active" | "positive" | "muted" | "attention"> = {
  draft: "neutral",
  open: "active",
  paid: "positive",
  partially_refunded: "attention",
  refunded: "muted",
  void: "muted",
};
const KIND_LABEL = {
  initiation: "Initiation",
  annual: "Annual membership",
  service_fee: "Service fee",
};

/**
 * Membership invoices and what was actually collected. Biluxr bills only its
 * own fees (initiation, annual, service fees); supplier costs are paid to the
 * supplier or host agency, which is merchant of record. Card payments are
 * confirmed only by the processor's signed webhook. Everything is test mode
 * until the founder authorizes live payments.
 */
export default async function PaymentsPage() {
  const identity = await requireStaff();
  const isFounder = identity.role === "admin";
  const ops = await launchOps(identity);
  const [invoices, reconciliation, liveAuthorized, members] = await Promise.all([
    ops.invoices(),
    ops.reconciliation(),
    ops.liveAuthorized(),
    (await staffRepository(identity)).listMembers(),
  ]);
  const keyMode = stripeModeOf(env.stripeSecretKey());
  const webhook = Boolean(env.stripeWebhookSecret());
  const collectedLive = reconciliation.filter((r) => r.mode === "live");
  const collectedTest = reconciliation.filter((r) => r.mode === "test");

  return (
    <CommandPage eyebrow="Business" title="Payments">
      <Panel title="Mode" className="mb-6">
        <dl
          className="grid gap-1.5 text-body-sm sm:grid-cols-[12rem_1fr]"
          data-testid="payments-mode"
        >
          <dt className="text-bone-500">Live payments</dt>
          <dd className="text-bone-200">
            {liveAuthorized
              ? "Authorized by the founder"
              : "Not authorized — every invoice is test mode"}
          </dd>
          <dt className="text-bone-500">Processor key</dt>
          <dd className="text-bone-200">
            {keyMode === "test"
              ? "Stripe test key set"
              : keyMode === "live"
                ? liveAuthorized && isProduction()
                  ? "Stripe live key set"
                  : "Stripe live key set but refused (live payments are not authorized here)"
                : "Not configured — hosted checkout is unavailable"}
          </dd>
          <dt className="text-bone-500">Webhook secret</dt>
          <dd className="text-bone-200">
            {webhook ? "Set" : "Not set — payments cannot be confirmed"}
          </dd>
          <dt className="text-bone-500">Card data</dt>
          <dd className="text-bone-200">
            Never handled by Biluxr: members pay on the processor&apos;s hosted page.
          </dd>
        </dl>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-6">
          <Panel title={`Invoices (${invoices.length})`}>
            {invoices.length === 0 ? (
              <p className="text-body-sm text-bone-500">No invoices yet.</p>
            ) : (
              <ul className="grid gap-2" data-testid="invoice-list">
                {invoices.map((i) => (
                  <li
                    key={i.id}
                    className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-body-sm text-bone-100">
                          {i.memberName ?? "Member"} · {KIND_LABEL[i.kind]} ·{" "}
                          {formatMoney({ amountMinor: i.amountMinor, currency: i.currency })}
                        </p>
                        <p className="mt-0.5 text-caption text-bone-500">
                          {i.description} · {i.mode} mode ·{" "}
                          {i.processor === "stripe" ? "card (hosted checkout)" : "bank transfer"}
                          {i.paidAt && ` · paid ${formatDateTime(i.paidAt, "America/New_York")}`}
                          {i.paymentReference && ` · ref ${i.paymentReference}`}
                          {i.refundedMinor > 0 &&
                            ` · refunded ${formatMoney({ amountMinor: i.refundedMinor, currency: i.currency })}`}
                        </p>
                      </div>
                      <StatusPill tone={TONE[i.status]}>{i.status.replace("_", " ")}</StatusPill>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {i.status === "draft" && (
                        <ActionForm
                          action={moveInvoiceAction}
                          hidden={{ invoiceId: i.id, to: "open" }}
                          submit="Open for payment"
                          inline
                        />
                      )}
                      {i.status === "open" && i.processor === "bank_transfer" && isFounder && (
                        <ActionForm
                          action={moveInvoiceAction}
                          hidden={{ invoiceId: i.id, to: "paid" }}
                          submit="Record transfer"
                          inline
                        >
                          <Input
                            name="reference"
                            aria-label="Bank reference"
                            placeholder="Bank reference"
                            className="w-40"
                          />
                        </ActionForm>
                      )}
                      {i.status === "paid" && isFounder && (
                        <>
                          <ActionForm
                            action={moveInvoiceAction}
                            hidden={{ invoiceId: i.id, to: "partially_refunded" }}
                            submit="Partial refund"
                            variant="quiet"
                            inline
                          >
                            <Input
                              name="refundMajor"
                              aria-label="Refunded amount"
                              placeholder="Amount"
                              inputMode="decimal"
                              className="w-28"
                            />
                          </ActionForm>
                          <ActionForm
                            action={moveInvoiceAction}
                            hidden={{ invoiceId: i.id, to: "refunded" }}
                            submit="Full refund"
                            variant="quiet"
                            inline
                          />
                        </>
                      )}
                      {(i.status === "draft" || i.status === "open") && isFounder && (
                        <ActionForm
                          action={moveInvoiceAction}
                          hidden={{ invoiceId: i.id, to: "void" }}
                          submit="Void"
                          variant="quiet"
                          inline
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Collected (cash received, by month)">
            <p className="mb-3 text-caption text-bone-500">
              Only money actually received. Open invoices, expected commissions and annualized
              figures are not revenue and are never added here.
            </p>
            <table className="w-full text-left text-body-sm" data-testid="reconciliation">
              <thead className="text-caption text-bone-500">
                <tr>
                  <th className="py-1 font-normal">Month</th>
                  <th className="py-1 font-normal">Source</th>
                  <th className="py-1 font-normal">Mode</th>
                  <th className="py-1 text-right font-normal">Collected</th>
                </tr>
              </thead>
              <tbody>
                {[...collectedLive, ...collectedTest].map((r) => (
                  <tr
                    key={`${r.month}-${r.source}-${r.mode}-${r.currency}`}
                    className="text-bone-200"
                  >
                    <td className="py-1">{r.month.slice(0, 7)}</td>
                    <td className="py-1">
                      {r.source === "membership_fee" ? "Membership fees" : "Supplier commissions"}
                    </td>
                    <td className="py-1">{r.mode === "test" ? "Test (not money)" : "Live"}</td>
                    <td className="py-1 text-right">
                      {formatMoney({ amountMinor: r.collectedMinor, currency: r.currency })}
                    </td>
                  </tr>
                ))}
                {reconciliation.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-2 text-bone-500">
                      Nothing collected.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </Panel>
        </div>

        <Panel title="New invoice">
          <ActionForm action={createInvoiceAction} submit="Create draft" variant="primary">
            <Field label="Member" htmlFor="inv-member">
              <Select id="inv-member" name="memberId" defaultValue="">
                <option value="" disabled>
                  Choose…
                </option>
                {members.map((m) => (
                  <option key={m.profile.id} value={m.profile.id}>
                    {m.profile.fullName}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Kind" htmlFor="inv-kind">
              <Select id="inv-kind" name="kind" defaultValue="initiation">
                <option value="initiation">Initiation</option>
                <option value="annual">Annual membership</option>
                <option value="service_fee">Service fee (needs a request)</option>
              </Select>
            </Field>
            <Field label="Description" htmlFor="inv-desc">
              <Input
                id="inv-desc"
                name="description"
                defaultValue="Founding membership — initiation"
              />
            </Field>
            <Field label="Request (service fees)" htmlFor="inv-request" hint="The request's id">
              <Input id="inv-request" name="requestId" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount" htmlFor="inv-amount">
                <Input id="inv-amount" name="amountMajor" inputMode="decimal" />
              </Field>
              <Field label="Currency" htmlFor="inv-currency">
                <Input id="inv-currency" name="currency" defaultValue="USD" maxLength={3} />
              </Field>
            </div>
            <Field label="Paid by" htmlFor="inv-processor">
              <Select id="inv-processor" name="processor" defaultValue="stripe">
                <option value="stripe">Card or bank debit (hosted checkout)</option>
                <option value="bank_transfer">Bank transfer</option>
              </Select>
            </Field>
            <p className="text-caption text-bone-500">
              Created in test mode. A member pays an open card invoice from their membership page.
            </p>
          </ActionForm>
        </Panel>
      </div>
    </CommandPage>
  );
}
