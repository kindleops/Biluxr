# Phase VI: commercial execution report

Prepared 2026-12-11. The working papers are in `research/phase6/`, `docs/PRODUCTION.md` and
`docs/AGENT-WORKFORCE.md`. The founder's screens are:

- `/command/partnerships/review`: all 31 messages, in priority order.
- `/command/activation`: the decision sheet.
- `/command/economics`: labour and budget by gate.
- `/command/partnerships/distribution/fora`: the Fora reply evaluation.

**Status of every external action today: prepared.** Nothing has been authorized, submitted,
accepted or made operational. No message was sent and no application was filed. No terms were
accepted, nothing was purchased and no money moved. No account was created or upgraded, and no
entity was formed. Biluxr has no members, no supplier agreement and no signed partner. None of the
six commercial firsts has happened yet. Passing tests show that the software behaves as
specified; they do not show commercial readiness.

The status words mean the same as in Phase V. **Prepared**: the work exists in the repository.
**Authorized**: the founder recorded it on the Activation Desk. **Submitted**: it was actually
sent or filed. **Accepted**: the counterparty agreed in writing. **Operational**: it is in use,
with evidence.

---

## 1. Readiness

| Area             | State                                                                                                                                                                                               |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Software         | Tested and in demo mode. 200 unit, 161 database and 137 end-to-end tests pass. Production refuses demo data and `/studio`.                                                                          |
| Outreach         | 31 messages reviewed and prepared. None imported, approved, authorized or sent. **A second reviewer must be named first**: since this phase nobody approves their own drafts, the founder included. |
| Production       | Not deployed. Preflight: 5 blockers, all missing configuration that needs the founder's accounts.                                                                                                   |
| Legal            | No entity, registration, insurance or agreement. The framework and the counsel questions are ready.                                                                                                 |
| Service capacity | The founder alone can serve about 11 Founding members (planning hours). Black and Private cannot be sold: they need a 4- and 5-person rota first.                                                   |
| Agents           | Designed, not configured. Research-only work (L1–L2) can start in AGNTEI without production.                                                                                                        |

### Phase V blockers, reconciled

| Phase V item                                                                     | Class                                | Phase VI outcome                                                                   |
| -------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------------- |
| Authorize batch one                                                              | Founder authorization                | Still open. Now also needs the second reviewer (new desk item).                    |
| Engage counsel                                                                   | Founder authorization (spending)     | Open. The framework and question list are in `research/phase6/legal-framework.md`. |
| Entity and state (Luxor International or not)                                    | Legal advice                         | Open. Desk wording no longer presumes a Florida LLC.                               |
| Hotel distribution host                                                          | External commercial approval         | Open. Fora's answers are judged by the new evaluator; GTN is the alternative.      |
| Florida Seller of Travel                                                         | Legal advice                         | Open. Full registration stays the planning assumption.                             |
| Production accounts and preflight keys                                           | Credentials                          | Open. Existing accounts mapped (§10); none created.                                |
| Founding prices                                                                  | Founder authorization                | Open. Kept as internal hypotheses; the sales script no longer quotes $15,000.      |
| Blacklane account                                                                | External approval (after the entity) | Open.                                                                              |
| Agent activation                                                                 | Deferrable                           | Deferred. A research-only path exists.                                             |
| Brand mark                                                                       | Deferrable                           | Deferred. It does not block outreach.                                              |
| CAN-SPAM address, self-approval, limiter, AI ledger, Stripe ordering, follow-ups | Independently resolvable             | **Resolved and tested in this phase** (§11).                                       |

---

## 2. The 31 messages

Every message was re-read against the brief's ten points: recipient, relevance, current contact,
personalization, objective, accuracy, tone, follow-up, compliance and unsupported claims. The
voice is now that of a credible emerging institution:

- The stage is stated once, calmly: "We are preparing to open, by invitation, to a small founding
  group of households."
- Repeated disclaimers ("no partnerships", "cannot commit") were removed.
- The aviation disclaimer is one sentence.
- Every signature carries the sender's postal address, filled from the approved sender identity.
  Without an address nothing can be approved (database-enforced).

The review overlay is `research/phase6/batch-one-review.json`; each message lists its changes.
Automated checks run on the review page:

