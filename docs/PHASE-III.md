# Phase III — Network, partnerships and concierge commerce

Status as of 2026-12-10. Branch `claude/biluxr-product-foundation-nfdndh`.

This document is the audit, the readiness ledger and the final report for Phase III. It states what
is operational, what is tested, what is simulated, and what still needs credentials, agreements,
legal review or founder authorization. Nothing in it describes a partnership, booking, payment or
agent deployment that does not exist.

## 1. Business model, and where it stands

Biluxr earns from three lines, all under one membership:

1. **Membership fees.** Tiers are Select, Reserve, Black and Private (pricing scenarios in §8).
   There are no paying members. No payment processor is connected.
2. **Commission** on travel and experiences booked through supplier programmes. None is earned yet:
   every programme in the register is a prospect.
3. **Service and referral fees**, under referral agreements. None is signed.

The commercial system is now built to record each of these truthfully as it happens. The shortest
path to the first paying member is in §11.

## 2. Audit: functional vs simulated

| Area                       | Before Phase III                                                | Now                                                                                                                                                                            |
| -------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Partnership pipeline       | 11-stage pipeline in the database, with no commercial structure | One relationship system for suppliers, distribution networks and referral sources. 15 states, and each move needs evidence (enforced in SQL)                                   |
| Research                   | None in the product                                             | 326 cited relationships, 17 markets, 32 regulatory findings and 8 competitors, imported idempotently                                                                           |
| Outreach                   | AI drafts only                                                  | Frameworks, approved sender identities, a second-person approval rule, suppression and opt-out, follow-up timing, and a founder authorization gate. **The system never sends** |
| Negotiation and agreements | A single "signed" timestamp                                     | Versioned terms with member value first. Agreements go through legal review, and only an administrator records a signature that already happened                               |
| Member benefits            | Access offers written by hand                                   | A benefit registry that goes live only under a signed, current agreement. Members see their own through `my_benefits()`                                                        |
| Supplier integration       | None                                                            | A typed contract and resilience gateway, human-fulfilment adapters, and honest boundaries for 8 researched APIs. **No API is connected**                                       |
| Availability               | Implicit                                                        | Six explicit classes, from editorial to bookable. Nothing is bookable today                                                                                                    |
| Orchestration              | Journey items, each confirmed or not                            | A step model with dependencies. Member approval comes before any request, and confirmation needs a supplier reference                                                          |
| Economics                  | None                                                            | A scenario engine (modelled run rate) and a member-value ledger whose verified figures need a document                                                                         |
| Agents                     | None                                                            | An identity, token, audit, approval and kill-switch boundary in SQL, plus `/api/agent/v1`. **No agent is deployed**                                                            |

The demo store is still fictional (the Casa Palmera, Meridian, Stillwater and Ridgeline records and
everything like them). The real research library is loaded beside it, at _discovered_ or
_researched_ only, and is labelled "Research library".

## 3. What was built, by brief section

