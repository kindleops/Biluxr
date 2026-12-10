# Phase V: commercial activation report

Prepared 2026-12-10. This is the founder's report for Phase V. The detailed working papers are in
`research/phase5/`, `docs/PRODUCTION.md` and `docs/AGENT-WORKFORCE.md`.

**Status of every external action today: prepared.** Nothing has been authorized, submitted,
accepted or made operational. No message was sent and no application was filed. No terms were
accepted, nothing was purchased and no money moved. No membership was offered or sold. Biluxr
has no members, no supplier agreement and no signed partner. Passing tests show that the
software behaves as specified. They do not show that Biluxr is ready to launch.

Status vocabulary used below:

- **Prepared**: the draft, package or code exists in the repository.
- **Authorized**: the founder has approved it on the Activation Desk.
- **Submitted**: it has actually been sent or filed.
- **Accepted**: the counterparty has said yes in writing.
- **Operational**: it is in use, with evidence.

---

## 1. Founder decisions, in order

Each decision has a recommendation and the place where it is recorded.

| #   | Decision                                                    | Recommendation                                                                                                                                                                                      | Cost                  | Where                              |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | ---------------------------------- |
| 1   | Authorize batch one, the **informational** set (31 records) | Yes. Every record is an information request or introduction: no terms, fees or filings. Each message needs a second reviewer first                                                                  | $0                    | Activation Desk → batch items      |
| 2   | Engage counsel on the legal package (§9)                    | Yes, before forming the entity. Florida Seller of Travel and Part 295 decide the structure                                                                                                          | ~$5,590 (budget line) | `research/phase5/legal-review.md`  |
| 3   | Formation state and owner (Luxor International or not)      | Counsel's answer to E1–E2. Do not assume Florida                                                                                                                                                    | $70–$225 + agent      | Activation Desk → `entity`         |
| 4   | Hotel distribution host                                     | **Fora**, but only after written answers to the 14 questions. GTN is the backup. Departure Lounge is third                                                                                          | $299 per advisor      | §3                                 |
| 5   | Florida Seller of Travel                                    | Plan for **full registration** ($300 plus a bond of up to $25k). The independent-agent filing is not available while Biluxr collects fees from members                                              | $800 (budget line)    | §9                                 |
| 6   | Open the production accounts                                | Supabase Pro, Vercel Pro, Resend free, Workspace Starter, Stripe **test mode**                                                                                                                      | ~$53/month            | `docs/PRODUCTION.md` §1            |
| 7   | Founding offer pricing                                      | Keep $15k / $60k / $180k as **hypotheses**. Test willingness to pay in founder conversations (§6) before any public price. At plan hours Founding is break-even only once founder time counts (§10) | —                     | Activation Desk → `founding-offer` |
| 8   | Blacklane agency account                                    | Yes, after the entity exists and counsel has read the arbitration clause                                                                                                                            | $0                    | §4                                 |
| 9   | Agents (AGNTEI)                                             | **Do not activate yet.** Activate the two read and propose identities only after production is live and reviewed                                                                                    | ≤ $150/month cap      | §11                                |
| 10  | Brand mark                                                  | Unresolved, and no longer blocking. The word mark is enough for outreach                                                                                                                            | —                     | —                                  |

---

## 2. Unresolved production blockers

`npm run preflight` reports **5 blockers**. All are missing configuration, and every remedy needs
the founder's own accounts.

| #   | Blocker                      | Remedy                                                                         |
| --- | ---------------------------- | ------------------------------------------------------------------------------ |
| 1   | `BILUXR_ENV` unset           | `production` in Vercel's Production env; `staging` in Preview                  |
| 2   | `NEXT_PUBLIC_SITE_URL` unset | `https://<domain>` once the domain is attached                                 |
| 3   | Supabase URL missing         | Create the production project and apply the 18 migrations (`supabase db push`) |
| 4   | Supabase anon key missing    | Copy it from Project Settings → API                                            |
| 5   | Service-role key missing     | Server-only env. It also powers the shared rate limits                         |

Needed before launch, but not preflight blockers:

- `BILUXR_ANALYTICS_SALT`.
- SPF, DKIM and DMARC on the domain.
- A Resend domain.
- Supabase daily backups confirmed, plus one restore drill.
- Uptime monitoring.
- Stripe test keys and webhook secret.

