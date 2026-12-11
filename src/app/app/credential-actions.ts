"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { requireMember } from "@/lib/auth/session";
import { memberCredentials } from "@/lib/data";
import { env, isProduction } from "@/lib/env";
import { failure } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";
import {
  assertModeAllowed,
  createCheckoutSession,
  PaymentsRefused,
  stripeModeOf,
} from "@/lib/payments/stripe";

export interface CodeState extends FormState {
  code?: string;
  expiresAt?: string;
  qrSvg?: string;
}

/**
 * Issues a one-time code for a partner to confirm membership. Issuing is the
 * member's consent; sharing a first name and last initial is a separate choice.
 * The code is shown once and only its hash is stored.
 */
export async function issueCodeAction(_: CodeState, form: FormData): Promise<CodeState> {
  const identity = await requireMember();
  const issueLimit = await takeRateLimit(`credential-issue:${identity.userId}`, 10, 60 * 60_000);
  if (!issueLimit.ok)
    return {
      status: "error",
      message: rateLimitMessage(issueLimit, "Too many codes this hour. Please try again later."),
    };
  const benefit = String(form.get("benefitId") ?? "");
  const shareName = form.get("shareName") === "on";
  try {
    const repo = await memberCredentials(identity);
    const { code, expiresAt } = await repo.issue(
      /^[0-9a-f-]{36}$/i.test(benefit) ? benefit : null,
      shareName,
    );
    const url = `${env.siteUrl().replace(/\/$/, "")}/partner/verify?code=${encodeURIComponent(code)}`;
    const qrSvg = await QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
    revalidatePath("/app/membership");
    return {
      status: "success",
      message: "Show this code to the partner. It works once, for ten minutes.",
      code,
      expiresAt,
      qrSvg,
    };
  } catch (e) {
    return failure(e);
  }
}

export async function revokeCodeAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireMember();
  try {
    await (await memberCredentials(identity)).revoke(String(form.get("codeId") ?? ""));
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/app/membership");
  return { status: "success", message: "Code cancelled." };
}

/**
 * Sends the member to the processor's hosted checkout for one of their own
 * open invoices. Refused unless a key for the invoice's mode is configured;
 * a live key is refused unless live payments are authorized in production.
 */
export async function payInvoiceAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireMember();
  const checkoutLimit = await takeRateLimit(`checkout:${identity.userId}`, 10, 10 * 60_000);
  if (!checkoutLimit.ok)
    return {
      status: "error",
      message: rateLimitMessage(
        checkoutLimit,
        "Too many attempts. Wait a few minutes and try again.",
      ),
    };
  const invoiceId = String(form.get("invoiceId") ?? "");
  let url: string;
  try {
    const invoice = (await (await memberCredentials(identity)).invoices()).find(
      (i) => i.id === invoiceId,
    );
    if (!invoice || invoice.status !== "open" || invoice.processor !== "stripe")
      return { status: "error", message: "This invoice is not open for card payment." };
    const key = env.stripeSecretKey();
    const mode = assertModeAllowed(stripeModeOf(key), {
      production: isProduction(),
      liveAuthorized: invoice.mode === "live",
    });
    if (mode !== invoice.mode)
      return {
        status: "error",
        message: `This invoice is ${invoice.mode} mode; the processor key is ${mode} mode.`,
      };
    const site = env.siteUrl().replace(/\/$/, "");
    const session = await createCheckoutSession(
      invoice,
      { success: `${site}/app/membership?paid=${invoice.id}`, cancel: `${site}/app/membership` },
      { secretKey: key! },
    );
    url = session.url;
  } catch (e) {
    if (e instanceof PaymentsRefused) return { status: "error", message: e.message };
    return failure(e);
  }
  redirect(url);
}