| §     | Deliverable                                                                    | Where                                                                                     | State                                                                                                                                                                                                                                |
| ----- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3     | Evidence-based partnership research                                            | `research/*.json`, `research/*.md`                                                        | 104 programme records across hospitality, aviation and yachts, residences, mobility, experiences and dining. Each field is cited, or marked "Requires direct discussion"                                                             |
| 4     | Tiers (distribution, preferred, strategic), with lifecycle independent of tier | migration `20261210000100`, `src/lib/domain/commercial.ts`                                | Operational                                                                                                                                                                                                                          |
| 5–12  | Divisions                                                                      | `DIVISIONS`; division on every relationship; frameworks per division                      | Operational. Aviation copy states that Biluxr does not operate aircraft                                                                                                                                                              |
| 7     | Empty-leg engine                                                               | `src/lib/aviation/empty-legs.ts`                                                          | Tested on labelled fixtures. There is no feed. Matches are consent-gated and staff-review only                                                                                                                                       |
| 13    | South Florida provider prospects                                               | `research/south-florida-providers.json`                                                   | **150**, each with at least one evidence page. 25 were added in the second pass; weaker sources are flagged in `notes`                                                                                                               |
| 14    | 16 markets, internal UI, configurable scoring                                  | `research/markets.json`, `/command/partnerships/coverage`                                 | 17 markets. Weights apply per view. Nothing activates a market publicly                                                                                                                                                              |
| 15    | Opportunity scoring (25/20/15/15/10/10/5)                                      | `app_settings.opportunity_weights`, `scoreOpportunity()`                                  | Operational. Evidence and inference are shown separately ("ev." share)                                                                                                                                                               |
| 16    | Partnership Command, with every section and the lifecycle                      | `/command/partnerships/*`                                                                 | Operational. 14 sections plus a tabbed record page                                                                                                                                                                                   |
| 17    | Outreach engine                                                                | outreach tables and triggers, `/command/partnerships/outreach`                            | Operational. Nothing is ever sent; marking a message as sent requires founder authorization (off)                                                                                                                                    |
| 18    | 14 materials                                                                   | `docs/PARTNER-MATERIALS.md`                                                               | Written. Each separates operational from intended                                                                                                                                                                                    |
| 19    | Negotiation workspace                                                          | Negotiation tab, `/command/partnerships/negotiations`                                     | Operational                                                                                                                                                                                                                          |
| 20    | Unified supplier integration layer                                             | `src/lib/suppliers/*`, `/command/partnerships/integrations`                               | Typed and tested. Human fulfilment is real; APIs are boundaries only                                                                                                                                                                 |
| 21    | Discovery and classes                                                          | `/app/discover`, `/command/discovery`, `my_discovery()`                                   | Discovery for members: staff curate, every item carries its class, nothing can be bookable, verified items need a source and expire, benefit items need a live signed benefit                                                        |
| 22    | Proactive concierge                                                            | `member_proactive_preferences`, Profile → Suggestions, `briefing.ts`                      | Member-controlled and off by default: suggestions, kinds, cap per month, channel, empty legs (airports). Briefings run only when the member asks. Nothing is sent automatically yet                                                  |
| 23    | Multi-service orchestration                                                    | `request_plan_steps`, request page Plan panel, member request page                        | Operational: staff plan a request as dependent steps; the member approves each step; requested needs approval and confirmed dependencies; confirmed needs the supplier reference; cancelling or changing a step flags its dependents |
| 24    | Member economic value                                                          | `member_value_entries`, member 360 → Value delivered, `/app/value`                        | Operational: staff record value; verified needs the document and cannot depend on availability; savings name their comparison; members see “Your year” with verified and estimated apart                                             |
| 25    | Pricing scenarios and service-cost model                                       | `src/lib/economics/scenarios.ts`, `/command/economics`                                    | Internal only                                                                                                                                                                                                                        |
| 26    | Black Card                                                                     | Phase II credential and `/verify`                                                         | Verification reveals eligibility only. It is not a payment card, and Wallet passes are future work                                                                                                                                   |
| 27    | Referral opportunities and CRM                                                 | `research/south-florida-referrals.json`, referral kind, introductions and attribution     | **100**, organizations only, no private individuals and no financial data. Compensation needs a signed referral agreement; healthcare and legal referrals are unpaid unless counsel approves                                         |
| 28    | Founding pipeline                                                              | Phase II founding cohort (`/command/cohort`)                                              | Operational                                                                                                                                                                                                                          |
| 29–31 | AGNTEI and agent workforce                                                     | `docs/AGENT-WORKFORCE.md`, migration `20261211000100`, `/command/agents`, `/api/agent/v1` | Boundary operational and tested. No agent deployed                                                                                                                                                                                   |
| 32    | Financial scenario engine                                                      | `/command/economics`                                                                      | Shows the brief reference case ($25k fee plus 8% of $150k) next to conservative, base and aggressive cases, with sensitivity and capacity. Labelled as modelled run rate                                                             |
| 33    | Regulatory research and counsel questions                                      | `research/regulatory.json`, `/command/partnerships/intelligence`                          | Research only. Compliance is not claimed                                                                                                                                                                                             |
| 34    | Privacy controls                                                               | §9                                                                                        | Implemented as described                                                                                                                                                                                                             |
| 35    | Operating scorecard                                                            | Partnership Command overview                                                              | Built from evidence only; paying founders show "no payment processor"                                                                                                                                                                |

## 4. Readiness ledger

**Operational (works end to end in both demo and Supabase modes)**

- The relationship lifecycle with evidence gates; research, scores and programme terms; outreach
  drafting, approval, suppression and opt-out; terms versions; agreement workflow; benefit registry
  and member view; referral introductions; coverage and intelligence views; economics; agent
  identities, tokens, proposals, audit and the kill switch; request plans with member approval;
  the member-value ledger and “Your year”; curated discovery; proactive preferences.

**Tested**

- 140 unit tests (lifecycle parity in TypeScript and SQL — requests and plan steps — scoring,
  normalizer, gateway resilience, adapters, empty legs, orchestration and review propagation,
  economics, briefing, agent registry parity).
