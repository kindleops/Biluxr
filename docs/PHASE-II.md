# Phase II — Brand lock, commercial expansion, operational readiness

Started 2026-12-08. This file is the working record for Phase II: the audit of
what existed before any change, the implementation checklist (kept current as
work lands), and the decisions taken along the way. The capability matrix
lives in `docs/CAPABILITIES.md`.

## 1. Audit of the starting point

Inspected before any Phase II change (commit `58e7d0d`).

### Stack and environments

| Area       | Finding                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16.3 App Router (Turbopack, `proxy.ts`), React 19, strict TypeScript, Tailwind v4 CSS-first tokens.                                                                                                   |
| Data       | Supabase (Postgres + RLS + SECURITY DEFINER RPCs). Repository pattern: `PublicRepository`, `MemberRepository`, `StaffRepository`, each with a Supabase and an in-memory demo implementation that mirrors RLS. |
| Modes      | `dataMode()` → `supabase` (credentials present) · `demo` (`BILUXR_DEMO_MODE=true` and `VERCEL_ENV !== production`) · `unavailable` (honest empty states). Production detection depended only on `VERCEL_ENV`. |
| Auth       | Supabase magic link; demo personas via a cookie, only in demo mode. Layout guards (`requireMember`, `requireStaff`, `requireAdmin`) plus RLS.                                                                 |
| AI         | Anthropic SDK, structured outputs (intent extraction, clarification, summary), every call logged to `ai_events` for human review; demo-only heuristic fallback.                                               |
| Tests      | 67 unit/component (Vitest), 35 database (disposable Postgres 16 with an `auth` shim), 92 end-to-end (Playwright + axe across six viewports).                                                                  |
| Deployment | No deployment configuration beyond Next defaults and a CI workflow (`.github/workflows/ci.yml`). No hosting project linked.                                                                                   |

### Routes

Public: `/`, `/membership`, `/concierge`, `/partners`, `/apply`, `/contact`, `/login`, `/legal/[slug]`.
Member: `/app`, `/app/concierge`, `/app/concierge/[id]`, `/app/journeys`, `/app/journeys/[id]`, `/app/access`, `/app/membership`, `/app/profile`.
Command: `/command` (queue), `/command/requests/[id]`, `/command/members(/[id])`, `/command/applications(/[id])`, `/command/providers(/new|/[id])`, `/command/cohort`, `/command/analytics`, `/command/settings`.

### Design system and brand

Tokens in `src/app/globals.css` (ink / bone / paper / sable, status colours,
type scale, motion), mirrored in `src/lib/design/tokens.ts`. Shared UI in
`src/components/ui`, motion kit in `src/components/motion` (shader canvas,
liquid silk, orb, scroll driver, split lines, cinematic image). Six
black-and-white photographs in `public/images`. The mark (`BiluxrMark`) is the
wordmark's B inside a circle — provisional, and the weakest part of the
identity.

### What was real, and what was simulated

| Capability                         | State before Phase II                                                                                                                          |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Applications                       | Real persistence (RLS insert-only for the public). Staff decide approve / waitlist / decline. No notes, no info requests, no resume.           |
| Invitations                        | Member-issued codes (hashed), allowance per tier, expiry. No invitation page — codes were typed into the application form.                     |
| Memberships                        | One tier, status `pending_activation → active`, founding flag, member number. No household, delegates, pricing overrides or lifecycle history. |
| Concierge requests                 | Full lifecycle with SQL-enforced transitions, SLA stamping, messages (member/internal), options, member accept/decline, cancellation.          |
| Provider sourcing, quotes, booking | Simulated by staff: options were typed in by hand; "confirmed" was a status change with no booking record or provider confirmation.            |
| Journeys                           | Real tables; items added by staff. No sharing.                                                                                                 |
| Providers                          | Basic records with a status. No documents, vetting rules, contacts, terms or performance history.                                              |
| Partner portal                     | Did not exist.                                                                                                                                 |
| Card                               | A `member_cards` row with a status enum. No serial, activation, shipping or verification.                                                      |
| Payments                           | Not integrated (`STRIPE_SECRET_KEY` boundary only). Fee rules exist, inactive.                                                                 |
| Notifications                      | Templates stored; nothing is sent.                                                                                                             |
| Analytics                          | Derived from real rows; privacy-preserving event log.                                                                                          |
| Markets                            | Configuration rows with `planned / preparing / active / paused`.                                                                               |

