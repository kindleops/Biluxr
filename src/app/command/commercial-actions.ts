"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { track } from "@/lib/analytics";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import {
  agreementSchema,
  agreementTransitionSchema,
  benefitSchema,
  benefitStatusSchema,
  evidenceSchema,
  formToObject,
  introductionSchema,
  introductionStatusSchema,
  followUpAuthorizationSchema,
  founderAuthorizationSchema,
  optOutSchema,
  outreachPolicySchema,
  outreachDecisionSchema,
  outreachSchema,
  parseScores,
  programSchema,
  senderSchema,
  suppressionSchema,
  termsDecisionSchema,
  termsSchema,
  weightsSchema,
} from "@/lib/domain/schemas";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

const uuid = z.uuid();

/** Partnership Command pages all read the same records; refresh them together. */
function refresh(prospectId?: string | null) {
  if (prospectId) revalidatePath(`/command/partnerships/${prospectId}`);
  revalidatePath("/command/partnerships", "layout");
}

type Ops = Awaited<ReturnType<typeof commercialOps>>;

async function run(
  form: FormData,
  schema: z.ZodType,
  work: (ops: Ops, data: never) => Promise<void>,
  message: string,
  admin = false,
): Promise<FormState & { prospectId?: string }> {
  const identity = admin ? await requireAdmin() : await requireStaff();
  const parsed = schema.safeParse(formToObject(form));
  if (!parsed.success) return invalid(parsed.error);
  try {
    await work(await commercialOps(identity), parsed.data as never);
  } catch (e) {
    return failure(e);
  }
  const prospectId = (parsed.data as { prospectId?: string }).prospectId ?? form.get("prospectId");
  refresh(typeof prospectId === "string" ? prospectId : null);
  return { status: "success", message };
}

export async function addEvidenceAction(_: FormState, form: FormData) {
  return run(form, evidenceSchema, (ops, d) => ops.addEvidence(d), "Evidence recorded.");
}

export async function removeEvidenceAction(_: FormState, form: FormData) {
  return run(
    form,
    z.object({ evidenceId: uuid }),
    (ops, d: { evidenceId: string }) => ops.removeEvidence(d.evidenceId),
    "Removed.",
  );
}

export async function saveProgramAction(_: FormState, form: FormData) {
  return run(form, programSchema, (ops, d) => ops.saveProgram(d), "Programme terms saved.");
}

export async function saveScoresAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const raw = formToObject(form);
  const prospectId = uuid.safeParse(raw.prospectId);
  if (!prospectId.success) return { status: "error", message: "Unknown relationship." };
  try {
    await (await commercialOps(identity)).setScores(prospectId.data, parseScores(raw));
  } catch (e) {
    return failure(e);
  }
  refresh(prospectId.data);
  return { status: "success", message: "Scores saved." };
}

export async function saveWeightsAction(_: FormState, form: FormData) {
  return run(form, weightsSchema, (ops, d) => ops.setWeights(d), "Weights saved.", true);
}

export async function createSenderAction(_: FormState, form: FormData) {
  return run(form, senderSchema, (ops, d) => ops.createSender(d), "Sender identity added.");
}

export async function decideSenderAction(_: FormState, form: FormData) {
  return run(
    form,
    z.object({ senderId: uuid, status: z.enum(["approved", "revoked"]) }),
    (ops, d: { senderId: string; status: "approved" | "revoked" }) =>
      ops.decideSender(d.senderId, d.status),
    "Sender updated.",
  );
}

export async function addSuppressionAction(_: FormState, form: FormData) {
  return run(form, suppressionSchema, (ops, d) => ops.addSuppression(d), "Suppressed.");
}

export async function removeSuppressionAction(_: FormState, form: FormData) {
  return run(
    form,
    z.object({ suppressionId: uuid }),
    (ops, d: { suppressionId: string }) => ops.removeSuppression(d.suppressionId),
    "Suppression removed.",
    true,
  );
}

export async function createMessageAction(_: FormState, form: FormData) {
  const result = await run(
    form,
    outreachSchema,
    (ops, d) => ops.createMessage(d),
    "Drafted. A second person approves it.",
  );
  if (result.status === "success") await track("outreach.drafted", {});
  return result;
}

export async function decideMessageAction(_: FormState, form: FormData) {
  const decision = form.get("decision");
  const result = await run(
    form,
    outreachDecisionSchema,
    (ops, d) => ops.decideMessage(d),
    decision === "sent"
      ? "Recorded as sent, and logged."
      : decision === "approved"
        ? "Approved. A person sends it from their own mailbox."
        : "Cancelled.",
  );
  if (result.status === "success") await track("outreach.decided", { decision: String(decision) });
  return result;
}

