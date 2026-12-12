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

## Phase V activation package: the commercial workforce

Prepared 2026-12-10. **Nothing here is enabled.** It is the package the founder authorizes, role by
role, on the Activation Desk (`agents-activation`).

### The integration pathway, as it exists in code

An AGNTEI agent reaches Biluxr only through `POST /api/agent/v1`, with its own bearer token
(`bxa_…`). The route takes no staff session. Three locks must all be open:

1. `BILUXR_AGENT_API=true` on the deployment. Without it, GET and POST return 404. Phase V fixed a
   gap here: before, the route ignored this switch. The preflight blocks the switch unless
   `BILUXR_AGENT_API_AUTHORIZED_ON` records the date of the founder's authorization.
2. `app_settings.agents_enabled = true`, set from `/command/agents`. While it is false, every call is
   refused and audited.
3. An active identity, a live token (90 days at most, stored only as a SHA-256 hash), the tool in
   its scopes, and room under its hourly limit. Since Phase V the limit holds under simultaneous
   calls, because each agent's calls are serialised in the database.

There are three tools: `opportunities.summary` (read), `outreach.status` (read, new in Phase V) and
`relationship.propose_next_step` (propose). No tool returns a contact address, a message body, a
member, a location or money. A test enforces that tool names never touch members, contacts,
payments, cards or finance.

### The seven roles, and which need system access

The founder is the CEO, so a "CEO agent" would add hierarchy and no capability. It becomes a
**weekly brief** role with read-only access. Only two roles need a Biluxr identity at first. The rest
work in AGNTEI on public sources and on documents the founder hands them. Their work reaches Biluxr
only through a person.

| Role                                  | Biluxr identity                    | Level · scopes                                    | Rate · token   | Responsibilities                                                                                                                                 | Never                                                                   |
| ------------------------------------- | ---------------------------------- | ------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Biluxr CEO (weekly brief)             | `ceo-brief`                        | read · `opportunities.summary`, `outreach.status` | 20/h · 30 days | Weekly state of the pipeline: what moved, what is stuck, follow-ups due, what the founder must decide                                            | Decide, send, or describe a relationship as further along than recorded |
| Head of Partnerships                  | `partnerships`                     | propose · all three tools                         | 60/h · 30 days | Keep opportunity records current; propose next steps; prepare negotiation recommendations; monitor unresolved opportunities                      | Change a stage itself; mark anything sent; offer terms                  |
| Hospitality and Residences Specialist | none at first                      | —                                                 | —              | Compare host-agency and villa programmes from official sources; verify partner contacts against official pages; draft introductions as documents | Present a rate, benefit or availability as confirmed                    |
| Aviation and Mobility Specialist      | none at first                      | —                                                 | —              | Compare broker and chauffeur programmes; prepare sourcing recommendations under the Part 295 checklist                                           | Imply Biluxr operates aircraft; book or hold                            |
| Membership Acquisition Specialist     | none                               | —                                                 | —              | Prepare consultation briefs from public information and the founder's notes; summarise objections and willingness-to-pay answers                 | See member records, or infer anyone's finances                          |
| Concierge Operations Specialist       | none until member-data rules exist | —                                                 | —              | Draft generic sourcing recommendations (no member data)                                                                                          | Any member record, location or preference                               |
| Compliance and Quality Reviewer       | none                               | —                                                 | —              | Check every draft against `research/phase4/FACTS.md`, the banned-words list and the stage rules before the founder sees it                       | Approve or authorize anything                                           |

### Authentication setup (when authorized)

1. Record the founder's authorization on the Activation Desk (`agents-activation`) with the date.
2. In Vercel set `BILUXR_AGENT_API=true` and `BILUXR_AGENT_API_AUTHORIZED_ON=<date>`, then redeploy.
3. In `/command/agents`, create `ceo-brief` (read) and `partnerships` (propose) with the scopes
   above. Turn the workforce on.
4. Issue one token each (30 days). The raw token is shown once. Paste it straight into AGNTEI's
   secret store for that agent, never into chat, a document or a repository.
5. Each agent's first call is `opportunities.summary`. Confirm it appears in the audit, attributed
   to the right identity.
6. Put the renewal date in the calendar. When a token lapses, the agent stops; it does not fail open.

### Escalation rules

- Money, contracts, regulated applications, sending, publishing, member data, legal interpretation:
  **stop and hand to the founder**.
- A fact that cannot be traced to an official source is marked "unverified" and never repeated as
  true.
- A partner contact that no longer resolves on the official page is flagged. It is never guessed or
  replaced from a third-party directory.
- Conflicting instructions: follow the more restrictive one and ask.

### Spending limits