- recipient and source;
- contact verified within 30 days;
- written to this organization;
- stage stated once;
- composed, not needy;
- objective and follow-up plan present;
- opt-out line;
- address placeholder;
- banned words;
- unsupported claims;
- length.

All 31 clear every blocker. Three host-agency messages run long (283–341 words) because they ask
numbered questions the reply must answer.

| #   | Set      | Organization                    | Priority | Recipient                        | Words | Checks          | Follow-ups (days) | Status   |
| --- | -------- | ------------------------------- | -------- | -------------------------------- | ----- | --------------- | ----------------- | -------- |
| 1   | Supplier | Blacklane                       | 85       | business@blacklane.com           | 206   | Clear           | 7/14              | Prepared |
| 2   | Supplier | Fora                            | 83       | joinus@foratravel.com            | 341   | Confirm: length | 7/14              | Prepared |
| 3   | Supplier | Context Travel                  | 79       | sales@contexttravel.com          | 225   | Clear           | 7/14              | Prepared |
| 4   | Supplier | Linear Air                      | 75       | Hello@linearair.com              | 241   | Clear           | 7/14              | Prepared |
| 5   | Supplier | Le Collectionist                | 73       | form                             | 218   | Clear           | 7/14              | Prepared |
| 6   | Supplier | Villas of Distinction           | 73       | slassman@wth.com                 | 230   | Clear           | 7/14              | Prepared |
| 7   | Supplier | Gifted Travel Network           | 70       | joinus@giftedtravelnetwork.com   | 287   | Confirm: length | 7/14              | Prepared |
| 8   | Supplier | Departure Lounge                | 68       | info@departurelounge.com         | 283   | Confirm: length | 7/14              | Prepared |
| 9   | Supplier | F1 Experiences                  | 67       | Resellers@F1Experiences.com      | 224   | Clear           | 7/14              | Prepared |
| 10  | Supplier | Wheels Up                       | 65       | agency@wheelsup.com              | 227   | Clear           | 7/14              | Prepared |
| 11  | Supplier | Air Charter Service             | 62       | form                             | 211   | Clear           | 7/14              | Prepared |
| 12  | Provider | L'Atelier                       | 78       | events@thebastioncollection.com  | 194   | Clear           | 7/18              | Prepared |
| 13  | Provider | The Boca Raton                  | 77       | CSmith@thebocaraton.com          | 210   | Clear           | 7/18              | Prepared |
| 14  | Provider | Villazzo                        | 77       | villas@villazzo.com              | 189   | Clear           | 7/18              | Prepared |
| 15  | Provider | Groot Hospitality               | 75       | info@groothq.com                 | 177   | Clear           | 7/18              | Prepared |
| 16  | Provider | The Setai                       | 73       | sales@thesetaihotel.com          | 194   | Clear           | 7/18              | Prepared |
| 17  | Provider | The Breakers                    | 72       | info@thebreakers.com             | 210   | Clear           | 7/18              | Prepared |
| 18  | Provider | Acqualina                       | 68       | mauro.pinho@acqualina.com        | 206   | Clear           | 7/18              | Prepared |
| 19  | Provider | Tropic Ocean Airways            | 68       | marketing@flytropic.com          | 200   | Clear           | 7/18              | Prepared |
| 20  | Provider | Faena                           | 65       | events-miamibeach@faena.com      | 218   | Clear           | 7/18              | Prepared |
| 21  | Provider | Pier Sixty-Six                  | 65       | info@piersixtysixresort.com      | 206   | Clear           | 7/18              | Prepared |
| 22  | Referral | Chief of Staff Network          | 79       | form                             | 172   | Clear           | 10/28             | Prepared |
| 23  | Referral | The Bath Club                   | 77       | Membership@thebathclub.com       | 182   | Clear           | 10/24             | Prepared |
| 24  | Referral | Cipriani Residences             | 76       | info@ciprianiresidencesmiami.com | 224   | Clear           | 7/21              | Prepared |
| 25  | Referral | Four Seasons Private Residences | 76       | info@2699CoconutGrove.com        | 214   | Clear           | 7/21              | Prepared |
| 26  | Referral | The Collection                  | 72       | form                             | 197   | Clear           | 7/21              | Prepared |
| 27  | Referral | ONE Sotheby's                   | 70       | info@onesothebysrealty.com       | 200   | Clear           | 7/21              | Prepared |
| 28  | Referral | Related Group                   | 69       | CondominiumInfo@RelatedGroup.com | 228   | Clear           | 7/21              | Prepared |
| 29  | Referral | Northrop & Johnson              | 68       | form                             | 210   | Clear           | 7/21              | Prepared |
| 30  | Referral | Bessemer Trust                  | 64       | form                             | 185   | Clear           | 10/28             | Prepared |
| 31  | Referral | Jet Linx                        | 63       | bocaraton@jetlinx.com            | 215   | Clear           | 7/21              | Prepared |

