"use server";

import { requirePartner } from "@/lib/auth/session";
import { partnerCredentials } from "@/lib/data";
import type { CredentialCheck } from "@/lib/data/ops/launch";
import { failure } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";

export interface VerifyState extends FormState {
  result?: CredentialCheck;
}

/** A partner checks a member's one-time code. Single use; every attempt is audited. */
export async function redeemCodeAction(_: VerifyState, form: FormData): Promise<VerifyState> {
  const identity = await requirePartner();
  const code = String(form.get("code") ?? "")
    .trim()
    .toUpperCase();
  if (!/^BXV-[0-9A-F]{5}-[0-9A-F]{5}$/.test(code))
    return {
      status: "error",
      message: "Enter the code as the member shows it, for example BXV-1A2B3-C4D5E.",
    };
  // A second, in-process limit in front of the database's own hourly limit.
  const limit = await takeRateLimit(`credential-redeem:${identity.userId}`, 20, 10 * 60_000);
  if (!limit.ok)
    return {
      status: "error",
      message: rateLimitMessage(limit, "Too many checks. Please wait a few minutes."),
    };
  try {
    const result = await (await partnerCredentials(identity)).redeem(code);
    return { status: result.valid ? "success" : "error", result };
  } catch (e) {
    return failure(e);
  }
}