### Weaknesses found

- **Environment separation** relied on `VERCEL_ENV`; any other host running
  `NODE_ENV=production` with `BILUXR_DEMO_MODE=true` would have served demo data.
- **Public illustrations** named fictional people (e.g. "Elena Voss" on the
  homepage credential and phone). Labelled illustrative, but the brief asks for
  no fictional identities in public production.
- **No Content-Security-Policy** header.
- `proxy.ts` matched `/app` and `/command` only; any new private surface needs
  adding.
- Rate limiting is in-memory per server instance — adequate for a single
  instance, not for a horizontally scaled deployment.
- The orb used a cosine palette that drifts into violet, and reads as a generic
  "AI sphere".
- Mobile: scroll reveals blur text while it rises; tall section padding on
  phones; the scrolled header and some captions sit low in contrast over
  photographs.

## 2. Implementation checklist

Status: ☐ not started · ◐ in progress · ☑ done (verified) · ⊘ blocked (reason given)

### P0 — Brand and product truth

- ☑ Repository audit (this document)
- ☑ Explicit environment separation (`BILUXR_ENV`) and production audit
- ☑ Identity exploration: 12 concepts, evaluation, `/studio/identity` (decision pending — `docs/BRAND-IDENTITY.md`)
- ☑ The Instrument (seven states, derived from Opening; settles to a stopped render loop at rest)
- ☑ Membership desirability: service pillars with availability (`src/content/services.ts`; regulated services can never be marked launch)
- ☑ Public pages: travel, experiences, private
- ◐ Mobile refinement pass (spacing, no blur on phones, apply bar, keyboard resize, menu focus, touch targets; full per-page review continues)
- ☑ Security corrections (CSP, proxy coverage)
- ☐ Capability matrix

### P1 — Operational commercial foundation

- ☑ Membership architecture: tiers with service depth and household/delegate limits; kinds (individual, household, family, private office; founding is a designation, not a kind); negotiated fees per membership; lifecycle with SQL/TS parity; household, delegates and assistants with scoped rights (`delegate_can`); internal pricing model at `/command/membership`. Illustrative tiers are `is_hypothesis` and a check constraint keeps them unpublished
- ☑ Founding membership (configured capacity, permanent numbers, advisory-locked designation, no remaining-count shown) and private invitations: letter at `/invitation/[code]`, 96-bit codes, expiry, revocation, opened/accepted tracking, `no-referrer`. Staff issuing returns the link once; nothing is sent
- ☑ Application refinement (draft kept on the device, interests, destinations, intent, contact preference, introduction) and staff workflow (request information, schedule introduction, approve, waitlist, decline, owner, private notes, history). Submitting never reads as acceptance
- ☑ Card system: serials `BX-####-XXXX`, issue → production → shipped → delivered → active, replace/revoke/expire, one live card per member, member activation by serial, `/verify` confirms currency without identity. Never described as a payment card
- ☑ Provider network and vetting: documents with expiries, per-category requirements (seeded for aviation, ground, wellness, residences, household, stays), approval refused by trigger while evidence is missing, unverified or expired; new providers can only start at prospect or vetting; contracting needs an agreement reference; expiring/lapsed evidence surfaced in Command
- ☑ Partnership acquisition pipeline: twelve stages with SQL/TS parity, evidence rules (contacted needs a logged conversation, proposal a shared proposal, signed an agreement reference, onboarding a provider record, activated an approved provider with a passed test), interaction log, stage history, conversion to a provider record. Partner intelligence drafts carry provenance, are stored as drafts, and are never sent (§13)
- ☑ Partner portal at `/partner`: partners reach the database only through SECURITY DEFINER functions with whitelisted columns (no table privileges); engagements show "A Biluxr member" unless staff set a name; partners accept/quote/confirm/decline/complete but never cancel; documents arrive as pending. Demo persona "Partner"
- ☐ Complete concierge loop (components, quotes, bookings, exceptions)
- ☐ Command request detail and operational timeline
- ☐ Commercial engine (ledger, invoices, revenue boundaries)

