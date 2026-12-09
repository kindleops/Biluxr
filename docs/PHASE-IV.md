# Phase IV — commercial activation: report

Prepared 2026-12-09. This answers the twenty deliverables of the Phase IV brief
(§23). The short version is in section 20: what the founder must do, in order,
to reach the first signed partner and the first paying member.

**What is true today.** Biluxr has no signed partner, no paying member, no
production deployment and no sent outreach. Nothing in this phase changed that,
because each of those steps needs the founder's authorization. Everything that
could be built or prepared without that authorization is done. Outreach drafts,
application packages, proposals, offers and budgets are prepared, not
submitted. Every figure from outside comes from `research/phase4/` with its
source.

---

## 1. Reconciled production readiness assessment

| Area                     | State                                                                                                    | Evidence                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Application              | Built and tested. Demo mode is refused in production.                                                    | `npm run verify`, `npm run test:db`, `npm run test:e2e`  |
| Database                 | 16 migrations, row-level security on every table, rules enforced in SQL                                  | `tests/db/*.test.mjs` (144 tests)                        |
| Production database      | **Not provisioned.** The only Supabase project on the connected account is unrelated.                    | §01 audit                                                |
| Production hosting       | **Not provisioned.** No Vercel project exists.                                                           | §01 audit                                                |
| Payments                 | Hosted checkout and a signed webhook in test mode. Live mode is refused until the founder authorizes it. | `src/lib/payments/stripe.ts`, `tests/db/phase4.test.mjs` |
| Email                    | **Not configured**: no sender domain                                                                     | Activation Desk `email-delivery`                         |
| AI                       | Works when a key is set. A monthly cap fails closed; without a key, staff work by hand.                  | `src/lib/ai/service.ts`                                  |
| Legal and regulatory     | **Not started**: no entity, Seller of Travel registration, agreement or insurance                        | Activation Desk, "Legal and compliance" group            |
| Commercial relationships | 65 individual drafts prepared; **none sent**                                                             | `/command/partnerships/outreach/batches`                 |

At 222ec08 the test counts were 140 unit and 119 DB, as the brief stated. They
are now 154 unit, 144 DB and 134 end-to-end.

## 2. Commercial critical path

The path to the first paying member runs through the law, not the software:

1. **Founder decisions** (no cost): the brand mark, the founding offer and the launch scope.
2. **Entity → bank → counsel.** Counsel settles the Seller of Travel position, the
   aviation disclosure and the membership agreement.
3. **Seller of Travel registration and bond**, then insurance.
4. **Production stack**: database, hosting, email, payments in test mode, then
   `npm run preflight`.
5. **Authorize live payments** only once the bank, agreement, registration,
   payment test and offer are done. The database refuses live charges until
   then.
6. **Sales**: approve the sales kit and invite the first prospects. The
   developer buyer-membership route (referral ranks 1–4) can fill several seats
   at once.

The path to the first signed partner runs in parallel. Approve a sender, then
authorize the distribution and foundational batches. Then counsel reviews the
host-agency contract, which unlocks hotels and most benefits.

## 3. Ranked hospitality distribution recommendation

From `research/phase4/hospitality-distribution.md`: weighted scores out of
100, with every term sourced.

1. **Fora: 73.** $299 a year, no minimums, the supplier is the merchant,
   cancel at any time. Virtuoso, Four Seasons Preferred Partner and Rosewood
   amenities.
2. **Departure Lounge: 65.** Its luxury programmes are strongest; its fees are
   higher and published.
3. **Gifted Travel Network: 62.** 23 hotel programmes and Virtuoso.
4. Nexion: 57. 5. Travel Edge: 55.

Recommendation: open intake conversations with Fora and Departure Lounge in
parallel, and sign nothing until member ownership, use of the Biluxr name, use
of Biluxr's own platform and day-one amenity access are settled. The
foundational package for hotels (section 4) was written for GTN before this
re-ranking. It stays as the backup. Florida Seller of Travel registration is
likely needed on every route.

## 4. Five foundational partnership application packages

`research/phase4/foundational-partners.md` and `foundational-drafts.json`.
Each category has a primary, a secondary and a backup.

| Category       | Primary                   | Secondary        | Backup                 |
| -------------- | ------------------------- | ---------------- | ---------------------- |
| Hotels (route) | Gifted Travel Network     | Fora             | OutsideAgents          |
| Aviation       | Linear Air Travel Partner | Wheels Up agency | Air Charter Service    |
| Villas         | Le Collectionist          | Rental Escapes   | The Thinking Traveller |
| Transport      | Carey Travel Partners     | Blacklane agency | Aventura Limo          |
| Experiences    | F1 Experiences reseller   | Context Travel   | Global DMC Partners    |

