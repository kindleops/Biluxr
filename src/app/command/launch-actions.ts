"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { launchOps } from "@/lib/data";
import { formToObject } from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";
import { ACTIVATION_ITEMS, ACTIVATION_STATUSES } from "@/lib/launch/activation";
import { PREPARED_SETS, type PreparedSet } from "@/lib/outreach/queue";

/** Founder Activation Desk, outreach batches and invoices. Nothing here sends or charges. */

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const activationSchema = z.object({
  itemId: z.string().refine((id) => ACTIVATION_ITEMS.some((i) => i.id === id), "Unknown item."),
  status: z.enum(ACTIVATION_STATUSES),
  note: optional(1000),
  evidence: optional(500),
});

export async function setActivationAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const parsed = activationSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  if (v.status === "done" && !v.evidence)
    return {
      status: "error",
      message: "Done is a claim about the real world: record the evidence.",
    };
  try {
    await (await launchOps(identity)).setActivation(v.itemId, v.status, v.note, v.evidence);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/activation");
  return { status: "success", message: "Recorded." };
}

const importSchema = z.object({
  set: z.enum(Object.keys(PREPARED_SETS) as [PreparedSet, ...PreparedSet[]]),
  from: z.coerce.number().int().min(1).default(1),
  to: z.coerce.number().int().min(1).max(100).default(100),
  name: z.string().trim().min(3, "Name the batch.").max(120),
});

export async function importBatchAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = importSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  const set = PREPARED_SETS[v.set];
  const drafts = set.drafts.filter((d) => d.rank >= v.from && d.rank <= v.to);
  if (!drafts.length) return { status: "error", message: "No prepared drafts in that range." };
  let batchId: string;
  try {
    const result = await (
      await launchOps(identity)
    ).importBatch(
      v.name,
      `${set.label}, ranks ${v.from}–${Math.min(v.to, drafts.at(-1)!.rank)}. Prepared by research; nothing sent.`,
      drafts,
    );
    batchId = result.batchId;
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/partnerships/outreach/batches");
  redirect(`/command/partnerships/outreach/batches/${batchId}`);
}

export async function assignBatchSenderAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = z
    .object({ batchId: z.uuid(), senderId: z.uuid("Choose a sender.") })
    .safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  let n: number;
  try {
    n = await (
      await launchOps(identity)
    ).assignBatchSender(parsed.data.batchId, parsed.data.senderId);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/partnerships/outreach/batches/${parsed.data.batchId}`);
  return {
    status: "success",
    message: `Sender assigned to ${n} draft${n === 1 ? "" : "s"}; signatures filled.`,
  };
}

const BATCH_MESSAGE = {
  ready: "Marked ready for the founder.",
  assembling: "Reopened for changes.",
  authorized:
    "Authorized. Approved messages in this batch may now be sent from the sender's own mailbox.",
  closed: "Batch closed.",
} as const;

export async function setBatchStatusAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = z
    .object({
      batchId: z.uuid(),
      status: z.enum(["ready", "assembling", "authorized", "closed"]),
      note: optional(1000),
    })
    .safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    await (await launchOps(identity)).setBatchStatus(v.batchId, v.status, v.note);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/partnerships/outreach/batches/${v.batchId}`);
  revalidatePath("/command/partnerships/outreach/batches");
  return { status: "success", message: BATCH_MESSAGE[v.status] };
}

const invoiceSchema = z.object({
  memberId: z.uuid("Choose a member."),
  kind: z.enum(["initiation", "annual", "service_fee"]),
  description: z.string().trim().min(3, "Describe the invoice.").max(300),
  requestId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
  amountMajor: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = Number(v.replace(/[,\s$]/g, ""));
      if (!Number.isFinite(n) || n <= 0) {
        ctx.addIssue({ code: "custom", message: "Enter an amount greater than zero." });
        return z.NEVER;
      }
      return Math.round(n * 100);
    }),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Use a three-letter currency code.")
    .default("USD"),
  processor: z.enum(["stripe", "bank_transfer"]).default("stripe"),
});

export async function createInvoiceAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = invoiceSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    await (
      await launchOps(identity)
    ).createInvoice({
      memberId: v.memberId,
      kind: v.kind,
      description: v.description,
      requestId: v.requestId,
      amountMinor: v.amountMajor,
      currency: v.currency,
      processor: v.processor,
    });
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/payments");
  return {
    status: "success",
    message: "Draft invoice created in test mode. Open it when it is ready.",
  };
}

export async function moveInvoiceAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = z
    .object({
      invoiceId: z.uuid(),
      to: z.enum(["open", "void", "paid", "refunded", "partially_refunded"]),
      reference: optional(200),
      refundMajor: optional(20),
    })
    .safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const ops = await launchOps(identity);
    if (v.to === "paid") {
      if (!v.reference)
        return { status: "error", message: "A paid invoice needs the payment reference." };
      await ops.moveInvoice(v.invoiceId, { to: "paid", reference: v.reference });
    } else if (v.to === "partially_refunded") {
      const minor = Math.round(Number(v.refundMajor ?? "") * 100);
      if (!Number.isFinite(minor) || minor <= 0)
        return { status: "error", message: "Enter the refunded amount." };
      await ops.moveInvoice(v.invoiceId, { to: "partially_refunded", refundedMinor: minor });
    } else {
      await ops.moveInvoice(v.invoiceId, { to: v.to });
    }
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/payments");
  revalidatePath("/app/membership");
  return { status: "success", message: "Invoice updated." };
}
