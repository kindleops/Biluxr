# Agent workforce (AGNTEI) — design and boundary

No agent is deployed. This document describes the boundary that exists in code, and how agents
would be organized when one is introduced.

## Organization

| Agent role                   | Permission      | Tools                                                            | Human owner       |
| ---------------------------- | --------------- | ---------------------------------------------------------------- | ----------------- |
| Research analyst             | read            | `opportunities.summary`                                          | Partnerships lead |
| Pipeline assistant           | propose         | `opportunities.summary`, `relationship.propose_next_step`        | Partnerships lead |
| Concierge assistant (future) | not yet defined | none until member-data rules are agreed                          | Head of concierge |
| Finance assistant (future)   | none            | none: agents never receive financial or sensitive member records | Founder           |

New tools are added in two places, SQL `agent_tool_level()` and `AGENT_TOOLS`. A unit test keeps
the two identical.

## Controls (all enforced in `public.agent_call`)

- **Identity.** Each agent has its own record with a name, purpose, level, scopes and rate limit.
  It is never a staff login.
- **Credentials.** Tokens are scoped and expiring (90 days at most). Only their SHA-256 is stored,
  and an administrator issues them; the raw token is shown once.
- **RBAC.** Read tools return portfolio facts. Propose tools create pending actions. There is no
  "act" level.
- **Approvals.** Every proposal waits for a staff decision, and approval applies it.
- **Tenant isolation.** No tool touches members, contacts, notes, credentials or money.
- **Attribution and audit.** Every call is written to `agent_audit`, including refusals.
- **Rate limits.** Limits are set per agent per hour, plus a per-IP speed bump on the API.
- **Idempotency.** Proposals are records, and duplicates are visible to the reviewer.
- **Revocation.** Revoking an agent revokes all of its tokens and cannot be undone.
- **Emergency control.** `app_settings.agents_enabled` is false by default. When it is false,
  every call is refused and audited.

## Interfaces

- `GET /api/agent/v1` lists the tools, using the MCP tool shape of name, description and
  inputSchema.
- `POST /api/agent/v1` takes `{tool, args}` with `Authorization: Bearer bxa_…`.
- `/command/agents` is where administrators create identities, issue and revoke tokens, and switch
  agents on or off. Staff decide proposals and read the audit there.

An MCP server exposing the same tools is a future step. It is not deployed.