### P2 — Intelligence and expansion

- ☐ Biluxr AI orchestration (decomposition, matching, briefings)
- ☐ Member intelligence controls
- ☐ Market management
- ☐ Private Office foundation
- ☐ Native application readiness (API v1 + assessment)
- ☐ Agent integration boundaries
- ☐ Executive intelligence
- ☐ Member acquisition CRM and referral attribution

### Deliverables

- ☐ Partnership materials
- ☐ Security and privacy audit
- ☐ Credentials and external dependencies
- ☐ Launch blockers and next steps
- ☐ Testing evidence, screenshots, walkthroughs

## 3. Decisions

Recorded as they are made.

- **D1 · Fail-safe environment.** `appEnvironment()` reads `BILUXR_ENV`, then
  `VERCEL_ENV`, and treats an undeclared production build as production. Demo
  data, persona switching and the studio are refused in production. Local
  `next start`, CI and end-to-end runs declare `development` / `test`.
- **D2 · No fictional people on public pages.** Product illustrations use
  member numbers ("Member 0007") and "Your name"; a unit test forbids the demo
  personas' names anywhere under the public site.
- **D3 · Studio is staff-only and non-production.** `/studio/*` returns 404 in
  production and requires a staff identity elsewhere. The provisional mark
  stays live until the decision in `docs/BRAND-IDENTITY.md` is recorded.
- **D4 · The Instrument replaces the orb.** Derived from the Opening concept so
  that, if Opening is adopted, symbol and object share one geometry. Resting and
  Complete are perfectly still (the render loop stops); motion exists only for
  states backed by real activity. Request pages derive the state from recorded
  status via `instrumentStateForRequest`.
- **D5 · Tier hypotheses stay internal.** The brief's $25k / $50k / $100k /
  $250k ladder is seeded as `is_hypothesis` tiers named Select, Reserve, Black
  and Private. "Elite" was renamed because it is a banned word. A check
  constraint forbids a hypothesis from being public, and `handle_new_user` never
  assigns one. The public page still shows only the live tier, whose fees appear
  only if published.
- **D6 · Founding scarcity is stated, never counted down.** `/membership` shows
  the configured capacity ("limited to 25 numbered members in Miami"), never a
  live "n remaining" figure that could be staged.
- **D7 · Invitations send nothing.** Issuing an invitation creates the record
  and shows the private link once to the staff member. Delivery stays a human
  act until an approved, consented sending integration exists.
- **D9 · Partners have doors, not tables.** Every partner read and write is a
  SECURITY DEFINER function returning named columns. Table RLS stays
  staff-only, so a policy mistake cannot widen partner access. A DB test
  asserts a partner session reads zero rows from providers, requests, member
  profiles, engagements, documents, memberships and provider users.
- **D10 · A pipeline stage is a claim with evidence.** The database refuses a
  stage the record cannot support. A note is not evidence of contact.
- **D11 · AI drafts are proposals with sources.** Partner drafts use Claude
  when configured (structured output limited to supplied facts), else a
  deterministic template. Either way the facts used are stored with the
  draft. Drafts containing banned brand words are discarded. Nothing is sent.
- **D8 · Verification reveals no identity.** `verify_credential` returns only
  whether a serial is current, a designation and the year membership began. It
  returns no name, number or contact detail.