- 119 database tests, including the commercial lifecycle, outreach controls, signature rules,
  benefits, the research import, the agent boundary, plan approval and dependency rules, member
  value evidence, discovery publishing and proactive preferences.
- 130 end-to-end tests, including the evidence gate, outreach second approver plus founder gate,
  signature and benefit activation, the agent API, a plan approved step by step and confirmed
  with a reference, discovery classes, value evidence and suggestion controls.

**Simulated (labelled as such)**

- The demo store's fictional people and companies.
- The supplier test implementation (`test: true`; refused in production).
- Empty-leg test legs.
- Economic scenarios (assumptions, not forecasts).

**Needs credentials**

- Supplier APIs: Expedia Rapid, Hotelbeds, RateHawk, Avinode, Avi-Go, Viator, Blacklane and
  OpenTable. Keys go in server environment variables named in `registry.ts`, and are never shown.
- Payment processor (sandbox first).
- Anthropic API key for AI drafting (falls back to templates without it).

**Needs agreements**

- Host-agency affiliation (Virtuoso access), every hotel programme, mobility, yacht and experience
  partner, and every referral agreement. None exists.

**Needs legal review (before activation)**

- Florida Seller of Travel registration and bond.
- DOT Part 295 position before arranging any charter.
- Passenger Vessel Services Act (PVSA) and US Coast Guard (USCG) passenger-for-hire before yacht
  bookings.
- Automatic-renewal terms.
- FTC disclosure of compensation.
- CAN-SPAM, TCPA and FTSA position for outreach.
- Merchant of record and client funds.
- Sales tax on fees.
- Insurance.
- Entity and local tax receipt.

**Needs founder authorization**

- Setting `outreach_authorized` true.
- Enabling agents.
- Approving sender identities.
- Recording any signature.
- Activating any market.
- Any spend.

## 5. Research summary

- **Hospitality.** Join a Virtuoso-member host agency (Gifted Travel Network leads, with Departure
  Lounge as the benchmark) to reach Four Seasons Preferred, Rosewood Elite, Peninsula and Marriott
  STARS/Luminous through the host. Build direct Miami property relationships alongside.
- **Aviation.** Referral only at launch: Wheels Up's agency programme, plus Air Charter Service in
  South Florida. Empty legs stay staff-only until an operator confirms in writing. Avinode is not
  open to Biluxr today.
- **Yachts.** Northrop & Johnson, Camper & Nicholsons and Fraser in the first wave. PVSA and USCG
  must be reviewed first.
- **Mobility.** Carey (needs an accreditation ID) and Blacklane (agency account, open now).
- **Experiences.** Context Travel, F1 Experiences and On Location.
- **Residences.** Le Collectionist, The Thinking Traveller and Rental Escapes.
- **Dining.** No public booking APIs. Work relationship by relationship, never by reselling
  reservations.
