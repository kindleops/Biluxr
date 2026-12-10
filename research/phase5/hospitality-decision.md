# Hotel host decision: commercial compatibility with Biluxr's model

Verified 2026-12-10. This memo builds on `research/phase4/hospitality-distribution.md` (verified 2026-12-09) and supersedes the GTN-first order in `research/phase4/foundational-drafts.json` and `foundational-partners.md`. The inquiry drafts are in `research/phase5/hospitality-inquiries.json`. None has been sent.

**The question asked here differs from Phase IV.** Phase IV ranked hosts on cost and programme access. This memo asks a narrower question: can Biluxr run its own model through the host? That model is an entity brand, separate annual membership fees ($15k/$60k/$180k hypotheses), several staff concierges, AI-assisted preparation, its own app, and ownership of member data.

**Source method.** Fora's help centre (intercom.help/join-us-help-center) was fetched directly. foratravel.com returned HTTP 429 on every fetch, so the facts marked *excerpt* come from search-engine excerpts of Fora's own pages and could not be read in full. departurelounge.com and giftedtravelnetwork.com were fetched directly. Host Agency Reviews (HAR) is a third-party directory and is marked as such.

---

## 1. Verification table

| # | Fact | Value found | Source | Method | Verified |
|---|---|---|---|---|---|
| F1 | Fora membership fee | US $299/yr or $99/quarter. No application fee. Charged only after approval. Full refund within 14 days, none after | [cost](https://intercom.help/join-us-help-center/en/articles/14303582-what-does-it-cost-to-join-fora) (dated 27 May 2026) | fetched | 2026-12-10 |
| F2 | Fora split | 70/30 default. 80/20 after $300,000 commissionable travel in a calendar year, re-earned each year, resets 1 Jan | [commission](https://intercom.help/join-us-help-center/en/articles/14303041-how-commission-works-at-fora) (27 May 2026) | fetched | 2026-12-10 |
| F3 | Fora 90/10 tier | 90/10 is listed, but the page gives two thresholds: $2,000,000 in one table and $500k in the Fora X row. **Inconsistent, so confirm** | [tiers](https://intercom.help/join-us-help-center/en/articles/14301990-advisor-tiers) (19 Oct 2026) | fetched | 2026-12-10 |
| F4 | Fora status tiers | Certified (first booking plus Essentials course). Advanced ($40k/yr, 5 clients). Pro ($100k/yr, 10+ clients, 5 reviews), which unlocks "individual preferred partner logins", the leads programme, fam trips and the IATA card. Fora X ($500k/yr). No hotel programme is tied to a tier on this page | [tiers](https://intercom.help/join-us-help-center/en/articles/14301990-advisor-tiers) | fetched | 2026-12-10 |
| F5 | Fora exclusivity | "Fora has an exclusivity clause". No other host agency at the same time. No multiple IATA numbers | [eligibility](https://intercom.help/join-us-help-center/en/articles/14302386-who-can-join-fora) (27 May 2026); [contract](https://intercom.help/join-us-help-center/en/articles/14304407-what-are-fora-s-contract-terms) (21 May 2026) | fetched | 2026-12-10 |
| F6 | Fora entity | "You can join as a 1099 independent contractor or through a legal entity." Joining with an LLC: "Allowed; indicate during signup." An LLC can be linked for payouts | [eligibility](https://intercom.help/join-us-help-center/en/articles/14302386-who-can-join-fora); [LLC](https://intercom.help/join-us-help-center/en/articles/14304388-should-i-form-an-llc) (21 May 2026) | fetched | 2026-12-10 |
| F7 | Fora multiple advisors | "Each advisor must have a unique login." "You can link multiple advisor accounts to the same LLC/bank account for payouts." | [eligibility](https://intercom.help/join-us-help-center/en/articles/14302386-who-can-join-fora) | fetched | 2026-12-10 |
| F8 | Fora Agencies programme | For established businesses with an existing team and about **$3M+ annual sales**. They bring their own team, brand and book. Terms and pricing are not shown | [agencies](https://www.foratravel.com/join/agencies) | *excerpt* (429) | 2026-12-10 |
| F9 | Fora affiliation and branding | A business name is allowed if materials include "A Fora Travel Agency" or "Affiliated with Fora". Without that, E&O cover is at risk. Logo and brand guidelines exist, but their rules are not published | [LLC](https://intercom.help/join-us-help-center/en/articles/14304388-should-i-form-an-llc); [E&O](https://intercom.help/join-us-help-center/en/articles/14303979-am-i-covered-by-e-o-insurance); [marketing](https://intercom.help/join-us-help-center/en/articles/14303710-marketing-resources-from-fora) | fetched | 2026-12-10 |
| F10 | Fora E&O | Covers claims "brought against Fora in the US". $3M annual limit shared across the agency (Berkshire Hathaway). $10,000 deductible per incident, paid by the advisor. **Exclusions:** claims outside the US, errors below the deductible, and suits against the advisor personally. "LLCs marketed independently of Fora are likely not covered." Fora suggests an advisor's own policy, at about $650–850/yr per $1M | [E&O](https://intercom.help/join-us-help-center/en/articles/14303979-am-i-covered-by-e-o-insurance) (21 May 2026) | fetched | 2026-12-10 |
| F11 | Merchant and payments | "The supplier is the merchant." Clients pay suppliers directly, and advisors "never handle client money" | [payments](https://intercom.help/join-us-help-center/en/articles/14303791-how-do-client-payments-work) (23 Sep 2026) | fetched | 2026-12-10 |
| F12 | Fora payout timing | Paid on the 15th and 30th by direct deposit. Suppliers pay Fora "14-90 days after travel". The payments page says "14-60 days" (**inconsistent**). Very small amounts roll over | [paid](https://intercom.help/join-us-help-center/en/articles/14303240-when-do-i-get-paid) ("updated over a week ago"); [payments](https://intercom.help/join-us-help-center/en/articles/14303791-how-do-client-payments-work) | fetched | 2026-12-10 |
| F13 | Fora client fees | "concierge fees are optional and allowed". "Fora does not take a percentage of your planning fees." Paid through Fora's invoicing, the advisor keeps 95% (5% goes to Stripe) within 3–5 business days. Advisors may also use their own invoicing. Fora "recommends against" fees for simple commissionable hotel bookings. **Retainer and membership fees are not addressed** | [fees](https://intercom.help/join-us-help-center/en/articles/14303974-can-i-charge-planning-or-service-fees) (23 Sep 2026); [payments](https://intercom.help/join-us-help-center/en/articles/14303791-how-do-client-payments-work) | fetched | 2026-12-10 |
| F14 | Fora termination | Cancel any time in the Portal, with no penalty. No quotas or minimums. "A pattern of exclusively personal bookings with no client activity in your first 6 months may trigger an account review." Personal supplier certifications stay with the advisor. Notice periods, termination by Fora, non-solicit and the treatment of commission on exit are **not published** | [contract](https://intercom.help/join-us-help-center/en/articles/14304407-what-are-fora-s-contract-terms) | fetched | 2026-12-10 |
| F15 | Fora client ownership | "The relationship remains with you." "Most bookings cannot be transferred between agencies." Client data and ownership on exit are not addressed on this page | [clients](https://intercom.help/join-us-help-center/en/articles/14302822-bringing-existing-clients) (27 May 2026) | fetched | 2026-12-10 |
| F16 | Fora CRM export | "If you switch host agencies, you can export your client data from Fora's CRM." The format and process are not stated | Fora resources page (AI/CRM guidance; [ai-prompts](https://www.foratravel.com/join/resources/ai-prompts-for-travel-agents) or [ai-uses](https://www.foratravel.com/join/resources/ai-uses-for-travel-agents); exact page not confirmed) | *excerpt* (429) | 2026-12-10 |
| F17 | Fora on AI | Fora supplies Sidekick (a help chatbot) and Via (drafts itineraries and client emails) at no cost. Advisors should use third-party AI only with clear data-handling terms, keep passport and payment data out of prompts, and check the host's data policy first. **No formal AI policy is published** | [ai-prompts](https://www.foratravel.com/join/resources/ai-prompts-for-travel-agents); [portal](https://intercom.help/join-us-help-center/en/articles/14303883-what-is-the-fora-portal) (21 Oct 2026, names Sidekick) | *excerpt* + fetched | 2026-12-10 |
| F18 | Fora API and data access | The Portal has a built-in CRM, an itinerary builder and Google Workspace. **No API, integration or export mechanism is published** | [portal](https://intercom.help/join-us-help-center/en/articles/14303883-what-is-the-fora-portal) | fetched | 2026-12-10 |
| F19 | Fora "concierge businesses" | The eligibility page does not mention them. Questions go to joinus@foratravel.com. The only place "concierge" appears is in "concierge fees" (F13) | [eligibility](https://intercom.help/join-us-help-center/en/articles/14302386-who-can-join-fora) | fetched | 2026-12-10 |
| F20 | Fora hotel programmes | The booking-platforms page names Virtuoso, Four Seasons Preferred Partner, Marriott STARS/Luminous, Hyatt Privé, Hilton Impresario and Fora Reserve. It does **not** name Rosewood, and does not say which tier unlocks which programme. Rosewood's preferred programme appears only on Fora marketing pages | [platforms](https://intercom.help/join-us-help-center/en/articles/14303861-what-booking-platforms-will-i-use) (21 May 2026); [Four Seasons](https://www.foratravel.com/partners/four-seasons) (*excerpt*) | fetched + *excerpt* | 2026-12-10 |
| F21 | Fora Florida SoT | Fora is registered in CA, FL and WA, and "Bond/trust requirements handled by Fora". Advisors give clients Fora's registration details. Running "a substantially separate business entity" is one reason to register independently, and an advisor who does so is "fully responsible" for it. The help article does not show a number. **FL No. ST43973** appears only in a search excerpt of a Fora advisor page, not confirmed on FDACS | [SoT](https://intercom.help/join-us-help-center/en/articles/14304345-seller-of-travel-what-you-need-to-know) ("updated this week"); [advisor page](https://www.foratravel.com/advisor/jason-gieniewski) (*excerpt*, 429) | fetched + *excerpt* | 2026-12-10 |
| F22 | Fora's founding year | Fora's own pages say it launched in 2021. The Phase IV line "Virtuoso member since 2018" **could not be verified**, so drop it | [Fora vs KHM](https://www.foratravel.com/join/resources/fora-vs-khm-travel-group) (*excerpt*) | *excerpt* | 2026-12-10 |
| D1 | DL fees | $500 onboarding, plus $500 for each added team advisor. $100 a quarter for technology (Travefy, SION). $600 every half-year if commission is below $8,000, after a 180-day grace period. $300 a quarter unless $40,000 is booked that quarter. A $650 monthly flat-fee option (100%) applies at $100k+ commission | [FAQ](https://departurelounge.com/departure-lounge-travel-advisor-faqs/) (published 19 May 2025) | fetched | 2026-12-10 |
| D2 | DL team contract | "commission split for teams working under one contract". The flat-fee option keeps 100% "for clients you have sourced" | [join](https://departurelounge.com/join-our-travel-advisor-team/) | fetched | 2026-12-10 |
| D3 | DL expectations | "first-year travel advisors are expected to achieve $250,000 to $500,000 in first-year sales". HAR lists a $160,000 minimum (third party, profile updated 24 Aug 2026) | [FAQ](https://departurelounge.com/departure-lounge-travel-advisor-faqs/); [HAR](https://hostagencyreviews.com/hosts/departure-lounge) | fetched | 2026-12-10 |
| D4 | DL leads | The official site says it "places" host-generated leads. HAR lists "Lead Belongs to: Host Agency". Ownership of clients the advisor sources, and what happens on exit, are unpublished | [join](https://departurelounge.com/join-our-travel-advisor-team/); [HAR](https://hostagencyreviews.com/hosts/departure-lounge) | fetched | 2026-12-10 |
| D5 | DL payouts | Monthly. Funds received by month-end are paid by the 17th of the following month, by direct deposit | [FAQ](https://departurelounge.com/departure-lounge-travel-advisor-faqs/) | fetched | 2026-12-10 |
| D6 | DL programmes | Virtuoso member. Names Four Seasons Preferred, Ritz-Carlton and Marriott STARS, Belmond Bellini Club, Rosewood's preferred programme "and more than a dozen" others | [programmes](https://departurelounge.com/how-why-to-work-with-us/) | fetched | 2026-12-10 |
| D7 | DL FL SoT, brand, AI, exclusivity, E&O | Not published on the official site. HAR shows "E&O Insurance Included" with no detail. The contact email is obfuscated on the page; phone (512) 322-9399 | [join](https://departurelounge.com/join-our-travel-advisor-team/); [HAR](https://hostagencyreviews.com/hosts/departure-lounge) | fetched | 2026-12-10 |
| G1 | GTN Travel MBA | 12 months, 20+ hours a week, 3-day in-person kickoff in Mooresville, NC, four cohorts a year. 70/30 during the programme, then 80–95% "depending on qualifications". For new advisors or those "under $200K in sales". **Tuition unpublished** | [MBA](https://www.giftedtravelnetwork.com/travel-mba) | fetched | 2026-12-10 |
| G2 | GTN experienced route | Apply-now offers the "Travel MBA program or ... membership as an experienced advisor". TBU Ascend is a 12-month self-guided programme and Accelerate is ongoing coaching. Every route goes through an application and an interview. Cost and split for both are unpublished | [apply](https://www.giftedtravelnetwork.com/apply-now); [TBU](https://www.giftedtravelnetwork.com/experienced-tbu); [Ascend](https://www.giftedtravelnetwork.com/blog/gifted-travel-network-announces-the-launch-of-ascend-a-new-growth-program-for-experienced-travel-advisors) (13 Apr 2026; joinus@giftedtravelnetwork.com) | fetched | 2026-12-10 |
| G3 | GTN programmes | 23 hotel programmes, including Four Seasons, Rosewood, Marriott STARS, Hyatt Privé, Mandarin Oriental Fan Club, Belmond Bellini, Peninsula and Rocco Forte. Virtuoso benefits are referenced on the TBU page. No tier restriction is stated | [partners](https://www.giftedtravelnetwork.com/our-partners) | fetched | 2026-12-10 |
| G4 | GTN SoT and payouts | **FL ST39093**, CA 2164892-40, WA UBI 603 308 394, now confirmed on GTN's own site. Payouts are twice monthly, when commission is received. Tools: Atriis, Sion, Travefy | [hosting](https://www.giftedtravelnetwork.com/hosting) | fetched | 2026-12-10 |
| G5 | GTN brand use, ownership, fees, AI, E&O | Not published | GTN pages above | fetched | 2026-12-10 |

## 2. Does Fora's published model permit Biluxr's model? The 14 points

**Two kinds of permission.** Fora publishes permission for an *independent advisor business brand*: an LLC with its own name, provided Fora affiliation stays visible. It publishes **nothing** that permits *automating against or redistributing Fora's systems, rates or partner content*. The first kind does not imply the second. Until Fora says otherwise in writing, assume all booking happens by hand in the Fora Portal, and that Fora Reserve, Virtuoso and partner rates, amenities and content may not be pulled into Biluxr's app.

| # | Point | Answer from Fora's own sources | Status |
|---|---|---|---|
| 1 | Biluxr entity and brand | An LLC is allowed and can receive payouts. A business name is allowed with "A Fora Travel Agency" or "Affiliated with Fora". Each advisor still gets an @fora.travel identity, and an LLC marketed independently is "likely not covered" by E&O. Whether Biluxr can *contract* as the company, rather than as an advisor's linked LLC, is not stated (F6, F9, F10) | Published in part. The contracting-party question must be asked |
| 2 | Separate annual membership fees | Concierge and planning fees are allowed, Fora takes no share, and own invoicing is permitted (F13). An annual membership covering non-travel services is **not addressed**. Fora also advises against fees on simple hotel bookings | Fees: published. Membership fees: unpublished, must be asked |
| 3 | Multiple staff accounts | One login per advisor. Several accounts can link to one LLC or bank account (F7). The formal team and brand route (Agencies) starts at about $3M in sales (F8). Whether there is a $299 fee per account, and whether Biluxr can oversee staff accounts, is not stated | Published in part |
| 4 | AI-assisted research and itinerary prep | Encouraged in Fora's resources, which offer Via and Sidekick at no cost. Third-party AI is acceptable only with clear data-handling terms and a check against the host's data policy (F17). No formal policy | Guidance only (excerpt). The policy must be asked |
| 5 | Integration with our application | Not addressed. Fora says Portal tools are "Fora-approved platforms" (F18) | Unpublished, must be asked |
| 6 | API or data access | None published (F18) | Unpublished, must be asked. Assume none |
| 7 | Booking and customer-data ownership | "The relationship remains with you" (the advisor). Bookings are not transferable between agencies. CRM export on switching is mentioned in an excerpt (F15, F16). It is not stated whether "you" means the LLC or the individual advisor | Ambiguous, must be asked |
| 8 | Supplier content usage | Logo and brand guidelines exist, but their rules are not published (F9). No rights to supplier or partner content are stated | Unpublished, must be asked |
| 9 | Preferred hotel benefits | Virtuoso, Four Seasons Preferred Partner, STARS, Hyatt Privé and Impresario are named. Rosewood appears only on marketing pages. Individual preferred-partner logins come at Pro ($100k). Day-one access at Certified tier is not stated (F4, F20) | Published in part. Day-one access must be asked |
| 10 | Florida SoT | Fora is registered in FL and handles the bond and trust. A "substantially separate business entity" may need its own registration (F21). Fla. Stat. 559.927, which bars an independent agent from receiving fees directly from the purchaser, suggests that Biluxr's membership fee requires Biluxr's own registration. Counsel must confirm | Published (Fora side). Biluxr side: counsel |
| 11 | Insurance | US claims against Fora only. $10k deductible. Personal, non-US and independently marketed LLC claims are excluded or at risk (F10) | Published |
| 12 | Commission and payout | 70/30, then 80/20 at $300k, and 90/10 at an inconsistent threshold. Paid on the 15th and 30th after the supplier pays, 14–90 days after travel (F2, F3, F12) | Published (two inconsistencies to confirm) |
| 13 | Termination and portability | Cancel any time with no penalty. Bookings generally stay with the agency. Notice periods, non-solicit, trailing commission and member portability are not published (F14, F15) | Published in part, must be asked |
| 14 | Deeper commercial relationship | The Agencies programme requires an existing team and about $3M+ in sales (F8). Below that, no route is published | Unpublished below $3M, must be asked |

## 3. Decision matrix: commercial compatibility

**Scoring.** Each criterion is scored 0–5, and total = Σ score × weight ÷ 5 (maximum 100). Terms that are unpublished score 2. A published term that conflicts with Biluxr's model scores 0–1.

| Criterion (weight) | Fora | Departure Lounge | GTN |
|---|---|---|---|
| Brand/entity (15) | **3**: LLC and business name allowed with affiliation. E&O at risk if the brand leads | 2: team contract exists, brand unpublished | 2: unpublished |
| Fee-charging permission (15) | **4**: concierge fees allowed, no Fora share. Membership fees unaddressed | 2: unpublished | 2: unpublished |
| Multi-staff (10) | 3: separate logins linked to one LLC. Team brand route only at about $3M | **4**: team contract, $500 per added advisor | 2: unpublished |
| Platform/AI freedom (10) | **3**: AI guidance, Via provided. No API | 2: Travefy/SION. AI unpublished | 2: Atriis/Sion/Travefy. AI unpublished |
| Data/client ownership on exit (15) | **3**: "remains with you", CRM export (excerpt). Exit terms unpublished | 1: host-owned leads (HAR). Exit unpublished | 2: unpublished |
| Preferred-programme access day one (10) | 4: Virtuoso, Four Seasons and 3 brand programmes named. Tier gating unstated | **5**: Virtuoso plus four key brand programmes and "a dozen" more | **5**: 23 programmes plus Virtuoso |
| Cost, year one (5) | **5**: $299 per advisor, no other fees | 3: about $900, rising to about $2,700 with admin charges | 2: tuition unpublished |
| Minimums and Virtuoso $200k pressure (10) | **4**: no quotas. Review only for personal-only bookings | 1: $250–500k first-year expectation, quarterly penalties | 3: no minimum; the MBA is built for advisors under $200k |
| FL SoT position (5) | 3: registered, number via excerpt only | 2: unpublished | 3: ST39093 published |
| Speed to first booking (5) | **4**: 5–10 minute application, Essentials course | 3: form, then contact if a fit | 2: cohort start, in-person kickoff |
| **Total (100)** | **70** | **50** | **49** |

Calculation: Fora 350 ÷ 5 = 70; Departure Lounge 250 ÷ 5 = 50; GTN 245 ÷ 5 = 49. A one-point gap between DL and GTN is within the error of scoring unpublished terms.

## 4. Recommendation

**Initial relationship: Fora, opened by the written-clarification inquiry (rank 1), not by an application.** Of the three, only Fora publishes positive answers on the points that most often stop a company like Biluxr: an entity brand, the right to charge clients fees without the host taking a share, several advisor accounts under one LLC, supplier-collect payments, no minimums, and leaving at any time. Its weaknesses are also published, so they can be planned for:
- E&O is conditional, so budget for Biluxr's own professional liability policy.
- Exclusivity applies, so no parallel host is possible.
- Day-one programme access is not stated per tier.
- No API exists, so booking stays manual in the Portal.

**Backup: GTN (rank 2 inquiry, sent at the same time as an information request).** DL's main conflicts with Biluxr's model are *published*: an expected $250–500k in first-year sales, quarterly admin charges, and host-owned leads per HAR. GTN's gaps are *unpublished*, so they may resolve in Biluxr's favour. Its Travel MBA is designed for advisors under $200k, which matches a pre-launch company, and it publishes its Florida registration and the widest programme list. This keeps the GTN cover note in `foundational-drafts.json` usable as later application material. Its fee wording (a directory figure of 70–90%) is superseded by GTN's official 70/30 during the MBA, then 80–95%.

**Departure Lounge stays third (rank 3 inquiry).** It moves to backup only if DL confirms in writing that Biluxr can hold the team contract, keep its member relationships on exit, and waive the first-year expectation, or if GTN's tuition or the MBA's time and kickoff requirements prove unworkable.

**Switch triggers from Fora to the backup:**
- Fora answers no on point 1 (a contracting entity with its own brand), point 2 (membership fees), or points 7 and 13 (member ownership and portability).
- Fora requires the Agencies programme ($3M) for more than one staff advisor.

**Sequence.** Send the inquiries, which are information only. Then form the LLC and EIN. Get counsel's view on Florida SoT for the membership fee, and an E&O quote. Only then does the founder apply, and only on written answers.

## 5. What NOT to assume

- **Brand permission ≠ automation permission.** Do not build any automated booking, scraping, rate display or amenity feed from the Fora Portal, Virtuoso or Fora Reserve into the Biluxr app without written permission. Member-facing benefits may be shown only after the hotel confirms them for that reservation (product-truth rule).
- **"The relationship remains with you" ≠ Biluxr owns members.** It may mean the individual advisor. Staff concierge contracts must assign member relationships and data to Biluxr, whatever the host says.
- **Concierge fees allowed ≠ a $15k–$180k membership is approved.** It is unaddressed, and it changes Biluxr's Florida SoT position.
- **One LLC with several logins ≠ a team or agency contract.** Fora's formal brand-led agency route starts at about $3M in sales.
- **Programme names on a host site ≠ day-one booking rights** for a new advisor at any host. Fora's per-partner logins are a Pro benefit.
- **Host E&O ≠ cover for Biluxr.** Fora excludes personal and non-US claims and doubts cover for independently marketed LLCs.
- **Fora's FL registration ≠ Biluxr's.** Assume Biluxr needs its own ($300 a year plus bond) until counsel says otherwise. ST43973 is not FDACS-verified.
- **Do not cite** "Fora, Virtuoso member since 2018" (unverified; Fora says it launched in 2021), nor DL's $160k (a third-party figure) as official.
- **Do not hold two hosts at once.** Fora's exclusivity makes the backup sequential, not parallel.

## 6. Changes since the 2026-12-09 verification

- **No core Fora term changed.** These all match: $299, 70/30 then 80/20 at $300k, exclusivity, supplier as merchant, cancel any time, the E&O affiliation rule and the $10k deductible.
- **Corrections to Phase IV:**
  1. Fora's booking-platforms help page does not name Rosewood. Rosewood appears only on marketing pages.
  2. "Virtuoso since 2018" is unverified.
  3. The eligibility page does not say concierge businesses should email joinus@; it simply gives joinus@ for any question.
- **Newly recorded today, likely published before 9 Dec:**
  - concierge fees are explicitly allowed with no Fora share (23 Sep 2026);
  - multiple advisor accounts can link to one LLC;
  - the Agencies programme at about $3M;
  - the 90/10 split, with an inconsistent threshold;
  - payouts on the 15th and 30th, with an inconsistent 14–60 or 14–90 day lag;
  - the E&O $3M shared limit and its exclusions;
  - the 14-day refund;
  - CRM export (excerpt);
  - Via and Sidekick AI;
  - FL ST43973 (excerpt).
- **Possibly changed this week.** Fora's SoT article shows "updated this week", but its content agrees with Phase IV.
- **GTN.** FL ST39093 is now confirmed on GTN's own site; Phase IV had it from HAR. The MBA eligibility "under $200K" was added.
- **DL.** No change. The FAQ is unchanged (published May 2025) and HAR still shows $160k. The DL email on the official pages is obfuscated, so the inquiry uses the address recorded on 9 Dec, which should be re-checked before sending.