All five are prepared, not submitted. Applications that accept terms or fees
appear on the Activation Desk as needing authorization.

## 5. Twenty-five personalized direct-provider proposals

`research/phase4/provider-drafts.json` and `provider-selection.md`. 32
records were re-validated, and weak or unverifiable ones were excluded with
reasons. Each draft is written for its organization, with the decision-maker's
role, the proposed structure and benefits, negotiation objectives,
qualification questions, evidence links and risks.

## 6. Thirty personalized referral relationship proposals

`research/phase4/referral-drafts.json` and `referral-selection.md`. The
buyer-membership model with waterfront and branded developments ranks first
(Related Group, Cipriani Residences, Four Seasons Coconut Grove, Pier
Sixty-Six). Real estate licensees, financial advisers and medical practices
get unpaid, consent-based introductions only, and counsel reviews any
compensation. The sales kit is `research/phase4/membership-sales-kit.md`.

## 7. Supplier integration activation register

`research/phase4/integration-register.md`.

| Supplier      | Access                                                                 | First step                                         |
| ------------- | ---------------------------------------------------------------------- | -------------------------------------------------- |
| Blacklane     | Agency portal; registering accepts terms; 10% commission               | **First**: open the agency account (authorization) |
| Hotelbeds     | Self-serve evaluation key (50 requests a day); terms under Spanish law | After counsel advises on merchant of record        |
| Viator        | Self-serve basic key; 8% affiliate                                     | Optional; sale completes on viator.com             |
| OpenTable     | Contract required; policy bars use "on behalf of third parties"        | Not pursued                                        |
| Expedia Rapid | Partner approval                                                       | Later                                              |
| RateHawk      | Signed agreement before API use                                        | Later                                              |
| Avi-Go        | Setup fee plus subscription                                            | Not until aviation volume exists                   |
| Avinode       | $740–$2,119 a month plus KYB; not eligible pre-launch                  | Deferred (see `aviation-model.md`)                 |

No adapter calls a live supplier. Each one stays an honest "not connected"
boundary until access legitimately exists.

## 8. Founding membership offer scenarios

On `/command/economics` and in `src/lib/economics/launch.ts`. These are
proposals for the founder's decision, not published.

| Offer                     | Annual fee | Initiation | Seats | Service hours / yr |
| ------------------------- | ---------- | ---------- | ----- | ------------------ |
| Founding Membership       | $15,000    | none       | 20    | 40                 |
| Biluxr Black (founding)   | $60,000    | none       | 4     | 110                |
| Biluxr Private (founding) | $180,000   | none       | 1     | 300                |

Each offer lists what it does not include. No partner benefit is promised
before it is confirmed in writing, the card is not a payment card, and Biluxr
does not operate aircraft.

## 9. Commercial launch budget

First-year cash cost. Every line cites a row in `research/phase4/launch-costs.json`.

| Scenario    | First-year cost | Shape                                                                  |
| ----------- | --------------- | ---------------------------------------------------------------------- |
| Lean        | about $10,300   | Founder serves the first members (founder time unpaid and not counted) |
| Moderate    | about $104,500  | One experienced lifestyle manager                                      |
| Accelerated | about $341,500  | Two lifestyle managers and a coordinator, more events, CLIA            |

Not priced, and listed on the page: the City of Miami business tax receipt and
aviation broker insurance. The $25,000 Seller of Travel bond is security, not
spend. Only its premium counts.

## 10. Break-even analysis

The headline assumes every member takes the lowest offer, so one large seat
does not carry the plan. Supplier commission is excluded because no agreement
exists.

| Scenario    | Members to break even (all Founding) | On the cohort mix | Fee −25% → +25% |
| ----------- | ------------------------------------ | ----------------- | --------------- |
| Lean        | 1                                    | 1                 | 1 → 1           |
| Moderate    | 8                                    | 4                 | 10 → 6          |
| Accelerated | 24 of 25 seats                       | 13                | 31 → 19         |

The page also shows a capacity check, comparing service hours needed with
staff hours available. It keeps three numbers apart. Cash collected comes from
live payments only and is $0. Revenue recognized is a fee earned over its term.
The annualized run rate is a model. Twenty-five Founding members signing one
every two weeks would collect $375,000 in cash in year one but recognize less
than that as revenue.

## 11. AI concierge activation status

- The default model is `claude-opus-5-5`. It is overridable, and an unknown id
  blocks the preflight.
