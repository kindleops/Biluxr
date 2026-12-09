"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AGENT_TOOLS, PERMISSION_LEVELS } from "@/lib/agents/tools";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { agentOps } from "@/lib/data";
import { failure, invalid } from "@/lib/forms/results";
import type { FormState } from "@/lib/forms/state";

const TOOL_NAMES = AGENT_TOOLS.map((t) => t.name) as [string, ...string[]];

const identitySchema = z.object({
  name: z.string().trim().min(2, "Name the agent.").max(80),
  purpose: z.string().trim().min(5, "Say what the agent is for.").max(500),
  permissionLevel: z.enum(PERMISSION_LEVELS),
  scopes: z.array(z.enum(TOOL_NAMES)).min(1, "Choose at least one tool."),
  rateLimitPerHour: z.coerce.number().int().min(1).max(5000),
});

async function done(work: () => Promise<string | void>, ok: string): Promise<FormState> {
  try {
    const extra = await work();
    revalidatePath("/command/agents");
    return { status: "success", message: extra ? `${ok} ${extra}` : ok };
  } catch (e) {
    return failure(e);
  }
}

export async function createIdentityAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const parsed = identitySchema.safeParse({
    name: form.get("name"),
    purpose: form.get("purpose"),
    permissionLevel: form.get("permissionLevel"),
    scopes: form.getAll("scopes"),
    rateLimitPerHour: form.get("rateLimitPerHour") || 120,
  });
  if (!parsed.success) return invalid(parsed.error);
  return done(async () => {
    await (await agentOps(identity)).createIdentity(parsed.data);
  }, "Agent identity created. It can do nothing until a token is issued and agents are enabled.");
}

export async function issueTokenAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const parsed = z
    .object({ agentId: z.uuid(), days: z.coerce.number().int().min(1).max(90) })
    .safeParse({ agentId: form.get("agentId"), days: form.get("days") || 30 });
  if (!parsed.success) return invalid(parsed.error);
  return done(async () => {
    const raw = await (await agentOps(identity)).issueToken(parsed.data.agentId, parsed.data.days);
    return `Copy it now — it is not stored and will not be shown again: ${raw}`;
  }, "Token issued.");
}

export async function revokeTokenAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const id = z.uuid().safeParse(form.get("tokenId"));
  if (!id.success) return invalid(id.error);
  return done(() => agentOps(identity).then((o) => o.revokeToken(id.data)), "Token revoked.");
}

export async function setIdentityStatusAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const parsed = z
    .object({
      agentId: z.uuid(),
      status: z.enum(["active", "suspended", "revoked"]),
      reason: z.string().trim().max(300).optional(),
    })
    .safeParse({
      agentId: form.get("agentId"),
      status: form.get("status"),
      reason: form.get("reason") || undefined,
    });
  if (!parsed.success) return invalid(parsed.error);
  return done(
    () =>
      agentOps(identity).then((o) =>
        o.setIdentityStatus(parsed.data.agentId, parsed.data.status, parsed.data.reason),
      ),
    "Agent updated.",
  );
}

export async function decideAgentActionAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireStaff();
  const parsed = z
    .object({
      actionId: z.uuid(),
      decision: z.enum(["approved", "rejected"]),
      note: z.string().trim().max(300).optional(),
    })
    .safeParse({
      actionId: form.get("actionId"),
      decision: form.get("decision"),
      note: form.get("note") || undefined,
    });
  if (!parsed.success) return invalid(parsed.error);
  return done(
    () =>
      agentOps(identity).then((o) =>
        o.decideAction(parsed.data.actionId, parsed.data.decision, parsed.data.note),
      ),
    parsed.data.decision === "approved" ? "Approved and applied." : "Rejected.",
  );
}

export async function setAgentsEnabledAction(_: FormState, form: FormData): Promise<FormState> {
  const identity = await requireAdmin();
  const enabled = form.get("enabled") === "true";
  return done(
    () => agentOps(identity).then((o) => o.setEnabled(enabled)),
    enabled ? "Agents enabled." : "Agents disabled. Every call is now refused.",
  );
}