These steps, the hosting env table and staff access are in `docs/PRODUCTION.md`. The Activation
Desk tracks them as `hosting`, `database`, `email-auth`, `backups-monitoring` and `stripe-test`.

---

## 3. Hospitality distribution: ranked

The earlier recommendations (GTN in Phase III, Fora and Departure Lounge in Phase IV) are reconciled
in one matrix, weighted for commercial compatibility with a paid-membership company:

- brand and entity;
- fee permission;
- staff;
- AI and platform;
- data on exit;
- preferred programmes;
- cost;
- minimums;
- Florida Seller of Travel;
- speed.

| Rank | Host             | Score /100 | Why                                                                                                                                                                            |
| ---- | ---------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1    | Fora             | 70         | Publishes yes to an LLC brand ("A Fora Travel Agency"), client fees with no Fora share, several accounts on one LLC, no minimums and leaving at any time. $299 per advisor     |
| 2    | GTN              | 49         | 23 preferred programmes plus Virtuoso; Florida ST39093 published; the Travel MBA fits advisors under $200k. Its gaps are _unpublished_ rather than conflicting                 |
| 3    | Departure Lounge | 50         | Scores one point above GTN, but its conflicts are _published_: a $250–500k first-year expectation, quarterly admin charges, host-owned leads. Ranked below GTN for that reason |

Fora gives permission for an independent advisor brand only. It publishes **no** permission to
automate or redistribute its inventory, rates or partner content. Until Fora answers in writing:

- booking stays manual in the Fora Portal;
- no Fora or Virtuoso content enters the Biluxr app.

**Switch to GTN if:**

- Fora says no to Biluxr contracting under its own brand;
- Fora says no to annual membership fees;
- Fora says no to member ownership or portability;
- Fora requires its $3M Agencies route for more than one advisor.

Details: `research/phase5/hospitality-decision.md`.

### Fora compatibility questions (in the rank-1 inquiry)

1. Can the Biluxr entity, not an advisor's linked LLC, contract and lead with its own brand?
2. May Biluxr charge an annual membership fee that covers non-travel services?
3. Several staff accounts under one entity, with oversight, below the $3M Agencies threshold?
4. A written policy on AI-assisted research and itinerary preparation?
5. Can Biluxr's own application be used alongside the Portal (manual entry only)?
6. Any API or data access? (Assumed none.)
7. Does "the relationship remains with you" mean the entity or the individual advisor?
8. Rights to use supplier and partner content in Biluxr materials?
9. Day-one access to preferred programmes at the Certified tier?
10. Florida Seller of Travel: Fora's registration number, and whether Biluxr needs its own?
11. Is E&O coverage kept if the Biluxr brand leads?
12. Commission tiers and payout timing (two published inconsistencies)?
13. Notice period, non-solicit, trailing commission, member portability on exit?
14. Any route to a deeper commercial relationship below $3M?

Status: **prepared**. Route: joinus@foratravel.com (batch one, supplier rank 1).

---

## 4. Blacklane activation requirements

Source: `research/phase5/blacklane.md`, verified from Blacklane's own pages and form code on
2026-12-10.

- **Route:** the travel-agency registration form at
  https://www.blacklane.com/en/business/register/?type=travel-agency. The chauffeur operator
  programme is **not** used, because Biluxr operates no vehicles.
- **No IATA, ARC or CLIA number is needed.** Leave the field blank, and never enter a host's
  number.
- **Requires:**
  - the entity's legal name and business address;
  - a live website;
  - an admin with authority to bind the entity;
  - a role mailbox on Biluxr's domain;
  - "0–10 rides a month";
  - after approval, a bank account in the entity's name and a card or invoicing request.
- **Terms:** accepted by checkbox (global T&Cs and US Guest Terms). They include member
  arbitration and German-law wording, so counsel reviews them first (questions B1–B5).
- **Economics:** 10% commission, paid within 30 days of the monthly invoice. Approval takes 1–3
  business days. Miami is covered.
- **Standard account vs strategic partnership:** the standard account is a manual web portal with
  Blacklane-branded passenger messages, and it is enough for the first members. An API, white
  label or higher commission needs a written agreement and volume. The batch-one inquiry asks
  only for thresholds.