Two recipients are events inboxes (L'Atelier, Faena) and may not reach leisure sales; their
priority already reflects that. Follow-ups are never covered by the batch authorization. Each one
needs a second person's approval and its own founder authorization, both enforced by the
database.

---

## 3. Top five supplier relationships

The priority score weights nine criteria:

| Criterion                | Weight |
| ------------------------ | ------ |
| Likelihood of response   | 15     |
| Speed to operation       | 15     |
| Member value             | 15     |
| Commercial compatibility | 15     |
| Initial cost             | 5      |
| Strategic leverage       | 10     |
| Regulatory simplicity    | 10     |
| Revenue                  | 5      |
| Reliability              | 10     |

Scores are judgements from the research; they are in `src/lib/outreach/priorities.ts`. The supplier
five are the best-scored option in each category a founding member uses first, in score order.
Dining is booked direct meanwhile.

| #   | Relationship (score) | Next action                                                                                                                              | Desired outcome                                                                         | Negotiate for                                                                                          | Alternative                                        | Follow-up  | Owner                                  |
| --- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------- | ---------- | -------------------------------------- |
| 1   | Blacklane (85)       | Send the inquiry. After counsel reads the arbitration clause and the entity exists, register the agency account (separate authorization) | Approved agency account; one internal test ride from Miami International to Miami Beach | Biluxr may add its own service fee; passengers receive no Blacklane marketing                          | A licensed Miami car service paid by the member    | Days 7, 14 | Founder; Compliance reviewer for terms |
| 2   | Fora (83)            | Send the 14 questions; classify every answer in the evaluator                                                                            | Written answers that permit the company brand, a membership fee and member ownership    | Contract in Biluxr's name; members stay on exit; several advisor accounts below the Agencies threshold | Gifted Travel Network; then Departure Lounge       | Days 7, 14 | Founder; Hospitality specialist        |
| 3   | Context Travel (79)  | Send the advisor question; open the account after the host decision                                                                      | A working advisor account for private guided days                                       | Commission on added car and boat services                                                              | Book at published prices for the member, disclosed | Days 7, 14 | Concierge Operations                   |
| 4   | Villazzo (77)        | Ask how Villazzo works with concierge partners                                                                                           | A written referral arrangement for Miami Beach villas, paid by the member direct        | Commission in writing; protection if a member later books direct; a named contact for short notice     | Villas of Distinction; Le Collectionist            | Days 7, 18 | Founder; Hospitality specialist        |
| 5   | Linear Air (75)      | Send the Travel Partner inquiry; take the Part 295 questions to aviation counsel before signing                                          | A Travel Partner Agreement in which Linear contracts with and is paid by the member     | Commission on cancellations converted to credit; approved wording                                      | Wheels Up; Air Charter Service                     | Days 7, 14 | Founder; Aviation specialist           |

The distribution targets named in the brief are all in batch one, under the same rules: minimal
fixed cost, manual fulfilment, no automation of supplier systems.

- Fora
- Blacklane
- Linear Air, Wheels Up, Air Charter Service
- Le Collectionist, Villas of Distinction
- F1 Experiences, Context Travel

### Fora reply evaluation

Each of the 14 answers is classified as one of:

- Compatible
- Compatible with restrictions
- Incompatible
- Unanswered
- Requires legal review
- Requires further negotiation

These five points decide the route. An incompatible answer on any of them moves the route to
**Gifted Travel Network**:

- 1, the contracting entity;
- 2, the membership fee;
- 3, staff accounts without the $3M Agencies programme;
- 7, member ownership;
- 13, portability.

If a deciding point is unanswered, the verdict waits; the follow-up needs its own authorization.
Legal and negotiation points go first. A "fits" verdict still leaves the application and the
$299 as separate authorizations. Brand permission is never read as permission to automate or
redistribute Fora's systems or content.

---

## 4. Top five referral relationships

The referral five are the top five by score.

| #   | Relationship (score)                 | Next action                                              | Desired outcome                                                          | Negotiate for                                                                        | Alternative                                          | Follow-up   | Owner                        |
| --- | ------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------- | ----------- | ---------------------------- |
| 1   | Chief of Staff Network (79)          | Submit the partnership form; offer the practical session | A scheduled session and a partnership conversation                       | No sales pitch in the session; any sponsorship is a separate spending authorization  | Local executive-assistant and family-office networks | Days 10, 28 | Founder; Membership & Growth |
| 2   | The Bath Club (77)                   | Send the note to the membership office                   | A quiet, reciprocal introduction arrangement                             | Biluxr never markets to club members; introductions only when a member asks          | Another Miami Beach club                             | Days 10, 24 | Founder                      |
| 3   | Cipriani Residences (76)             | Ask for the person who plans buyer move-in               | A conversation with the buyer-experience lead; a pilot for 2027 arrivals | A developer-funded founding membership; consent-based introductions; no referral fee | Four Seasons Private Residences; Related Group       | Days 7, 21  | Founder; Membership & Growth |
| 4   | Four Seasons Private Residences (76) | Request a short meeting at the sales gallery             | Sales team mentions Biluxr to owners at closing                          | Complement residence services, never duplicate them                                  | The resale brokerage in the building                 | Days 7, 21  | Founder                      |
| 5   | The Collection (72)                  | Send the note to client relations                        | Showroom teams mention Biluxr to new owners who ask                      | Reciprocal and unpaid; no marketing to their clients                                 | Other Miami dealer groups' client relations          | Days 7, 21  | Founder                      |

Referral compensation of any kind waits for counsel; the default is unpaid introductions, with
the person's consent.

---

## 5. AGNTEI pathway

The full design is in `docs/AGENT-WORKFORCE.md` under "Phase VI". It reuses AGNTEI's existing
templates (repository `kindleops/agntau`). Nothing new is invented, and nothing is configured.

- **One Project, "Biluxr"**, with the Biluxr repository attached read-only, built from the
  _Executive_ team template.
- **Roles:**
  - Chief of Staff (Atlas): the CEO weekly brief.
  - Project Lead (Maven): Head of Global Partnerships.
  - Three Researcher (Scout) instances: hospitality, aviation and mobility, membership
    preparation.
  - QA & Security (Sentry): compliance review.
  - Concierge Operations stays empty until member-data rules exist with counsel.
- **Connection:** a thin MCP wrapper around `/api/agent/v1`; read tools carry `readOnlyHint`.
  AGNTEI policy rules are per agent: Atlas has reads only; Maven has `ask` on proposals for the
  first 30 days; Scout and Sentry have no Biluxr connection. Everything else is `deny`.
- **Research-only start (before production):**
  - documents in, documents out;
  - an AGNTEI account budget of $150 a month with an alert at 80%;
  - the emergency stop at hand;
  - no member data anywhere.
- **Opportunity registry:** Biluxr's relationship table, with nothing duplicated.
  - Imports now deduplicate by research reference, then by normalized organization name.
  - Provenance, owner, next step and follow-up date are already columns.
  - Completion criteria are defined per relationship kind.
- **CEO metrics** come from records, never from agents' own reports:
  - messages prepared, approved, authorized and sent;
  - replies;
  - follow-ups due;
  - stages;
  - verified benefits;
  - qualified introductions;
  - paid founding members;
  - completed requests;
  - proposals approved.

---

## 6. Permission matrix

Six separate permissions, defined in `src/lib/outreach/permissions.ts` and shown on the review
page. Granting one never grants another.

| Permission                     | Level | Granted by                                                               | Recorded in                                              |
| ------------------------------ | ----- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| Approve informational outreach | L3    | A second person per message, then the founder for the batch, with a note | Outreach batch (database-enforced)                       |
| Approve a follow-up            | L3    | A second person, then the founder for that follow-up                     | `authorize_follow_up` (database-enforced)                |
| Submit an application          | L4    | The founder                                                              | Activation Desk item                                     |
| Accept commercial terms        | L4    | The founder, after counsel where marked                                  | Activation Desk and the agreement record                 |
| Authorize spending             | L5    | The founder                                                              | Activation Desk (items marked as spending)               |
| Sign an agreement              | L5    | The founder or the entity's signatory                                    | Agreement record with the signed copy; never by software |

Agents work at **L1 (research)** and **L2 (internal proposals)** only, and hold none of the six.

No agent may:

- accept agreements;
- sign;
- spend;
- book;
- approve its own communications;
- claim to be a human professional;
- see unnecessary member information.

Every Activation Desk item is mapped to the permissions it needs; a unit test keeps the map
complete.

---

## 7. Labour findings

`src/lib/economics/labor.ts`, shown on `/command/economics`. **No timed AI run was possible:** the
AI key is not activated and there are no real requests. The model is a seeded simulation over
stated assumptions: 15 stages, seven request types and 500 runs each. The 25, 50 and 75 percent
reductions are hypotheses, not savings.

- **Stages:**
  - AI drafts and a person decides: clarifying questions, research, proposal, itinerary.
  - A person does the work with AI help: intake, preferences, supplier enquiries, comparison,
    confirmation check, changes.
  - People only: booking (no automation permission exists), payment coordination, in-trip
    support.
  - Waiting: suppliers and the member.
- **Waiting dominates elapsed time.** A hotel stay is about 3 hours of work and 43 hours of
  waiting. AI shortens the work far more than it shortens the request.
- **Baseline hours per member per year:**

  | Tier     | Simulated | Phase V plan |
  | -------- | --------- | ------------ |
  | Founding | 75        | 80           |
  | Black    | 230       | 220          |
  | Private  | 618       | 650          |

  Two sets of assumptions agreeing is a consistency check, not evidence.

- **At the 50% hypothesis:** Founding falls to 53 hours. One concierge then serves 26 members
  instead of 18, and the founder alone serves 16 instead of 11.
- **AI cost** is about $0.82 per request at Opus list prices, or $27 a year per Founding member.
- **Coverage decides the higher tiers, whatever AI saves.** Black's promised 07:00–01:00, seven
  days a week, needs about 4 people on a rota; Private's 24/7 needs about 5. The tier
  prerequisites were corrected to say so.
- **Measurement protocol:**
  - stage timings on the first 30 real requests;
  - alternating with and without AI drafting;
  - quality scored on each request;
  - token counts from the ledger.

  A reduction counts as demonstrated only if quality holds over at least 10 pairs.

### Proactive intelligence

The source review is in `research/phase6/intelligence-sources.md`.

- **Usable now:** public, licensed or official sources.
- **Do not use:**
  - Avinode data, which may not be passed to third parties;
  - Ticketmaster's API, which forbids revenue use;
  - any scraping, including Resy.
- **After a relationship exists:**
  - empty legs, through a broker;
  - Fora Reserve and Four Seasons programmes, as an advisor;
  - F1, through its reseller programme.

The first version is staff-curated, labelled, in-app and opt-in, with no prices or availability.
No external notification is activated.

---

## 8. Service economics

All figures are planning hypotheses. The Founding fee of $15,000 is not an approved offer.

| Measure                                                    | Founding              | Black   | Private  |
| ---------------------------------------------------------- | --------------------- | ------- | -------- |
| Hypothesized annual fee                                    | $15,000               | $60,000 | $180,000 |
| Contribution before labour                                 | $13,525               | $54,049 | $163,679 |
| Hours per member per year (baseline, simulated)            | 75                    | 230     | 618      |
| Contribution after labour at $54 an hour                   | $9,459                | $41,640 | $130,323 |
| Staff needed to cover the promised hours                   | Founder (best effort) | about 4 | about 5  |
| Members needed to carry that rota (at $75,478 loaded each) | —                     | 6       | 3        |

- **Cash break-even:** 1 Founding member (founder unpaid).
- **Economic break-even:** 11, with the founder's time and every service hour costed. That
  equals the founder's capacity, and the first concierge is needed at member 12.
- **With a concierge's salary:** 19 Founding members.
- Black and Private are not offered until their rota exists. Private is never sold before that
  capacity is in place.

---

## 9. Cloudflare versus Vercel

**Decision: Vercel Pro now, at about $20 a month; Cloudflare Workers later, at about $5 a month,
only after a real deployment proves it.** Cloudflare was preferred if it proved technically
appropriate, so it was tested rather than assumed. Details: `docs/PRODUCTION.md` §3 and
`research/phase6/`.

- **Experiment result.** OpenNext on local workerd passed all 136 existing end-to-end tests after
  two changes:
  - upgrading Next to 16.5.1 (16.3.6 is outside OpenNext's supported range);
  - static imports for the research library. Without this, Workers silently served empty data
    pages.
- **Unverified without a live deploy:**
  - Supabase auth through OpenNext's experimental Node proxy;
  - `after()` AI work against the 30-second background limit;
  - CPU and memory limits.
- **Demo mode** cannot work across Workers isolates.
- **Merged now:** the two host-neutral fixes, the static research imports and the racy keyboard
  test.
- **Not done:** no Next upgrade and no Cloudflare configuration were committed. No second hosting
  subscription is introduced.
- **Environments:**
  - Production: `BILUXR_ENV=production`.
  - Staging: Vercel's included custom environment, with its own Supabase project and no member
    data.
  - Demo: preview builds only, with fictional data in memory.

---

## 10. Production blockers

Preflight output, run today without production configuration:

```
✗ BILUXR_ENV must be production — found "unset"
✗ NEXT_PUBLIC_SITE_URL must be the https production origin — unset
✗ NEXT_PUBLIC_SUPABASE_URL missing
✗ NEXT_PUBLIC_SUPABASE_ANON_KEY missing
✗ SUPABASE_SERVICE_ROLE_KEY missing
! BILUXR_ANALYTICS_SALT missing · Stripe not configured · AI key not set · never run seed.sql
✓ Demo mode off · Agent API off · No demo fixtures in Supabase code · 20 migrations to apply
5 blocker(s), 4 warning(s).
```

Existing accounts were checked read-only, and nothing was changed:

| Service    | What exists                                                          | Recommendation                                                                                                                                                                                                            |
| ---------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase   | An existing organization on Pro (another business), with one project | **Staging** can go there now: no member data, compute cost only. **Production** goes in a separate Biluxr organization ($25 a month) owned by the entity, to keep billing, access and member data apart. Founder decides. |
| Vercel     | A team with no projects; plan not visible                            | If it is on Pro, add the project there. Hobby cannot be used commercially.                                                                                                                                                |
| Cloudflare | An account used by other Workers                                     | Keep it for DNS if the domain lives there; do not host Biluxr on it yet.                                                                                                                                                  |

The founder's exact steps are in `docs/PRODUCTION.md` §1–8. No secret appears in this report, the
repository or any log.

---

## 11. Security corrections (made and tested in this phase)

| Gap found                                                                                             | Correction                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The shared limiter failed open when its store was missing or erroring                                 | **Fails closed** for sign-in, credentials, invitations, verify, agent API, checkout, applications and partner forms ("briefly unavailable", or 503 for the agent API). Low-risk forms still fail open |
| Stripe events were rate-limited before signature verification, so legitimate retries could be dropped | Signature verified first. Only bad signatures are throttled. Idempotent processing stays, and verified events are never throttled                                                                     |
| Members could call the AI reservation functions directly, to spend or bypass the budget               | Reserve and settle are service-role only and take the server-verified actor                                                                                                                           |
| An abandoned reservation held budget forever                                                          | Expires after 15 minutes and keeps counting at its worst case. A late settle is refused                                                                                                               |
| SDK retries could bill twice against one reservation, and ambiguous failures settled at $0            | `maxRetries: 0`. Failures that may have billed settle at the worst case; definite rejections settle at $0. Unknown model pricing reserves at the ceiling                                              |
| An administrator could approve their own outreach                                                     | Removed in the database, the demo store and the interface. Nobody approves their own drafts                                                                                                           |
| Batch authorization implicitly covered follow-ups                                                     | A follow-up needs its own founder authorization with a note. Its columns can change only through that function                                                                                        |
| No postal address in commercial email                                                                 | Sender identities carry a postal address. It fills the signature, and approval is refused while the placeholder remains                                                                               |

Tests cover:

- concurrency (from Phase V);
- provider failures and timeouts (a matrix of which failures may have billed);
- expiry, duplicate settlement and abandonment;
- unknown pricing and budget changes;
- the approval and follow-up rules;
- the postal address.

Agent tokens were reviewed and left as they are: hashed, at most 90 days, scoped, revocable and
audited.

**No external penetration test has occurred.** These still need independent review before real
member data:

- auth flows;
- RLS policies;
- the Stripe webhook;
- AGNTEI token storage;
- the Supabase configuration.

---

## 12. Legal requirements

The framework is in `research/phase6/legal-framework.md`. It is not legal advice, and no legal
clearance has been obtained.

- **Entity.** Default: a new standalone company, or a subsidiary of Luxor International only if
  it exists, is in good standing and counsel prefers it. Its existence is not assumed. The
  founder confirms its legal name, state, standing, owners and liabilities.
- **Florida Seller of Travel.** Full registration is the planning assumption ($300 a year plus a
  bond): Biluxr collects membership fees directly. Counsel confirms.
- **Aviation referrals** are not automatically exempt from Part 295. Biluxr never holds out as an
  operator or broker.
- **Membership agreement:**
  - auto-renewal (Fla. Stat. 501.165);
  - refunds of unearned fees;
  - liability;
  - no medical or security services;
  - privacy.
- **Referral partners:** unpaid introductions with consent until counsel agrees otherwise (real
  estate, wealth managers, yacht brokers).
- **Insurance:** general liability, Biluxr's own E&O (Fora's likely excludes an independently
  marketed company) and cyber. Workers' compensation comes with the first employee.
- **Desk corrections:** the local tax receipt now blocks the first paying member, and the entity
  item no longer presumes Florida.

---

## 13. Minimum budget by gate

`src/lib/economics/gates.ts`, shown on `/command/economics`. Nothing necessary was deferred to make
an earlier total smaller.

| Gate                           | Cash                | What                                                                                                                                                     |
| ------------------------------ | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Before launch                  | **$1,042**          | Entity filing, annual report and agent ($389); database, hosting, email, workspace and domain ($653). Plus $86,900 of founder time, imputed and not cash |
| Before the first paying member | **$10,209**         | Counsel ($5,590), Seller of Travel and bond ($800), insurance ($1,201), Miami-Dade tax ($75), two founding dinners and cards ($2,543)                    |
| Before opening a category      | **$299** + unpriced | Fora fee; aviation counsel (unpublished)                                                                                                                 |
| After revenue                  | $77,550             | First concierge ($75,478 loaded), workers' compensation ($872), point-in-time recovery ($1,200)                                                          |
| Optional                       | $912                | AI cap ($600), error monitoring ($312)                                                                                                                   |
| Unnecessary now                | $2,962              | IATAN, ARC and CLIA; other states' registrations; a second hosting subscription                                                                          |

**Cash to the first paying member: about $11,251**, plus the Fora fee when hotels open. The City of
Miami receipt, the regulatory opinion and aviation counsel are unpublished and come on top.

---

## 14. Authorization sheet

This is a snapshot of the live sheet on `/command/activation`, which updates as items are
recorded. Columns: action, why, recommendation, cost, spending, contract, counsel, blocks launch,
link, status.

**Can be authorized now** (no unmet dependency, no counsel needed):

| Action                                  | Recommendation                                                                | Cost              | Spends | Blocks launch |
| --------------------------------------- | ----------------------------------------------------------------------------- | ----------------- | ------ | ------------- |
| Approve the founding offer              | Keep prices as hypotheses; approve terms after consultations                  | $0                | No     | Yes           |
| Confirm the South Florida launch scope  | South Florida categories with a route open                                    | $0                | No     | Yes           |
| Choose the hotel distribution route     | Fora on written answers, with GTN as the alternative (evaluator decides)      | $0 to decide      | No     | Yes           |
| Production database                     | Staging in the existing Pro organization; production in a Biluxr organization | $25 a month       | Yes    | Yes           |
| Founding-member rehearsal reviewed      | Run `docs/REHEARSAL.md` end to end in demo                                    | $0                | No     | Yes           |
| Name the second reviewer                | One trusted person, invited as staff                                          | $0                | No     | No            |
| Approve the sender identity and address | Name, title and postal address (a virtual mailbox is fine)                    | $0                | No     | No            |
| Choose the brand mark                   | Not needed for outreach; decide later                                         | $0                | No     | No            |
| AI key and monthly cap                  | Optional; the database caps it                                                | Up to $50 a month | Yes    | No            |

**Needs information first:** 26 items. Each shows what it waits on:

- the entity (bank, insurance, tax receipt, Stripe test mode, supplier accounts);
- counsel (Seller of Travel, membership agreement, aviation, hotel sandbox, referral terms);
- production (service role, hosting, email, backups, agents);
- the batches, which wait on the sender and the second reviewer.

---

## 15. Next actions to the first paying member: 30-day plan

No dates are given; each stage starts when the previous one's conditions are met. "Day" means
working days after the founder starts Stage A.

**Stage A: authorize the free actions (days 1–5).**

1. Name the second reviewer and invite them as staff.
2. Approve the sender identity with a postal address.
3. Import batch one. The second reviewer approves message by message on the review page. The
   founder authorizes the supplier and provider batches with a note. Referrals go after the
   founding offer is approved and counsel has seen the referral default.
4. Send from the founder's own mailbox, then record each message as sent.
5. Book the first counsel meeting with the question list from the legal framework.
6. Create the staging Supabase project and a Vercel project (preview only).

**Stage B: entity and replies (days 5–15).**

1. Counsel decides the structure; form the entity; get the EIN; open the bank account.
2. Classify replies:
   - Fora's in the evaluator;
   - Blacklane's and Linear's against their play.
3. Follow-ups go only where a reply is missing, each with its own authorization.
4. Hold founder consultations with real prospects, using `research/phase6/membership-consultation.md`.
   No prices are quoted, and willingness to pay is recorded.

**Stage C: production and supplier routes (days 15–25).**

1. Open the Biluxr Supabase organization; deploy production on Vercel Pro; clear the preflight
   (0 blockers).
2. Resend with SPF, DKIM and DMARC.
3. Run one restore drill.
4. Stripe in test mode, with one test payment.
5. File for Seller of Travel as counsel advises; bind insurance; get the local tax receipt.
6. Apply to the host and register Blacklane, each as a separate application authorization. Make
   one internal test booking, and record a benefit only with written evidence.

**Stage D: the first member (days 25–30).**

1. Counsel approves the membership agreement.
2. The founder approves the offer from the consultation evidence.
3. Live payments are authorized separately; the database refuses them until bank, agreement,
   registration, test payment and offer are recorded.
4. Invite the first qualified prospect. The membership counts only when Stripe's webhook confirms
   payment.
5. Fulfil the first request through an open route and record it to completion.

If Fora's answers fail a deciding point, Stage C applies to GTN instead and adds its programme
start. If counsel's view on Seller of Travel changes the structure, Stage D moves with it. Neither
is a reason to sell before the agreement and registration exist.

---

## What changed in the repository

- **Outreach:**
  - the review overlay for 31 messages;
  - priorities;
  - review checks;
  - the six permissions;
  - the founder review page;
  - the Fora evaluator;
  - registry deduplication;
  - follow-up authorization;
  - the sender postal address (migration `20261215000200`).
- **Security:**
  - fail-closed limiter;
  - Stripe ordering;
  - service-only AI reservations with expiry (migration `20261215000100`);
  - no self-approval.
- **Economics:**
  - labour model;
  - budget gates;
  - corrected tier prerequisites.
- **Activation:**
  - the second-reviewer item;
  - the decision sheet;
  - permission mapping;
  - entity and tax-receipt corrections.
- **Portability:** static research imports; the keyboard test fix.
- **Documents:**
  - `research/phase6/`: legal framework, membership consultation, intelligence sources, hosting
    research, OpenNext experiment;
  - `docs/AGENT-WORKFORCE.md` (Phase VI);
  - `docs/PRODUCTION.md` (accounts, hosting, approvals);
  - this report.
