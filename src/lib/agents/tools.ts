/**
 * The agent tool registry. Mirrors public.agent_tool_level() in the agents
 * migration; a unit test keeps them identical. Descriptions follow the MCP
 * tool shape (name, description, inputSchema) so a future MCP server can
 * expose exactly these — no MCP server is deployed today.
 */
export const PERMISSION_LEVELS = ["read", "propose"] as const;
export type PermissionLevel = (typeof PERMISSION_LEVELS)[number];

export interface AgentTool {
  name: string;
  level: PermissionLevel;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const AGENT_TOOLS: AgentTool[] = [
  {
    name: "opportunities.summary",
    level: "read",
    description:
      "Relationships in the partnership pipeline: organization, stage, kind, tier, division, priority. No contact details, notes, members or money.",
    inputSchema: {
      type: "object",
      properties: { division: { type: "string" } },
      additionalProperties: false,
    },
  },
  {
    name: "outreach.status",
    level: "read",
    description:
      "Outcomes per relationship: messages drafted, approved and sent, the last sent date and the next follow-up. No recipients, message bodies, members or money.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "relationship.propose_next_step",
    level: "propose",
    description:
      "Propose a next step for a relationship. Creates a pending proposal; nothing changes until a staff member approves it.",
    inputSchema: {
      type: "object",
      properties: {
        prospect_id: { type: "string", format: "uuid" },
        next_step: { type: "string", minLength: 3, maxLength: 500 },
      },
      required: ["prospect_id", "next_step"],
      additionalProperties: false,
    },
  },
];

export const toolLevel = (name: string): PermissionLevel | null =>
  AGENT_TOOLS.find((t) => t.name === name)?.level ?? null;

export interface AgentCallResult {
  ok: boolean;
  data?: unknown;
  error?: string;
}
