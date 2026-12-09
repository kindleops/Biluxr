"use server";

import { revalidatePath } from "next/cache";
import { requireMember } from "@/lib/auth/session";
import { experienceMember } from "@/lib/data";
import { proactiveSchema, stepDecisionSchema } from "@/lib/domain/experience-schemas";
import { formToObject } from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

/** Member-side writes: decisions on plan steps, and proactive preferences. */

export async function decideStepAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireMember();
  const parsed = stepDecisionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const repo = await experienceMember(identity);
    await repo.decide(v.stepId, v.decision, v.note);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/app/concierge/${v.requestId}`);
  revalidatePath(`/command/requests/${v.requestId}`);
  return {
    status: "success",
    message:
      v.decision === "approve"
        ? "Approved. Your concierge will now request it; nothing is confirmed until the provider confirms."
        : "Sent back to your concierge with your note.",
  };
}

export async function saveProactiveAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireMember();
  const o = formToObject(form);
  const parsed = proactiveSchema.safeParse({
    ...o,
    proactiveEnabled: o.proactiveEnabled === "on",
    emptyLegsEnabled: o.emptyLegsEnabled === "on",
    divisions: form.getAll("divisions").filter((v) => typeof v === "string"),
  });
  if (!parsed.success) return invalid(parsed.error);
  try {
    const repo = await experienceMember(identity);
    await repo.saveProactive(parsed.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/app/profile");
  revalidatePath("/app/discover");
  return {
    status: "success",
    message: parsed.data.proactiveEnabled
      ? "Saved. Biluxr may bring you opportunities within these limits."
      : "Saved. Biluxr will not bring you opportunities unless you ask.",
  };
}
