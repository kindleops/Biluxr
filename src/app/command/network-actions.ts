"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { proposeDraft } from "@/lib/ai/partner-drafts";
import { track } from "@/lib/analytics";
import { requireStaff } from "@/lib/auth/session";
import { networkOps, publicRepository } from "@/lib/data";
import {
  documentReviewSchema,
  draftDecisionSchema,
  draftRequestSchema,
  engagementCancelSchema,
  engagementSchema,
  formToObject,
  interactionSchema,
  portalAccessSchema,
  prospectPatchSchema,
  prospectSchema,
  providerDocumentSchema,
  providerPatchSchema,
  providerTransitionSchema,
  stageTransitionSchema,
} from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

const uuid = z.uuid();

function refreshProvider(id: string) {
  revalidatePath(`/command/providers/${id}`);
  revalidatePath("/command/providers");
}
function refreshProspect(id: string) {
  revalidatePath(`/command/partnerships/${id}`);
  revalidatePath("/command/partnerships");
}

export async function updateProviderAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = providerPatchSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).updateProvider(parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshProvider(parsed.data.providerId);
  return { status: "success", message: "Saved." };
}

export async function transitionProviderAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = providerTransitionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).transitionProvider(parsed.data);
  } catch (e) {
    return failure(e);
  }
  await track("provider.status_changed", { to: parsed.data.to });
  refreshProvider(parsed.data.providerId);
  return { status: "success", message: "Stage updated." };
}

export async function addDocumentAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = providerDocumentSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).addDocument(parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshProvider(parsed.data.providerId);
  return { status: "success", message: "Recorded as pending review." };
}

export async function reviewDocumentAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const values = formToObject(form);
  const parsed = documentReviewSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).reviewDocument(parsed.data);
  } catch (e) {
    return failure(e);
  }
  if (typeof values.providerId === "string") refreshProvider(values.providerId);
  return {
    status: "success",
    message: parsed.data.decision === "verified" ? "Verified." : "Rejected.",
  };
}

export async function grantPortalAccessAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = portalAccessSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (
      await networkOps(identity)
    ).grantPortalAccess(parsed.data.providerId, parsed.data.email, parsed.data.role);
  } catch (e) {
    return failure(e);
  }
  refreshProvider(parsed.data.providerId);
  return { status: "success", message: "Access granted. Nothing was sent; tell them yourself." };
}

export async function revokePortalAccessAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const providerId = uuid.safeParse(form.get("providerId"));
  const userId = uuid.safeParse(form.get("userId"));
  if (!providerId.success || !userId.success) return { status: "error", message: "Invalid." };
  try {
    await (await networkOps(identity)).revokePortalAccess(providerId.data, userId.data);
  } catch (e) {
    return failure(e);
  }
  refreshProvider(providerId.data);
  return { status: "success", message: "Access revoked." };
}

export async function createEngagementAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = engagementSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  let reference: string;
  try {
    reference = await (await networkOps(identity)).createEngagement(parsed.data);
  } catch (e) {
    return failure(e);
  }
  await track("engagement.created", {});
  refreshProvider(parsed.data.providerId);
  if (parsed.data.requestId) revalidatePath(`/command/requests/${parsed.data.requestId}`);
  return {
    status: "success",
    message: `Engagement ${reference} is in the partner's portal. Nothing was emailed.`,
  };
}

export async function cancelEngagementAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = engagementCancelSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).cancelEngagement(parsed.data.engagementId);
  } catch (e) {
    return failure(e);
  }
  const providerId = form.get("providerId");
  if (typeof providerId === "string") refreshProvider(providerId);
  return { status: "success", message: "Cancelled." };
}

// --- Partnerships -----------------------------------------------------------

export async function createProspectAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const values = formToObject(form);
  const parsed = prospectSchema.safeParse(values);
  if (!parsed.success)
    return {
      ...invalid(parsed.error),
      values: values as Record<string, string>,
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((i) => [String(i.path[0]), i.message]),
      ),
    };
  let id: string;
  try {
    id = await (await networkOps(identity)).createProspect(parsed.data);
  } catch (e) {
    return failure(e);
  }
  await track("partnership.prospect_created", {});
  revalidatePath("/command/partnerships");
  redirect(`/command/partnerships/${id}`);
}

export async function updateProspectAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = prospectPatchSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).updateProspect(parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshProspect(parsed.data.prospectId);
  return { status: "success", message: "Saved." };
}

export async function logInteractionAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = interactionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).logInteraction(parsed.data);
  } catch (e) {
    return failure(e);
  }
  refreshProspect(parsed.data.prospectId);
  return { status: "success", message: "Logged." };
}

export async function transitionProspectAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = stageTransitionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await networkOps(identity)).transitionProspect(parsed.data);
  } catch (e) {
    return failure(e);
  }
  await track("partnership.stage_changed", { to: parsed.data.to });
  refreshProspect(parsed.data.prospectId);
  return { status: "success", message: "Stage updated." };
}

export async function convertProspectAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const id = uuid.safeParse(form.get("prospectId"));
  if (!id.success) return { status: "error", message: "Invalid." };
  try {
    await (await networkOps(identity)).convertProspect(id.data);
  } catch (e) {
    return failure(e);
  }
  refreshProspect(id.data);
  return { status: "success", message: "Provider record created, in vetting." };
}

export async function proposeDraftAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = draftRequestSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    const ops = await networkOps(identity);
    const record = await ops.prospectRecord(parsed.data.prospectId);
    const pub = await publicRepository();
    const [categories, markets] = pub
      ? await Promise.all([pub.listCategories(), pub.listMarkets()])
      : [[], []];
    const proposal = await proposeDraft(parsed.data.kind, {
      prospect: record.prospect,
      interactions: record.interactions,
      categoryName: categories.find((c) => c.slug === record.prospect.categorySlug)?.name ?? null,
      marketName: markets.find((m) => m.id === record.prospect.marketId)?.name ?? null,
    });
    await ops.saveDraft(parsed.data.prospectId, proposal);
  } catch (e) {
    return failure(e);
  }
  refreshProspect(parsed.data.prospectId);
  return { status: "success", message: "Draft ready for review. Nothing has been sent." };
}

export async function decideDraftAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = draftDecisionSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (
      await networkOps(identity)
    ).decideDraft(parsed.data.draftId, parsed.data.decision, parsed.data.body);
  } catch (e) {
    return failure(e);
  }
  const prospectId = form.get("prospectId");
  if (typeof prospectId === "string") refreshProspect(prospectId);
  return {
    status: "success",
    message:
      parsed.data.decision === "approved"
        ? "Approved. Send it yourself, then log the email."
        : "Discarded.",
  };
}
