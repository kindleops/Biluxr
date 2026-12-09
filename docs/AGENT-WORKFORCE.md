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

## Lean organization for launch (Phase IV)

Seven roles, sized for a founder-led launch. **None is enabled.**
`app_settings.agents_enabled` stays false, no token has been issued, and
`BILUXR_AGENT_API` is off (`scripts/preflight.mjs` blocks a production deploy
that turns it on). Enabling any role, or giving it a tool it lacks, needs the
founder's written authorization recorded on the Activation Desk.

| #   | Role                | What it would do                                                           | Level today | Tools today                                               | Never                                                   | Human owner       |
| --- | ------------------- | -------------------------------------------------------------------------- | ----------- | --------------------------------------------------------- | ------------------------------------------------------- | ----------------- |
| 1   | Research analyst    | Summarise the partner pipeline and flag stale relationships                | read        | `opportunities.summary`                                   | Contact details, member records                         | Partnerships lead |
| 2   | Pipeline assistant  | Propose the next step on a relationship for a person to approve            | propose     | `opportunities.summary`, `relationship.propose_next_step` | Change a stage itself; send anything                    | Partnerships lead |
| 3   | Outreach drafter    | Draft individual outreach into a batch for founder approval                | not defined | none (drafting runs in-product, under staff sessions)     | Approve, authorize or send; mark a message sent         | Founder           |
| 4   | Supplier sourcing   | Gather options for a plan step from approved partners                      | not defined | none until supplier contracts allow automated requests    | Present options as available; book or hold              | Head of concierge |
| 5   | Concierge assistant | Triage incoming requests and prepare summaries                             | not defined | none until member-data rules are agreed                   | See locations, payment data or notes beyond the request | Head of concierge |
| 6   | Operations monitor  | Watch quote expiries, flagged steps and overdue follow-ups, and open tasks | not defined | none                                                      | Change a step's state                                   | Operations        |
| 7   | Finance assistant   | Reconcile invoices against processor events                                | none        | none: agents never receive financial records              | Any access to invoices, payments or commissions         | Founder           |

What exists today is the boundary, not a workforce: identities, hashed and
expiring tokens, two tools, an approval queue and an audit trail. The
database tests in `tests/db/agents.test.mjs` exercise authentication on every
run. They check that only an administrator can issue tokens, that only their
hash is stored, that everything is refused while agents are disabled, and
that bad tokens and out-of-level tools are refused. They also check that
revocation is permanent and that every call is audited. No test enables
agents outside the test database.

Before a role moves from "not defined" to a tool:

1. Write the tool's read and write scope. It must never include member contact,
   location or financial records.
2. Add it to `agent_tool_level()` and `AGENT_TOOLS`; the unit test keeps them
   identical.
3. Add DB tests for the refusal paths.
4. Get the founder's authorization, then issue a token with the narrowest
   scopes and a short expiry.
