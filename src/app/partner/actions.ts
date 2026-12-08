"use server";

import { revalidatePath } from "next/cache";
import { track } from "@/lib/analytics";
import { requirePartner } from "@/lib/auth/session";
import { partnerRepository } from "@/lib/data";
import { formToObject, partnerDocumentSchema, partnerResponseSchema } from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

const RESPONSE_MESSAGE: Record<string, string> = {
  accepted: "Accepted. Biluxr has been told in Command.",
  declined: "Declined. Thank you for saying so quickly.",
  quoted: "Quote sent to Biluxr.",
  confirmed: "Confirmed. Biluxr will confirm with the member.",
  completed: "Marked complete.",
};

export async function respondAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requirePartner();
  const parsed = partnerResponseSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await partnerRepository(identity)).respond(parsed.data);
  } catch (e) {
    return failure(e);
  }
  await track("engagement.responded", { status: parsed.data.status });
  revalidatePath("/partner");
  return { status: "success", message: RESPONSE_MESSAGE[parsed.data.status] };
}

export async function submitDocumentAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requirePartner();
  const parsed = partnerDocumentSchema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await (await partnerRepository(identity)).submitDocument(parsed.data);
  } catch (e) {
    return failure(e);
  }
  revalidatePath("/partner");
  return { status: "success", message: "Received. Biluxr will review it." };
}