Status:

- Inquiry (batch one, supplier rank 4): **prepared**.
- Account registration: **prepared**, a separate commitment that waits for the entity, counsel
  and the founder's authorization.

---

## 5. Aviation partnership shortlist

| Rank | Partner                           | Contracts with member | Takes payment | Verifies operator                            | Cancellations     | Terms                                      |
| ---- | --------------------------------- | --------------------- | ------------- | -------------------------------------------- | ----------------- | ------------------------------------------ |
| 1    | Linear Air (Travel Partner)       | Linear                | Linear        | Linear (AOC, D085, B050, insurance per trip) | Linear's terms    | 5–8% commission; no fees published         |
| 2    | Wheels Up (Delta Pro agency)      | Wheels Up             | Wheels Up     | Wheels Up (own Part 135, or as agent)        | Wheels Up's terms | No upfront fees; agent incentives          |
| 3    | Air Charter Service, Hollywood FL | ACS                   | ACS           | ACS (not the operator)                       | ACS's terms       | Compensation unpublished; empty-leg alerts |

Biluxr stays a **disclosed referral partner**: it never sets the price, takes the charter payment
or holds itself out as providing air transportation. It becomes an air charter broker under 14 CFR
Part 295 if it does any of the following:

- solicits in its own name as the seller;
- marks up or packages the flight;
- collects the charter funds;
- negotiates with operators on the member's behalf.

There are 12 questions for counsel in `research/phase5/aviation-shortlist.md`. No aviation data
subscription is needed: Avinode was rejected at $740–2,119 a month.

Status: three inquiries (supplier ranks 5–7) **prepared**.

---

## 6. Direct partners and referral relationships

All 20 are in batch one, with verified routes, personalized messages and follow-ups. Each message
states Biluxr's stage plainly: pre-launch, no members, no signed partners.

**Ten direct providers** (`batch-one-providers.json`):

1. The Setai
2. Acqualina
3. The Boca Raton
4. Faena
5. Pier Sixty-Six
6. The Breakers
7. Villazzo
8. Groot Hospitality
9. Bastion Collection
10. Tropic Ocean Airways

**Ten referral relationships** (`batch-one-referrals.json`):

1. Related Group
2. Cipriani Residences
3. Four Seasons Coconut Grove
4. ONE Sotheby's
5. Bessemer Trust
6. Northrop & Johnson
7. Jet Linx
8. Chief of Staff Network
9. The Collection
10. The Bath Club

The founder-led sales process is in `research/phase5/founder-sales-process.md`. It runs from
introduction through qualification, consultation, current spending, pain points, demonstration,
membership presentation, objections and willingness to pay, to private invitation. An expression of
interest is recorded as interest, never as a membership.

---

## 7. Prepared outreach batch (batch one)

| Set                    | Records | Contents                                                                                                                                                    |
| ---------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supplier inquiries     | 11      | Fora, GTN, Departure Lounge, Blacklane, Linear Air, Wheels Up, Air Charter Service, Le Collectionist, Villas of Distinction, F1 Experiences, Context Travel |
| Direct providers       | 10      | §6                                                                                                                                                          |
| Referral introductions | 10      | §6                                                                                                                                                          |

Each record holds:

- the verified recipient and its source URL;
- the objective and evidence;
- `track: informational` and `financial_commitment: None`;
- the follow-up days.

They import from Command → Partnerships → Outreach. The database refuses "sent" until a second
person has approved the message and the founder has authorized the batch.

**Commitments kept separate.** Each needs its own authorization on the Activation Desk:

- Fora application;
- Blacklane terms;
- Linear Travel Partner Agreement;
- FDACS registration;
- entity formation;
- paid accounts.

Status: 31 messages **prepared**, 0 authorized, 0 submitted.

---

## 8. Coverage per category

| Category    | Distribution relationship                       | Manual fulfilment meanwhile                                    |
| ----------- | ----------------------------------------------- | -------------------------------------------------------------- |
| Hotels      | Fora (backup GTN)                               | Book direct at published rates; no preferred benefits promised |
| Aviation    | Linear Air                                      | Referral to Wheels Up or ACS; no fee taken on the flight       |
| Villas      | Le Collectionist (Villas of Distinction second) | Direct owner or manager booking, disclosed                     |
| Chauffeur   | Blacklane agency account                        | Local licensed car service paid directly by the member         |
| Experiences | F1 Experiences, Context Travel                  | Direct venue booking                                           |

