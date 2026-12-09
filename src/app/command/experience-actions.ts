"use server";

import { revalidatePath } from "next/cache";
import { requireStaff } from "@/lib/auth/session";
import { experienceStaff } from "@/lib/data";
import {
  discoverySchema,
  discoveryStatusSchema,
  operatorSchema,
  stepMoveSchema,
  stepSchema,
  valueSchema,
} from "@/lib/domain/experience-schemas";
import { formToObject } from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

/** Concierge-side writes for plans, member value and discovery. */

function withLists(form: FormData, ...keys: string[]) {
  const o: Record<string, unknown> = formToObject(form);
  for (const k of keys)
    o[k] = form.getAll(k).filter((v): v is string => typeof v === "string" && v !== "");
  return o;
}

function refreshRequest(requestId: string) {
  revalidatePath(`/command/requests/${requestId}`);
  revalidatePath(`/app/concierge/${requestId}`);
}

export async function addStepAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = stepSchema.safeParse(withLists(form, "dependsOn"));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const repo = await experienceStaff(identity);
    await repo.addStep({
      requestId: v.requestId,
      category: v.category,
      title: v.title,
      detail: v.detail,
      startsAt: v.startsAt,
      endsAt: v.endsAt,
      provider: v.provider,
      availabilityClass: v.availabilityClass,
      dependsOn: v.dependsOn,
      quoteExpiresAt: v.quoteExpiresAt,
      estimate:
        v.estimateMajor !== null ? { amountMinor: v.estimateMajor, currency: v.currency } : null,
    });
  } catch (e) {
    return failure(e);
  }
  refreshRequest(v.requestId);
  return { status: "success", message: "Step added as a proposal." };
}

const MOVE_MESSAGE = {
  awaiting_member: "Sent to the member for approval.",
  requested: "Marked as requested from the provider.",
  confirmed: "Confirmed with the supplier's reference.",
  declined: "Marked as declined by the provider.",
  cancelled: "Step cancelled.",
  proposed: "Returned to proposal.",
} as const;

export async function moveStepAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = stepMoveSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const repo = await experienceStaff(identity);
    await repo.moveStep(
      v.stepId,
      v.to === "confirmed"
        ? { to: "confirmed", confirmationNumber: v.confirmationNumber }
        : { to: v.to },
    );
  } catch (e) {
    return failure(e);
  }
  refreshRequest(v.requestId);
  return { status: "success", message: MOVE_MESSAGE[v.to] };
}

export async function verifyOperatorAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = operatorSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const repo = await experienceStaff(identity);
    await repo.verifyOperator(v.stepId, { name: v.name, certificate: v.certificate });
  } catch (e) {
    return failure(e);
  }
  refreshRequest(v.requestId);
  return { status: "success", message: `Recorded ${v.name} as the verified operator.` };
}

export async function clearReviewAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const stepId = String(form.get("stepId") ?? "");
  const requestId = String(form.get("requestId") ?? "");
  try {
    const repo = await experienceStaff(identity);
    await repo.clearReview(stepId);
  } catch (e) {
    return failure(e);
  }
  refreshRequest(requestId);
  return { status: "success", message: "Reviewed." };
}

export async function recordValueAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = valueSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const v = parsed.data;
  try {
    const repo = await experienceStaff(identity);
    await repo.recordValue({
      memberId: v.memberId,
      requestId: v.requestId,
      occurredOn: v.occurredOn,
      kind: v.kind,
      description: v.description,
      amountMinor: v.amountMajor!,
      currency: v.currency,
      basis: v.basis,
      evidenceRef: v.evidenceRef,
      comparison: v.comparison,
      availabilityDependent: v.availabilityDependent,
    });
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/members/${v.memberId}`);
  revalidatePath("/app/value");
  return {
    status: "success",
    message: v.basis === "verified" ? "Recorded as verified value." : "Recorded as an estimate.",
  };
}

export async function createDiscoveryAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = discoverySchema.safeParse(withLists(form, "eligibility"));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const repo = await experienceStaff(identity);
    await repo.createItem(parsed.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/discovery");
  return { status: "success", message: "Saved as a draft. Publish it when it is ready." };
}

export async function setDiscoveryStatusAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = discoveryStatusSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const repo = await experienceStaff(identity);
    await repo.setItemStatus(parsed.data.itemId, parsed.data.status);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/discovery");
  revalidatePath("/app/discover");
  return {
    status: "success",
    message:
      parsed.data.status === "published"
        ? "Published to members."
        : parsed.data.status === "retired"
          ? "Retired."
          : "Returned to draft.",
  };
}
