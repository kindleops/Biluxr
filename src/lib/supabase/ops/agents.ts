import "server-only";
import type { AgentCallResult } from "@/lib/agents/tools";
import type {
  AgentAction,
  AgentGateway,
  AgentIdentity,
  AgentOpsRepository,
  IdentityInput,
} from "@/lib/data/ops/agents";
import { ForbiddenError } from "@/lib/data/repository";
import type { UUID } from "@/lib/domain/types";
import { fail, ok } from "../repository";
import type { BiluxrSupabase } from "../server";

export class SupabaseAgentOps implements AgentOpsRepository {
  constructor(private db: BiluxrSupabase) {}

  async overview() {
    const [setting, identities, tokens, actions, audit] = await Promise.all([
      this.db.from("app_settings").select("value").eq("key", "agents_enabled").maybeSingle(),
      this.db.from("agent_identities").select("*").order("created_at"),
      this.db
        .from("agent_tokens")
        .select("id, agent_id, prefix, created_at, expires_at, revoked_at"),
      this.db
        .from("agent_actions")
        .select("*, agent_identities(name), partnership_prospects(organization)")
        .order("created_at", { ascending: false })
        .limit(50),
      this.db
        .from("agent_audit")
        .select("*, agent_identities(name)")
        .order("at", { ascending: false })
        .limit(50),
    ]);
    const ids = ok(identities);
    const toks = ok(tokens);
    return {
      enabled: setting.data?.value === true,
      identities: ids.map((i): AgentIdentity => ({
        id: i.id,
        name: i.name,
        purpose: i.purpose,
        permissionLevel: i.permission_level as AgentIdentity["permissionLevel"],
        scopes: i.scopes,
        status: i.status as AgentIdentity["status"],
        rateLimitPerHour: i.rate_limit_per_hour,
        createdAt: i.created_at,
        revokedReason: i.revoked_reason,
        tokens: toks
          .filter((t) => t.agent_id === i.id)
          .map((t) => ({
            id: t.id,
            prefix: t.prefix,
            createdAt: t.created_at,
            expiresAt: t.expires_at,
            revokedAt: t.revoked_at,
          })),
      })),
      actions: ok(actions).map((a): AgentAction => ({
        id: a.id,
        agentName: (a.agent_identities as { name: string } | null)?.name ?? "Unknown agent",
        tool: a.tool,
        prospectId: a.prospect_id,
        organization:
          (a.partnership_prospects as { organization: string } | null)?.organization ?? null,
        proposal: a.proposal,
        status: a.status as AgentAction["status"],
        createdAt: a.created_at,
        decidedAt: a.decided_at,
        decisionNote: a.decision_note,
      })),
      audit: ok(audit).map((r) => ({
        id: r.id,
        agentName: (r.agent_identities as { name: string } | null)?.name ?? null,
        tool: r.tool,
        outcome: r.outcome,
        at: r.at,
      })),
    };
  }

  async createIdentity(input: IdentityInput) {
    const { data, error } = await this.db
      .from("agent_identities")
      .insert({
        name: input.name,
        purpose: input.purpose,
        permission_level: input.permissionLevel,
        scopes: input.scopes,
        rate_limit_per_hour: input.rateLimitPerHour,
      })
      .select("id")
      .single();
    if (error) fail(error);
    return data!.id;
  }

  async setIdentityStatus(id: UUID, status: "active" | "suspended" | "revoked", reason?: string) {
    const { data, error } = await this.db
      .from("agent_identities")
      .update({ status, ...(status === "revoked" ? { revoked_reason: reason ?? null } : {}) })
      .eq("id", id)
      .select("id");
    if (error) fail(error);
    if (!data?.length) throw new ForbiddenError("Only an administrator can change an agent.");
  }

  async issueToken(agentId: UUID, days: number) {
    const { data, error } = await this.db.rpc("admin_issue_agent_token", {
      p_agent: agentId,
      p_days: days,
    });
    if (error) fail(error);
    return data as string;
  }

  async revokeToken(tokenId: UUID) {
    const { data, error } = await this.db
      .from("agent_tokens")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", tokenId)
      .is("revoked_at", null)
      .select("id");
    if (error) fail(error);
    if (!data?.length) throw new ForbiddenError("Only an administrator can revoke agent tokens.");
  }

  async decideAction(actionId: UUID, decision: "approved" | "rejected", note?: string) {
    const { error } = await this.db.rpc("staff_decide_agent_action", {
      p_action: actionId,
      p_decision: decision,
      p_note: note ?? undefined,
    });
    if (error) fail(error);
  }

  async setEnabled(enabled: boolean) {
    const { data, error } = await this.db
      .from("app_settings")
      .update({ value: enabled })
      .eq("key", "agents_enabled")
      .select("key");
    if (error) fail(error);
    if (!data?.length)
      throw new ForbiddenError("Only an administrator can switch the agent workforce.");
  }
}

export class SupabaseAgentGateway implements AgentGateway {
  constructor(private db: BiluxrSupabase) {}
  async call(token: string, tool: string, args: Record<string, unknown>): Promise<AgentCallResult> {
    const { data, error } = await this.db.rpc("agent_call", {
      p_token: token,
      p_tool: tool,
      p_args: args as never,
    });
    if (error) return { ok: false, error: "The agent service is unavailable." };
    return data as unknown as AgentCallResult;
  }
}