export async function authorizeFollowUpAction(_: FormState, form: FormData) {
  const result = await run(
    form,
    followUpAuthorizationSchema,
    (ops, d: z.infer<typeof followUpAuthorizationSchema>) =>
      ops.authorizeFollowUp(d.messageId, d.note),
    "Follow-up authorized. A person records it as sent once it goes.",
    true,
  );
  if (result.status === "success") await track("outreach.follow_up_authorized", {});
  return result;
}

/** Phase VII: the founder adopts or withdraws the founder-led route (one explicit decision). */
export async function decideOutreachPolicyAction(_: FormState, form: FormData) {
  const decision = form.get("decision");
  const result = await run(
    form,
    outreachPolicySchema,
    (ops, d: z.infer<typeof outreachPolicySchema>) => ops.decideOutreachPolicy(d.decision, d.note),
    decision === "adopted"
      ? "Founder-led policy adopted and recorded. Your own introductions can now be authorized one at a time."
      : "Founder-led policy withdrawn. A second person approves every message again.",
    true,
  );
  if (result.status === "success")
    await track("outreach.policy_decided", { decision: String(decision) });
  return result;
}

/** Phase VII: the founder approves one of their own introductions, for the version they read. */
export async function founderAuthorizeAction(_: FormState, form: FormData) {
  const result = await run(
    form,
    founderAuthorizationSchema,
    (ops, d: z.infer<typeof founderAuthorizationSchema>) =>
      ops.founderAuthorizeMessage(d.messageId, d.version, d.note),
    "Authorized. Send it yourself from your mailbox, then record it as sent with the evidence.",
    true,
  );
  if (result.status === "success") await track("outreach.founder_authorized", {});
  return result;
}

export async function recordOptOutAction(_: FormState, form: FormData) {
  return run(
    form,
    optOutSchema,
    (ops, d: z.infer<typeof optOutSchema>) => ops.recordOptOut(d.prospectId, d.email, d.note),
    "Opt-out recorded; nothing further will be approved.",
  );
}

export async function setOutreachAuthorizedAction(_: FormState, form: FormData) {
  return run(
    form,
    z.object({ authorized: z.enum(["true", "false"]) }),
    (ops, d: { authorized: "true" | "false" }) =>
      ops.setOutreachAuthorized(d.authorized === "true"),
    "Authorization updated.",
    true,
  );
}

export async function proposeTermsAction(_: FormState, form: FormData) {
  return run(form, termsSchema, (ops, d) => ops.proposeTerms(d), "Terms recorded.");
}

export async function decideTermsAction(_: FormState, form: FormData) {
  return run(
    form,
    termsDecisionSchema,
    (ops, d: z.infer<typeof termsDecisionSchema>) => ops.decideTerms(d.termsId, d.decision),
    "Terms updated.",
  );
}

export async function createAgreementAction(_: FormState, form: FormData) {
  return run(form, agreementSchema, (ops, d) => ops.createAgreement(d), "Agreement drafted.");
}

export async function transitionAgreementAction(_: FormState, form: FormData) {
  const result = await run(
    form,
    agreementTransitionSchema,
    (ops, d) => ops.transitionAgreement(d),
    "Agreement updated.",
  );
  if (result.status === "success")
    await track("agreement.status_changed", { to: String(form.get("to")) });
  return result;
}

export async function createBenefitAction(_: FormState, form: FormData) {
  return run(form, benefitSchema, (ops, d) => ops.createBenefit(d), "Benefit drafted.");
}

export async function setBenefitStatusAction(_: FormState, form: FormData) {
  return run(
    form,
    benefitStatusSchema,
    (ops, d: z.infer<typeof benefitStatusSchema>) =>
      ops.setBenefitStatus(d.benefitId, d.status, d.agreementId),
    "Benefit updated.",
  );
}

export async function recordIntroductionAction(_: FormState, form: FormData) {
  return run(
    form,
    introductionSchema,
    (ops, d: z.infer<typeof introductionSchema>) =>
      ops.recordIntroduction(d.prospectId, d.note, d.applicationId),
    "Introduction recorded.",
  );
}

export async function setIntroductionStatusAction(_: FormState, form: FormData) {
  return run(
    form,
    introductionStatusSchema,
    (ops, d: z.infer<typeof introductionStatusSchema>) =>
      ops.setIntroductionStatus(d.introductionId, d.status),
    "Introduction updated.",
  );
}