Activation checklists per provider are in each research file.

---

## 9. Legal review package

`research/phase5/legal-review.md` holds the package. It does **not** constitute legal clearance.

**Entity layers.** Each layer is a separate filing, in this order:

1. Formation state (Florida or Delaware; Luxor International's role is unknown).
2. Foreign qualification in Florida, if formed elsewhere.
3. FDACS travel registration.
4. Miami-Dade and City of Miami business tax receipts. Both require the FDACS certificate first.

**Seller of Travel reconciliation:**

- 559.927(11) covers any entity "offering membership in a travel club or travel services for an
  advance fee".
- The independent-agent filing under 559.927(5) and 559.928(3) ($50) is barred from taking any
  fee or consideration directly from the purchaser.
- So **full registration** is likely required for Biluxr ($300 a year plus a bond of up to $25k).
  Individual advisors who take nothing from members may still file as independent agents.
- Undated travel entitlements in a tier could make the membership a "vacation certificate". That
  brings a $50k bond and 30-day cancellation rights. Avoid that design until counsel answers.

**Counsel questions** are grouped by topic:

- entity (E1–E4);
- Seller of Travel;
- independent advisors;
- host E&O;
- membership fees;
- Part 295;
- yacht referrals;
- insurance;
- merchant of record;
- FDUTPA;
- auto-renewal (FTC click-to-cancel was vacated, so check the 2026 ANPRM and state law);
- refunds;
- international suppliers;
- data protection (FDBR, and CCPA thresholds).

Status: **prepared**. Counsel is not yet engaged.

---

## 10. Corrected launch budget

Phase IV's lean break-even of **one member** counted no founder time and assumed 40 service hours
a member. Phase V corrects both (`src/lib/economics/corrected.ts`, shown on Command → Economics).

**Minimum cash budget, year one: about $12,150.** It covers:

- hosting and database;
- domain and email;
- Seller of Travel registration and bond;
- formation and local receipts;
- E&O and general liability;
- a counsel scope;
- the AI cap;
- a host fee.

No commission is counted: none exists without an agreement.

**Founder time, imputed: $86,900.** That is 900 service hours plus 1,100 commercial hours.

| Break-even                      | Plan hours | High hours |
| ------------------------------- | ---------- | ---------- |
| Cash only                       | 1 member   | 1 member   |
| Economic (founder time counted) | 11 members | 15 members |
| Founder capacity alone          | 11 members | 7 members  |
| Capacity with one concierge     | 19 members | —          |

Service hours per member (low / plan / high):

| Tier     | Low | Plan | High |
| -------- | --- | ---- | ---- |
| Founding | 40  | 80   | 120  |
| Black    | 150 | 220  | 320  |
| Private  | 450 | 650  | 900  |

Fulfilment costs are $600, $2,500 and $6,000 a member. A 5% service-recovery reserve is held, and
card fees apply to a 25% card share.

If hours run high, capacity binds before the economics work. The first hire is a concierge, not
marketing. Cash collected is shown separately from revenue recognized over the term, so a $15k
upfront payment is not $15k of revenue in month one.

---

## 11. AGNTEI activation package

The package is in `docs/AGENT-WORKFORCE.md` (Phase V section).

**Roles.** There are seven: CEO, Head of Partnerships, Hospitality & Residences, Aviation &
Mobility, Membership Acquisition, Concierge Operations, Compliance & Quality. Only two
identities are proposed:

- `ceo-brief`: read access (summary and outreach status), 20 calls an hour;
- `partnerships`: propose access, 60 calls an hour.

The other five roles stay human-run until there is volume.

**Pathway.** Three locks must all be open:

1. The `BILUXR_AGENT_API` deploy flag. Preflight now refuses it without a dated founder
   authorization.
2. The `agents_enabled` database setting.
3. A scoped, hashed, revocable token per agent.

**Agent limits:**

- Agents can propose; they cannot send, approve, pay or read member records.
- Every call is audited.
- Spending is capped at $25 per agent and $150 in total on the AGNTEI side.

Escalation, communication restrictions and metrics are specified in the same document.

Status: **prepared**, not activated.

---

## 12. Security corrections (made and tested in this phase)

| Gap found                                                                        | Correction                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rate limits were per server instance, so they could be bypassed across instances | Shared fixed-window limiter in Postgres (`rate_limit_take`, service role only, hashed keys), falling back to the local limiter. It covers sign-in, applications, contact, credential issue and verify, agent API, Stripe webhook, checkout, request creation and invitation pages |
| Concurrent AI requests could exceed the monthly cap                              | Atomic reservation under an advisory lock: reserve the worst case, then settle once. A test fires 10 concurrent requests against a cap that fits 3, and exactly 3 are granted                                                                                                     |
| Members could write their own AI ledger rows                                     | `record_ai_usage` revoked from members                                                                                                                                                                                                                                            |
| `BILUXR_AGENT_API` was never checked by the agent route                          | The route returns 404 unless the flag is set. Preflight requires a dated authorization                                                                                                                                                                                            |
| Concurrent agent calls could exceed an agent's hourly limit                      | A per-agent advisory lock. A test fires 8 concurrent calls against a limit of 3, and exactly 3 pass                                                                                                                                                                               |
| Checkout, request creation and invitation codes were unthrottled                 | New limits: 10 per 10 min, 20 per hour and 30 per 10 min                                                                                                                                                                                                                          |

Tests: 166 unit, 153 database and 136 end-to-end, all passing.

**No independent penetration test has occurred.** These still need external review before real
member data:

- auth flows;
- RLS policies;
- agent token storage on the AGNTEI side;
- Stripe webhook handling;
- the Supabase project configuration.

---

## 13. Remaining credentials

None of these exist yet. Each is entered by the founder, never into chat or the repository.

- Vercel: project, domain, env vars.
- Supabase production: URL, anon key, service-role key, database password.
- `BILUXR_ANALYTICS_SALT`.
- Resend API key and domain records.
- Stripe test secret key and webhook signing secret. Live keys come later and need separate
  authorization.
- Anthropic API key (optional).
- Agent tokens. These are minted on the Command → Agents page only after activation is authorized.

---

## 14. Exact links and founder actions

1. **Activation Desk:** `/command/activation`. It answers the 10 questions and records each
   authorization with a note.
2. **Batch one:** `/command/partnerships/outreach`. Import the three "Batch one" sets, review
   each message, then authorize.
3. **Counsel:** send `research/phase5/legal-review.md` and `research/phase5/aviation-shortlist.md`
   (counsel section).
4. **Production:** follow `docs/PRODUCTION.md` from §1. Run `npm run preflight` until it shows 0
   blockers.
5. **Supplier routes, after the entity exists:**
   - Blacklane: https://www.blacklane.com/en/business/register/?type=travel-agency
   - Fora: application only after written answers.
   - Linear Air: the Travel Partner form.
   - Wheels Up: agency@wheelsup.com
6. **FDACS registration:** https://www.fdacs.gov/Business-Services/Sellers-of-Travel, after
   counsel confirms the pathway.
7. **Economics:** `/command/economics`. The corrected model sits below the Phase IV scenarios.

| External action                            | Prepared   | Authorized | Submitted | Accepted | Operational |
| ------------------------------------------ | ---------- | ---------- | --------- | -------- | ----------- |
| Batch one: 31 informational messages       | Yes        | No         | No        | No       | No          |
| Fora inquiry (14 questions)                | Yes        | No         | No        | No       | No          |
| Fora application                           | Package    | No         | No        | No       | No          |
| Blacklane agency account                   | Package    | No         | No        | No       | No          |
| Linear / Wheels Up / ACS                   | Yes        | No         | No        | No       | No          |
| Entity formation and foreign qualification | Questions  | No         | No        | No       | No          |
| FDACS Seller of Travel                     | Pathway    | No         | No        | No       | No          |
| Production hosting and database            | Runbook    | No         | No        | —        | No          |
| Stripe (test mode)                         | Runbook    | No         | No        | —        | No          |
| AGNTEI agents                              | Package    | No         | —         | —        | No          |
| Founding memberships                       | Hypothesis | No         | No        | No       | No          |
