"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { track } from "@/lib/analytics";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { membershipOps } from "@/lib/data";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import {
  applicationTransitionSchema,
  cardAdvanceSchema,
  cardIssueSchema,
  formToObject,
  householdPersonSchema,
  membershipPatchSchema,
  membershipTransitionSchema,
  staffInvitationSchema,
  tierPatchSchema,
} from "@/lib/domain/schemas";
import { env } from "@/lib/env";
import type { FormState } from "@/lib/forms/state";

function failure(error: unknown): FormState {
  if (error instanceof DomainError) return { status: "error", message: error.message };
  if (error instanceof NotFoundError)
    return { status: "error", message: "That record could not be found." };
  if (error instanceof ForbiddenError)
    return { status: "error", message: "Your role does not permit this." };
  console.error(error);
  return { status: "error", message: "Something went wrong. Please try again." };
}

function invalid(error: z.ZodError): FormState {
  return { status: "error", message: error.issues[0]?.message ?? "Please check the form." };
}

const uuid = z.uuid();

function refreshMember(memberId: string) {
  revalidatePath(`/command/members/${memberId}`);
  revalidatePath("/command/members");
  revalidatePath("/command/membership");
}

export async function updateTierAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const parsed = tierPatchSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await membershipOps(identity)).updateTier(parsed.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/membership");
  return { status: "success", message: "Saved." };
}

export async function updateMembershipAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const values = formToObject(form);
  const memberId = uuid.safeParse(values.memberId);
  const parsed = membershipPatchSchema.safeParse(values);
  if (!memberId.success) return { status: "error", message: "Invalid member." };
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await membershipOps(identity)).updateMembership(memberId.data, parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: "Membership updated." };
}

export async function transitionMembershipAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = membershipTransitionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  const { memberId, to, reason } = parsed.data;
  if ((to === "paused" || to === "cancelled") && !reason)
    return { status: "error", message: "Record the reason, in a sentence." };
  try {
    await (await membershipOps(identity)).transitionMembership(memberId, to, reason);
    if (to === "active") await track("membership.activated", {}, memberId);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId);
  return { status: "success", message: "Done." };
}

export async function renewMembershipAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const memberId = uuid.safeParse(form.get("memberId"));
  if (!memberId.success) return { status: "error", message: "Invalid member." };
  try {
    await (await membershipOps(identity)).renewMembership(memberId.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: "Renewed for a year." };
}

export async function designateFoundingAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const memberId = uuid.safeParse(form.get("memberId"));
  if (!memberId.success) return { status: "error", message: "Invalid member." };
  let n: number;
  try {
    n = await (await membershipOps(identity)).designateFounding(memberId.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: `Founding member № ${String(n).padStart(4, "0")}.` };
}

export async function addPersonAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const values = formToObject(form);
  const memberId = uuid.safeParse(values.memberId);
  const parsed = householdPersonSchema.safeParse(values);
  if (!memberId.success) return { status: "error", message: "Invalid member." };
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await membershipOps(identity)).addPerson(memberId.data, parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: "Added. They have no access until they accept." };
}

export async function revokePersonAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const personId = uuid.safeParse(form.get("personId"));
  const memberId = uuid.safeParse(form.get("memberId"));
  if (!personId.success || !memberId.success)
    return { status: "error", message: "Invalid request." };
  try {
    await (await membershipOps(identity)).revokePerson(personId.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: "Access revoked." };
}

export async function issueCardAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = cardIssueSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (
      await membershipOps(identity)
    ).issueCard(parsed.data.memberId, parsed.data.finish, parsed.data.replaces);
  } catch (e) {
    return failure(e);
  }
  refreshMember(parsed.data.memberId);
  return { status: "success", message: "Card in production." };
}

export async function advanceCardAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const values = formToObject(form);
  const parsed = cardAdvanceSchema.safeParse(values);
  const memberId = uuid.safeParse(values.memberId);
  if (!parsed.success) return invalid(parsed.error);
  if (!memberId.success) return { status: "error", message: "Invalid member." };
  if (parsed.data.to === "revoked" && !parsed.data.reason)
    return { status: "error", message: "Record why the card is revoked." };
  try {
    await (
      await membershipOps(identity)
    ).advanceCard(parsed.data.cardId, parsed.data.to, parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshMember(memberId.data);
  return { status: "success", message: "Card updated." };
}

export async function issueInvitationAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = staffInvitationSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  let code: string;
  try {
    code = (await (await membershipOps(identity)).issueInvitation(parsed.data)).code;
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/membership");
  // The link is shown exactly once; only a hash is stored. Nothing is sent.
  return {
    status: "success",
    message: `Invitation ready — copy this private link now, it will not be shown again: ${env.siteUrl()}/invitation/${code}`,
  };
}

export async function revokeInvitationAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const id = uuid.safeParse(form.get("invitationId"));
  if (!id.success) return { status: "error", message: "Invalid invitation." };
  try {
    await (await membershipOps(identity)).revokeInvitation(id.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/command/membership");
  return { status: "success", message: "Revoked." };
}

export async function transitionApplicationAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = applicationTransitionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await membershipOps(identity)).transitionApplication(parsed.data);
    if (["approved", "waitlisted", "declined"].includes(parsed.data.to))
      await track("application.decided", { outcome: parsed.data.to });
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/applications/${parsed.data.applicationId}`);
  revalidatePath("/command/applications");
  return { status: "success", message: "Updated." };
}

export async function assignApplicationOwnerAction(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const identity = await requireStaff();
  const id = uuid.safeParse(form.get("applicationId"));
  const owner = form.get("ownerId");
  const ownerId = typeof owner === "string" && owner ? uuid.safeParse(owner) : null;
  if (!id.success || (ownerId && !ownerId.success))
    return { status: "error", message: "Invalid request." };
  try {
    await (
      await membershipOps(identity)
    ).assignApplicationOwner(id.data, ownerId ? ownerId.data! : null);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/applications/${id.data}`);
  return { status: "success", message: "Assigned." };
}

export async function addApplicationNoteAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const id = uuid.safeParse(form.get("applicationId"));
  const body = z.string().trim().min(1).max(4000).safeParse(form.get("body"));
  if (!id.success) return { status: "error", message: "Invalid application." };
  if (!body.success) return { status: "error", message: "Write the note first." };
  try {
    await (await membershipOps(identity)).addApplicationNote(id.data, body.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath(`/command/applications/${id.data}`);
  return { status: "success", message: "Noted." };
}