- On Biluxr's side, agents make no Claude calls through Biluxr's AI service, so the database cap is
  not theirs to spend. The per-agent hourly limits above bound load.
- On AGNTEI's side, model spend is configured there and cannot be verified from this repository.
  Recommended: $25 a month per active agent, a hard stop at $150 a month in total, and an alert at
  80%.

### Communication restrictions

No agent has email, messaging, phone or social access to anyone outside Biluxr. Drafts go to the
founder as documents. Outreach is imported, approved by a second person, authorized by the founder
and sent by a person from their own mailbox. The database refuses "sent" otherwise.

### Audit controls

- `agent_audit` records every call, including refusals: disabled, invalid token, forbidden, rate
  limited, invalid request. It is visible in `/command/agents`.
- Proposals are rows in `agent_actions`, and nothing changes until a staff member approves.
- Revocation is immediate and permanent. The emergency switch ("Disable all agents") refuses every
  call at once.
- Review the audit weekly. Any `forbidden` row is a prompt or configuration problem to fix, not
  noise.

### Performance metrics (recorded by people, never by the agents)

| Metric                                                      | Source                                                             |
| ----------------------------------------------------------- | ------------------------------------------------------------------ |
| Proposals approved ÷ proposals made                         | `agent_actions`                                                    |
| Follow-ups surfaced before they were overdue                | `outreach.status` against the follow-up plan                       |
| Contact checks later found wrong                            | Founder spot checks                                                |
| Replies, meetings, agreements signed and benefits evidenced | Recorded by the founder in Partnerships, and only when they happen |

### What needs external review before widening access

- A security review of the agent API, the token handling and the AGNTEI secret storage before any
  role gets a propose tool that writes outside `agent_actions`.
- Member-data rules, agreed with counsel, before the Concierge Operations Specialist gets any tool.

## Phase VI: the Biluxr division in AGNTEI

Prepared 2026-12-11 from AGNTEI at `kindleops/agntau` (commit 290d5c3). **Nothing is enabled or
configured.** This section supersedes nothing above. It maps the seven responsibilities onto what
AGNTEI already has, so no new agent type, template or connector type is invented.

### What AGNTEI already provides (read from its code)

- **Templates** (`packages/engine/src/workforce/templates.ts`): Chief of Staff ("Atlas",
  read-only), Researcher ("Scout", read-only), Project Lead ("Maven", read-only), QA & Security
  ("Sentry", read-only), Engineer and Designer (workspace-write). Every template carries the rule
  that an agent may not give itself tools, projects or permissions.
- **Team templates**: _Executive_ (Chief of Staff lead, Project Lead, Researcher) and _Research_
  (Researcher lead, Project Lead).
- **Connections**: remote MCP over HTTP only, tokens in the OS keychain, agents reach them through a
  loopback proxy. Every tool gets a risk tier (read, write, sensitive, privileged). Rules are set per
  connection, workspace, **agent** and tool; `deny` always wins; sensitive and privileged tools can
  never be pre-approved (`packages/engine/src/connections/policy.ts`).
- **Budgets** per task, mission and account, and an emergency stop. **Audit** in `connection_calls`
  and `events`. **Memory** with fingerprints and provenance (`cg_knowledge`).
- **Not present**: an email or messaging connector (good: none is needed), a generic REST
  connector, per-agent budgets. Routines need a repository.

### The division: one Project, existing templates

Create one AGNTEI Project, "Biluxr", with the `kindleops/biluxr` repository attached read-only (a
routine needs a repository; read-only means agents read research and docs but never commit).
Start from the **Executive** team template and add one QA & Security agent.

| Responsibility              | AGNTEI template (name)                      | Works at | Biluxr identity                                 |
| --------------------------- | ------------------------------------------- | -------- | ----------------------------------------------- |
| Biluxr CEO (weekly brief)   | Chief of Staff (Atlas)                      | L1, L2   | `ceo-brief`, read only, after activation        |
| Head of Global Partnerships | Project Lead (Maven)                        | L1, L2   | `partnerships`, propose, after activation       |
| Hospitality & Residences    | Researcher (Scout), hospitality brief       | L1, L2   | none                                            |
| Aviation & Mobility         | Researcher (Scout), aviation brief          | L1, L2   | none                                            |
| Membership & Growth         | Researcher (Scout), consultation-prep brief | L1, L2   | none; never member records                      |
| Concierge Operations        | Not created yet                             | —        | none until member-data rules exist with counsel |
| Compliance & Quality        | QA & Security (Sentry)                      | L1, L2   | none                                            |

Three Researcher instances share one template with different briefs; that is configuration, not a
new agent type. The Concierge Operations role stays empty: its only useful work touches member
requests, and that needs rules agreed with counsel first.

### Authorization levels