- Every call checks the monthly cap first (`ai_monthly_budget_usd`, $50 by
  default). The cap fails closed when the budget cannot be read. A refused call
  is recorded and staff continue by hand.
- Every answered call records tokens and cost at the answering model's list
  price, including a server-side refusal fallback.
- Spend is shown on the Activation Desk.
- AI output is a proposal: suggestions are stored as proposed events, and
  availability is shown as confirmed only when a supplier confirmation
  supports it (`availability_class = verified` is set by the database on
  confirmation).
- **Not active in any real environment**: no key is configured (Activation
  Desk `ai-key`).

## 12. AGNTEI workforce activation readiness

`docs/AGENT-WORKFORCE.md` defines a lean organization of seven roles. Two roles
have tools (read and propose), and five are defined but tool-less. **No agent
is enabled.** `agents_enabled` is false, no token has been issued, and the
preflight blocks `BILUXR_AGENT_API=true`. Authentication, refusal, audit and
revocation are tested on every DB run (`tests/db/agents.test.mjs`).

## 13. Prepared commercial outreach queue

Under `/command/partnerships/outreach/batches`:

| Set                    | Drafts | Queue        |
| ---------------------- | ------ | ------------ |
| Hotel distribution     | 5      | distribution |
| Foundational partners  | 5      | distribution |
| Priority providers     | 25     | provider     |
| Referral relationships | 30     | referral     |

Importing a set creates drafts only. Each message shows its recipient,
organization, message, objective, research, follow-up plan, owner, sender and
compliance checks. Messages are approved one by one, then the founder
authorizes the batch with a note. The database refuses "sent" without that
authorization, refuses unresolved placeholders, and requires an opt-out line.
All 65 drafts pass every blocker except the sender, which is filled when one is
assigned. The postal address check is a reminder for the founder.

## 14. Production deployment checklist

`npm run preflight` (`scripts/preflight.mjs`) is read-only. It checks the
environment, demo mode, https origin, Supabase keys, Stripe key mode and
webhook secret, AI model id and the agent switch. It also checks that no
Supabase code imports demo fixtures, lists the migrations, and warns never to
run `seed.sql` in production. On this unconfigured environment it reports 5
blockers.

Credentials needed: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `BILUXR_ENV=production`,
`BILUXR_ANALYTICS_SALT`, `STRIPE_SECRET_KEY` (test), `STRIPE_WEBHOOK_SECRET`,
`ANTHROPIC_API_KEY` (optional). See `.env.example`.

## 15. Complete operational rehearsal results

`docs/REHEARSAL.md` and `tests/db/rehearsal.test.mjs`: **simulated**, and it
passes. One founding member goes through the founding designation, a
test-mode invoice paid by a simulated processor event, a request, and a plan
with villa, flight and car. Then come quote expiry, the operator check, a
changed arrival time, unavailable accommodation, an operator cancellation and
alternative transport. It ends with a one-time partner code check. Test money
never appears as cash collected.

## 16. Security review

A self-review of what this phase added. It is not an external audit or a
certification.

- **Member codes.** A random 10-hex-digit code with only its SHA-256 stored. It
  lasts 10 minutes, a member can hold at most 3 live codes, and each works
  once. Partners are limited to 30 attempts an hour in the database, with an
  extra per-instance limit in the app. An unknown code returns only "not
  recognised". The partner learns the designation, member-since
  date and benefit. The name is shared only as a first name and last initial,
  and only if the member agrees. The code is not a payment instrument, and the
  public serial check now says a serial is not proof of identity.
- **Payments.** Members pay on Stripe's hosted page, so Biluxr never handles
  card data. The webhook checks Stripe's signature with a 300-second window. It
  is idempotent per event, and it confirms only when the amount and currency
  match. Only the service role can apply payment events. A card invoice can be
  marked paid only from that trusted context, and a bank transfer only by an
  administrator with a reference. Live keys are refused unless the environment
  is production and live payments are authorized in the database.
- **Outreach.** Sending needs founder authorization in the database, not in the
  screen.
- **AI.** A spend cap that fails closed. Agents cannot reach financial records.
- **Known gaps.** The app-level rate limits are per instance, so on serverless
  hosting the database limits are the ones that hold. No external penetration
  test has been done. Production keys, backups and monitoring do not exist yet.

## 17. Founder Activation Desk

`/command/activation`. It has 33 items in five groups. Each item says what is
required, why, the next action, its cost, owner and dependencies, whether it
blocks launch and whether it needs authorization. Status changes only when the
founder records it, "done" needs evidence, and history is kept. The desk shows
the next actions you can start now, environment signals and AI spend.

