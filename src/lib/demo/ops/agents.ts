import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { toolLevel, type AgentCallResult } from "@/lib/agents/tools";
import type {
  AgentAction,
  AgentAuditRow,
  AgentGateway,
  AgentIdentity,
  AgentOpsRepository,
  IdentityInput,
} from "@/lib/data/ops/agents";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import { STAFF_ROLES, type UUID } from "@/lib/domain/types";
import { demoStore } from "../repository";

/** Mirrors the agents migration in memory. No agents exist in the demo until staff create one. */
interface AgentState {
  enabled: boolean;
  identities: (Omit<AgentIdentity, "tokens"> & { revokedAt: string | null })[];
  tokens: {
    id: UUID;
    agentId: UUID;
    hash: string;
    prefix: string;
    createdAt: string;
    expiresAt: string;
    revokedAt: string | null;
  }[];
  actions: (Omit<AgentAction, "agentName" | "organization"> & { agentId: UUID })[];
  audit: { id: number; agentId: UUID | null; tool: string | null; outcome: string; at: string }[];
}

const g = globalThis as unknown as { __biluxrDemoAgents?: AgentState };
const state = (): AgentState =>
  (g.__biluxrDemoAgents ??= { enabled: false, identities: [], tokens: [], actions: [], audit: [] });

const nowIso = () => new Date().toISOString();
const sha = (v: string) => createHash("sha256").update(v, "utf8").digest("hex");

export class DemoAgentOps implements AgentOpsRepository {
  private role: string;
  constructor(private viewerId: UUID) {
    const me = demoStore().profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
    this.role = me.role;
  }
  private admin(what: string) {
    if (this.role !== "admin") throw new ForbiddenError(`Only an administrator can ${what}.`);
  }

  async overview() {
    const st = state();
    const s = demoStore();
    const name = (id: UUID | null) => st.identities.find((i) => i.id === id)?.name ?? null;
    return {
      enabled: st.enabled,
      identities: st.identities.map((i) => ({
        ...i,
        tokens:
          this.role === "admin"
            ? st.tokens
                .filter((t) => t.agentId === i.id)
                .map(({ id, prefix, createdAt, expiresAt, revokedAt }) => ({
                  id,
                  prefix,
                  createdAt,
                  expiresAt,
                  revokedAt,
                }))
            : [],
      })),
      actions: [...st.actions]
        .reverse()
        .slice(0, 50)
        .map((a): AgentAction => ({
          ...a,
          agentName: name(a.agentId) ?? "Unknown agent",
          organization: s.prospects.find((p) => p.id === a.prospectId)?.organization ?? null,
        })),
      audit: [...st.audit]
        .reverse()
        .slice(0, 50)
        .map((r): AgentAuditRow => ({ ...r, agentName: name(r.agentId) })),
    };
  }

  async createIdentity(input: IdentityInput) {
    this.admin("create an agent");
    const st = state();
    if (input.scopes.some((s) => !toolLevel(s))) throw new DomainError("Unknown tool in scopes.");
    if (st.identities.some((i) => i.name === input.name))
      throw new DomainError("An agent with that name exists.");
    const id = crypto.randomUUID();
    st.identities.push({
      id,
      ...input,
      status: "active",
      createdAt: nowIso(),
      revokedReason: null,
      revokedAt: null,
    });
    return id;
  }

  async setIdentityStatus(id: UUID, status: "active" | "suspended" | "revoked", reason?: string) {
    this.admin("change an agent");
    const st = state();
    const i = st.identities.find((x) => x.id === id);
    if (!i) throw new NotFoundError();
    if (i.status === "revoked" && status !== "revoked")
      throw new DomainError("A revoked agent cannot be reinstated; create a new identity.");
    if (status === "revoked") {
      if (!reason?.trim()) throw new DomainError("Revoking an agent needs a reason.");
      i.revokedReason = reason.trim();
      i.revokedAt = nowIso();
      for (const t of st.tokens) if (t.agentId === id && !t.revokedAt) t.revokedAt = nowIso();
    }
    i.status = status;
  }

  async issueToken(agentId: UUID, days: number) {
    this.admin("issue agent tokens");
    const st = state();
    if (!st.identities.some((i) => i.id === agentId && i.status === "active"))
      throw new DomainError("That agent is not active.");
    if (!Number.isInteger(days) || days < 1 || days > 90)
      throw new DomainError("Tokens last between 1 and 90 days.");
    const raw = `bxa_${randomBytes(32).toString("hex")}`;
    st.tokens.push({
      id: crypto.randomUUID(),
      agentId,
      hash: sha(raw),
      prefix: raw.slice(0, 10),
      createdAt: nowIso(),
      expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      revokedAt: null,
    });
    return raw;
  }

  async revokeToken(tokenId: UUID) {
    this.admin("revoke agent tokens");
    const t = state().tokens.find((x) => x.id === tokenId);
    if (!t) throw new NotFoundError();
    t.revokedAt ??= nowIso();
  }