| Level | What                                                          | Who              | How it is enforced                                                                  |
| ----- | ------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| L1    | Research: public sources, repository files, `*.summary` reads | Agents           | AGNTEI read-only permission; Biluxr `read` scopes; no member, contact or money tool |
| L2    | Internal proposals: drafts as documents, next-step proposals  | Agents           | `relationship.propose_next_step` writes only to `agent_actions`; a person decides   |
| L3    | Authorized communications                                     | People only      | Second-person approval and founder batch or follow-up authorization in the database |
| L4    | Commercial commitments: applications, terms                   | The founder only | Activation Desk; no tool exists for it                                              |
| L5    | Financial and contractual: spending, signatures               | The founder only | Activation Desk and the agreement record; no tool exists for it                     |

The six founder permissions (`src/lib/outreach/permissions.ts`, shown on
`/command/partnerships/review`) sit at L3–L5. No agent holds any of them.

### AGNTEI policy rules (when connected)

The Biluxr agent API is exposed to AGNTEI through a thin MCP wrapper around `POST /api/agent/v1`
(AGNTEI has no REST connector). Mark `opportunities.summary` and `outreach.status` with
`readOnlyHint: true` so AGNTEI rates them `read`; `relationship.propose_next_step` rates `write`.

- Atlas: `allow` the two reads; `deny` the propose tool.
- Maven: `allow` the two reads; `ask` on the propose tool for the first 30 days, then the founder
  may change it to `allow` (it only creates a proposal a person must approve).
- Scout and Sentry: no Biluxr connection at all.
- Every other connection on the machine: `deny` for all four agents.

### Research-only activation (possible before production)

L1–L2 work needs no production deployment and no Biluxr identity:

1. Create the Project and agents above in AGNTEI with the repository attached read-only.
2. Give Scout and Sentry the briefs in `research/phase6/` and `research/phase5/` and the banned-word
   list; output goes to documents in the Project, never to anyone outside.
3. Atlas and Maven read the same files until the agent API is live; once production exists and the
   founder records `agents-activation`, follow "Authentication setup" above.
4. Set the AGNTEI account budget (Phase VII: $50 a month while only research runs, stop at 100%,
   alert at 80%; $150 once agents work on the Biluxr API) and keep
   the emergency stop within reach.

Agents never read staging or production member data during this stage; there is none to read, and
demo data is fictional and not a source of facts.

### The opportunity registry

The registry is Biluxr's relationship table (`partnership_prospects`), not a second system:

- **Deduplication**: one row per organization. An import matches the research reference first,
  then the organization's normalized name (`src/lib/outreach/registry.ts`), so an organization
  entered by hand and later found by research stays one relationship.
- **Provenance**: `research_ref` (research file and record) and `source`; every claim in a draft
  carries its source URL.
- **Ownership and follow-up**: `owner_id`, `next_step`, `next_step_due`; outreach carries its owner
  label and follow-up plan.
- **Research reuse**: agents read the record and AGNTEI memory (fingerprinted) before researching
  again; a fact older than 30 days is re-verified before it is used in a message.
- **Completion criteria** (`COMPLETION_CRITERIA`): distribution — account approved in the company's
  name, written terms, one supplier-confirmed booking; supplier — named contact, written terms or a
  documented decision to book at published prices, one fulfilled request; referral — an agreed,
  consent-based introduction route and the first qualified introduction recorded.

### CEO metrics (computed from records, never self-reported by agents)

| Metric                                           | Source                                           |
| ------------------------------------------------ | ------------------------------------------------ |
| Messages prepared / approved / authorized / sent | `/command/partnerships/review`, outreach batches |
| Replies and meetings                             | Relationship stage changes recorded by people    |
| Follow-ups due and overdue                       | `next_step_due`, outreach follow-up dates        |
| Relationships by stage and completion            | `partnership_prospects.stage`                    |
| Verified member benefits                         | Benefits with written evidence                   |
| Qualified introductions                          | Referral relationships, recorded on receipt      |
| Founding members paid                            | Stripe webhook-confirmed payments only           |
| Requests fulfilled                               | Request lifecycle, `completed` state             |
| Agent proposals approved ÷ made                  | `agent_actions`                                  |

## Phase VII: the one activation decision

No agent is configured or has run. The single next action (details in `docs/PHASE-VII.md` §5): on
the founder's computer, create the "Biluxr" Project from the Executive template with this
repository read-only, and run one Scout mission that re-verifies the published contact routes of
the first wave and the three providers, writing one document and contacting no one. Attended runs
use the founder's existing Claude sign-in ($0 additional); a metered run is limited to $15 for the
mission under a $50 monthly account cap. The agent counts as active only once that mission has run
and its document exists, recorded on the desk as `agents-activation`.