## 18. Updated tests and evidence

| Suite      | Count | New in Phase IV                                                                                                                                                                                        |
| ---------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit       | 154   | Compliance, prepared drafts, activation order and cycles, Stripe signature/mode/checkout, AI pricing, launch economics, brand candidates                                                               |
| Database   | 144   | Batches and authorization, Activation Desk, member codes, payments and the webhook, quote expiry, operator checks, benefit evidence, AI ledger, rehearsal                                              |
| End-to-end | 134   | Activation and economics, a batch from import through second-person approval and founder authorization, member code → partner check, studio, and the new pages in the accessibility and overflow sweep |

## 19. Remaining external blockers

Nothing below can be done in code:

- Legal entity, EIN and business bank account.
- Counsel: Seller of Travel position, aviation disclosure, membership agreement, referral compensation.
- Florida Seller of Travel registration and bond. Insurance quotes.
- A host agency accepted, then the first evidenced member benefit.
- Production Supabase and Vercel projects, the domain, and email sending.
- Stripe account and test keys, then the live authorization.
- An approved sender identity and mailing address.
- The founder's decisions on brand mark, founding offer and launch scope.

### South Florida category readiness

No category is ready for a paying member today. This table states what each is
waiting on, not how far along it is.

| Category         | Route                          | Waiting on                                                 |
| ---------------- | ------------------------------ | ---------------------------------------------------------- |
| Transport        | Blacklane agency account       | Entity, then opening the account (accepts terms)           |
| Aviation         | Linear Air referral, disclosed | Counsel on disclosure wording; application                 |
| Hotels           | Fora / Departure Lounge host   | Intake answers, counsel review, signing                    |
| Villas           | Le Collectionist               | Batch authorization, then a conversation                   |
| Experiences      | F1 Experiences reseller        | Batch authorization                                        |
| Dining           | Direct relationships only      | OpenTable's terms bar third-party booking; provider batch  |
| Yachts, wellness | None selected                  | Out of the first launch scope unless the founder adds them |

## 20. Exact sequence of founder actions

Generated from the Activation Desk's dependency graph (`founderSequence()` in
`src/lib/launch/activation.ts`). Launch blockers come first at each step.
**(A)** means it needs your explicit authorization, because it accepts terms,
pays a fee, sends messages or charges money.

**To the first paying member**

1. Choose the brand mark: three finalists, none approved, Opening included (`/studio/identity`).
2. Approve the founding offer (`/command/economics`).
3. Confirm the South Florida launch scope (the table above).
4. Choose the hotel distribution route: send the prepared questions to Fora and Departure Lounge. **(A)** to join.
5. Form the operating company (Sunbiz), then get the EIN (free).
6. Open the business bank account.
7. Engage counsel with the questions in `aviation-model.md` and the agreement outline.
8. Register as a Florida Seller of Travel and post the bond. **(A)**: $300 a year, with a bond premium of about $250–$500.
9. Have counsel finalise the membership agreement, terms and privacy policy.
10. Get insurance quotes from two brokers.
11. Accept a host agency after counsel's review. **(A)**
12. Create the production database and apply the migrations.
13. Add the server credentials to hosting.
14. Create production hosting and the domain, then run `npm run preflight` until it shows 0 blockers.
15. Configure email delivery.
16. Connect Stripe in test mode and pay one test invoice.
17. Authorize live payments. **(A)** The database refuses until 6, 8, 9, 16 and 2 are done.
18. Approve the sales kit.
19. Review the rehearsal (`docs/REHEARSAL.md`).
20. Invite the first founding prospects (`/command/membership`).
21. Issue the first invoice. The first paying member is recorded when Stripe confirms payment.

**To the first signed partner, in parallel from step 5**

22. Approve the sender identity and mailing address (`/command/partnerships/outreach`).
23. Import and authorize the distribution and foundational batches. **(A)** Each batch is authorized separately, with a note.
24. Open the Blacklane agency account. **(A)** This is the fastest working supplier.
25. Apply to Linear Air's partner programme after counsel approves the disclosure. **(A)**
26. Authorize the provider batch in groups of five, and the referral batch once the offer is approved and counsel has reviewed compensation. **(A)**
27. Record the first member benefit once a partner confirms it in writing. The database refuses it without evidence.
28. Set the AI key and cap whenever convenient (optional).

Success from here is measured in signed relationships, evidenced benefits,
paying members, fulfilled requests and cash collected, and the product now
records each one only when it happens.
