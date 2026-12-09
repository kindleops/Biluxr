import type { AgentCallResult, PermissionLevel } from "@/lib/agents/tools";
import type { UUID } from "@/lib/domain/types";

/**
 * The agent workforce, as staff see and control it. Administrators create
 * identities, issue and revoke tokens, and hold the emergency switch; staff
 * decide proposals. Agents themselves reach Biluxr only through AgentGateway.
 */

export interface AgentIdentity {
  id: UUID;
  name: string;
  purpose: string;
  permissionLevel: PermissionLevel;
  scopes: string[];
  status: "active" | "suspended" | "revoked";
  rateLimitPerHour: number;
  createdAt: string;
  revokedReason: string | null;
  tokens: {
    id: UUID;
    prefix: string;
    createdAt: string;
    expiresAt: string;
    revokedAt: string | null;
  }[];
}

export interface AgentAction {
  id: UUID;
  agentName: string;
  tool: string;
  prospectId: UUID | null;
  organization: string | null;
  proposal: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
}

export interface AgentAuditRow {
  id: number;
  agentName: string | null;
  tool: string | null;
  outcome: string;
  at: string;
}

export interface AgentOverview {
  enabled: boolean;
  identities: AgentIdentity[];
  actions: AgentAction[];
  audit: AgentAuditRow[];
}

export interface IdentityInput {
  name: string;
  purpose: string;
  permissionLevel: PermissionLevel;
  scopes: string[];
  rateLimitPerHour: number;
}

export interface AgentOpsRepository {
  overview(): Promise<AgentOverview>;
  createIdentity(input: IdentityInput): Promise<UUID>;
  setIdentityStatus(
    id: UUID,
    status: "active" | "suspended" | "revoked",
    reason?: string,
  ): Promise<void>;
  /** Returns the raw token once; only its hash is kept. */
  issueToken(agentId: UUID, days: number): Promise<string>;
  revokeToken(tokenId: UUID): Promise<void>;
  decideAction(actionId: UUID, decision: "approved" | "rejected", note?: string): Promise<void>;
  setEnabled(enabled: boolean): Promise<void>;
}

export interface AgentGateway {
  call(token: string, tool: string, args: Record<string, unknown>): Promise<AgentCallResult>;
}