- **Market sequence.** Miami, then New York (with Aspen and St. Barts as winter extensions), then
  London (with the Côte d'Azur in summer). Paris, Los Angeles and Las Vegas follow for events,
  then Dubai, Geneva, Zurich and Milan, then Singapore and Tokyo.
- **Competitors.** No verified concierge-only competitor publishes $25k+ pricing.

## 6. Regulatory assessment (research, not advice)

The register (`research/regulatory.json`, shown in Commercial intelligence) marks 14 of 32 items as likely
to apply at launch, and 9 more as depending on how Biluxr operates. The first questions for counsel:

1. Does an advance-fee membership with travel arranging make Biluxr a Florida seller of travel?
   What security is needed (bond up to $25k or $50k), and what disclosures?
2. Under DOT Part 295, can Biluxr refer members to certificated operators for compensation without
   acting as an air charter broker? What disclosures apply if it does broker?
3. For yacht charters in Miami waters, which charter structures avoid PVSA exposure? What must
   Biluxr verify about USCG passenger-for-hire certification?
4. Who is merchant of record for supplier bookings? Does holding client funds trigger trust account
   or money transmission rules?
5. Are membership fees subject to Florida sales tax, and how are bundled services treated?
6. Which renewal terms and cancellation mechanics satisfy Florida and federal auto-renewal rules?
7. How should supplier commissions and referral compensation be disclosed to members (FTC Section
   5 and the Endorsement Guides)?
8. Does B2B outreach by email, phone or text meet CAN-SPAM, TCPA and FTSA as designed (manual
   sending, opt-out honoured, suppression list)?

Compliance or certification is not claimed anywhere in the product.

## 7. Partner materials

`docs/PARTNER-MATERIALS.md` holds the 14 materials. Each one lists what is operational today
separately from what is intended, so nothing overstates the network.

## 8. Pricing and economics (internal)

`/command/economics` (administrators only):

| Scenario        | Members | Modelled run rate | Notes                                                                                   |
| --------------- | ------- | ----------------- | --------------------------------------------------------------------------------------- |
| Brief reference | 500     | $18.5M            | $12.5M fees plus $6.0M commission. Assumes all spend earns 8%, so it is the upper bound |
| Conservative    | 150     | lower             | A third of spend earns commission                                                       |
| Base            | 300     | middle            | Fees of $10k, $25k, $50k and $100k; half of spend earns commission                      |
| Aggressive      | 500     | higher            | Most spend earns commission                                                             |

Commissionable share is the assumption most likely to be wrong: dining and many direct bookings pay
nothing. The sensitivity table shows its effect. These figures describe a model; none is revenue.

## 9. Privacy controls

- **Partners.** Partners never see member records. Benefits are matched to members by the
  database. Verification reveals eligibility only.
- **Suppliers.** The integration contract carries only a name, party size, arrival time and
  requests. It never carries a date of birth, passport, card or address. The audit trail records
  no guest details.
- **Agents.** Agents cannot read members, contacts, notes or money; their only read tool returns
  portfolio facts.
- **Research and outreach.** Research and referrals cover organizations only; individual staff
  contacts found on websites were deliberately not collected. Outreach goes only to published
  business channels, and opt-outs are honoured permanently through the suppression list.
- **Locations.** Member locations are never public. Briefings run only on request, inside the
  member's account.

## 10. Operating scorecard (§35), from evidence only

The Partnership Command overview computes each line from records: relationships researched,
contacted, in discussion, under agreement and active, plus benefits live, referral introductions and
founders. Paying founders reads "no payment processor is connected" rather than a number. Today
every relationship with a real organization sits at _researched_. The only states further along are
the fictional demo records.

## 11. Who to approach first, and the shortest path to the first paying member

**First approaches (subject to founder authorization; nothing has been sent)**

1. Gifted Travel Network: host affiliation, the key to Four Seasons, Rosewood, Peninsula and
   Marriott access.
2. Blacklane: agency account, possible now. Then Carey, once an accreditation ID exists.
3. Wheels Up agency programme: aviation referral, after counsel's view on Part 295.
4. Northrop & Johnson or Camper & Nicholsons: yacht referral, after the PVSA and USCG review.
5. Six direct Miami properties from the provider list (priority 1), such as Four Seasons at The
   Surf Club, The Setai, Faena, Acqualina, St. Regis Bal Harbour and The Ritz-Carlton Key Biscayne.
   Approach their sales teams for events and member welcome arrangements. These are not commission
   programmes.
6. Referral sources (organizations only): ONE Sotheby's, Douglas Elliman, The Jills Zeder Group,
   Cervera, Related Group sales galleries and Bessemer Trust. All need a signed referral agreement
   before any compensation.

**Shortest path to the first paying member**

1. Form the entity and get the local business tax receipt. Get counsel's answers to §6 questions
   1, 4, 5 and 6.
2. Register as a Florida seller of travel and post the security, if counsel confirms it applies.
3. Connect a payment processor in sandbox. Implement hosted checkout for the founding membership,
   with renewal terms counsel has approved. Go live only on founder authorization.
4. Sign the host-agency agreement, so hotel benefits can be true at launch.
5. Invite the first founding applicants from the existing cohort pipeline. The first paid,
   activated membership is the milestone the scorecard will then show.

## 12. Decisions made in this phase

- One relationship system rather than a separate provider CRM per division.
- Research enters as prospects only, with the import idempotent and never past _researched_.
- Biluxr never sends outreach. Staff send it themselves, and recording a send needs founder
  authorization.
- Signatures are recorded, never performed; only an administrator records them, after legal review.
- Benefits depend on a signed, current agreement, which the database enforces.
- Supplier APIs are boundaries until there are credentials and an agreement, so no client code is
  written against an API Biluxr cannot use.
- Agents are database-enforced and off by default, with read and propose levels only. Nothing an
  agent does changes data without a person.
- The brief's research counts are met (providers 150/150, referrals 100/100); records with weaker
  sources say so in their notes rather than being dropped silently or overstated.
- A plan is never a booking: each step is approved by the member and confirmed by the supplier,
  and a change flags what depends on it. Only the member can approve.
- Member value is verified only with a document; estimates are shown, never added to it.
- Proactive suggestions are off until the member turns them on.