  async decideAction(actionId: UUID, decision: "approved" | "rejected", note?: string) {
    const a = state().actions.find((x) => x.id === actionId);
    if (!a) throw new DomainError("Unknown proposal.");
    if (a.status !== "pending") throw new DomainError("This proposal has already been decided.");
    a.status = decision;
    a.decidedAt = nowIso();
    a.decisionNote = note?.trim() || null;
    if (decision === "approved" && a.tool === "relationship.propose_next_step") {
      const p = demoStore().prospects.find((x) => x.id === a.prospectId);
      if (p) p.nextStep = a.proposal;
    }
  }

  async setEnabled(enabled: boolean) {
    this.admin("switch the agent workforce");
    state().enabled = enabled;
  }
}

export class DemoAgentGateway implements AgentGateway {
  async call(token: string, tool: string, args: Record<string, unknown>): Promise<AgentCallResult> {
    const st = state();
    const audit = (agentId: UUID | null, outcome: string) =>
      st.audit.push({
        id: st.audit.length + 1,
        agentId,
        tool: tool.slice(0, 80),
        outcome,
        at: nowIso(),
      });
    if (!st.enabled) {
      audit(null, "disabled");
      return { ok: false, error: "Agents are disabled." };
    }
    const t = st.tokens.find((x) => x.hash === sha(token ?? ""));
    if (!t || t.revokedAt || Date.parse(t.expiresAt) <= Date.now()) {
      audit(t?.agentId ?? null, "invalid_token");
      return { ok: false, error: "Invalid or expired token." };
    }
    const a = st.identities.find((i) => i.id === t.agentId)!;
    if (a.status !== "active") {
      audit(a.id, `agent_${a.status}`);
      return { ok: false, error: `This agent is ${a.status}.` };
    }
    const hourAgo = Date.now() - 3_600_000;
    if (
      st.audit.filter((r) => r.agentId === a.id && Date.parse(r.at) > hourAgo).length >=
      a.rateLimitPerHour
    ) {
      audit(a.id, "rate_limited");
      return { ok: false, error: "Rate limit reached." };
    }
    const level = toolLevel(tool);
    if (
      !level ||
      !a.scopes.includes(tool) ||
      (level === "propose" && a.permissionLevel !== "propose")
    ) {
      audit(a.id, "forbidden");
      return { ok: false, error: "This agent may not use that tool." };
    }
    const s = demoStore();
    if (tool === "opportunities.summary") {
      const division = typeof args.division === "string" ? args.division : null;
      const data = s.prospects
        .filter((p) => !division || p.division === division)
        .sort((x, y) => x.priority - y.priority || x.organization.localeCompare(y.organization))
        .slice(0, 200)
        .map((p) => ({
          id: p.id,
          organization: p.organization,
          stage: p.stage,
          kind: p.kind,
          tier: p.tier,
          division: p.division,
          priority: p.priority,
          research_ref: p.researchRef,
        }));
      audit(a.id, "ok");
      return { ok: true, data };
    }
    if (tool === "outreach.status") {
      const data = s.prospects
        .map((p) => {
          const msgs = s.outreach.filter((m) => m.prospectId === p.id);
          const sent = msgs.filter((m) => m.status === "sent");
          return {
            prospect_id: p.id,
            organization: p.organization,
            stage: p.stage,
            drafts: msgs.filter((m) => m.status === "draft").length,
            approved: msgs.filter((m) => m.status === "approved").length,
            sent: sent.length,
            last_sent_at:
              sent
                .map((m) => m.sentAt)
                .filter(Boolean)
                .sort()
                .at(-1) ?? null,
            follow_up_due:
              sent
                .map((m) => m.followUpDue)
                .filter(Boolean)
                .sort()[0] ?? null,
            total: msgs.length,
          };
        })
        .filter((r) => r.total > 0)
        .map(({ total: _total, ...r }) => r)
        .slice(0, 200);
      audit(a.id, "ok");
      return { ok: true, data };
    }
    const pid = typeof args.prospect_id === "string" ? args.prospect_id : "";
    const proposal = typeof args.next_step === "string" ? args.next_step.trim() : "";
    if (!s.prospects.some((p) => p.id === pid) || proposal.length < 3 || proposal.length > 500) {
      audit(a.id, "invalid_request");
      return { ok: false, error: "prospect_id and a next_step of 3–500 characters are required." };
    }
    const id = crypto.randomUUID();
    st.actions.push({
      id,
      agentId: a.id,
      tool,
      prospectId: pid,
      proposal,
      status: "pending",
      createdAt: nowIso(),
      decidedAt: null,
      decisionNote: null,
    });
    audit(a.id, "ok");
    return {
      ok: true,
      data: {
        action_id: id,
        status: "pending",
        note: "A person must approve this before anything changes.",
      },
    };
  }
}
