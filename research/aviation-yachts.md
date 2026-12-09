# Aviation, empty legs and yacht charter: distribution research

Verified 2026-12-08. Companion data: `aviation-yachts.json` (32 records: 21 aviation, 11 yachts). Every company named here is a research target. None is a Biluxr partner. Commission and cost figures appear only where the company publishes them; everything else is marked "Requires direct discussion". This is commercial research, not legal advice.

## 1. Recommended initial aviation operating model

**Start as a disclosed referral partner. Plan a move to Part 295 bona fide agent (agent of the member) once counsel confirms the path. Do not act as an indirect air carrier (principal) at launch.**

| Model | What Biluxr takes on | Fit now |
|---|---|---|
| **Referral partner.** A broker or operator contracts with and is paid by the member; Biluxr earns a disclosed fee. | Truthful marketing, fee disclosure, vetting. Possible Part 295 and Florida Seller of Travel exposure (§5). | **Recommended** |
| **Bona fide agent (Part 295).** Biluxr arranges under the member's express authority. | §295.23 advertising, §295.24 disclosures, §295.26 refunds, §295.50 prohibitions, operator diligence, E&O insurance, possible FET exposure. | Phase 2 |
| **Indirect air carrier (principal).** Biluxr resells in its own name. | All of the above plus contract and refund liability, client funds, chargebacks, FET collection (NBAA). | Not advised |
| **Avinode member broker.** | KYB, $740–$2,119/month on prepaid 6–12 month terms, data limits; charter must be "a significant, public part" of the business. | Not eligible yet |
| **Direct operator agreements.** | AOC, D085, insurance and audit diligence. Biluxr remains a broker toward the member unless it only refers. | Paired with referral |

Why referral first: Biluxr has no members, charter history or insurance. Referral keeps operational control and funds with certificated parties. The product can show "quoted by" and "confirmed by [named party]" without implying Biluxr operates aircraft. Biluxr should still use the §295.23 statement and avoid the §295.50 practices voluntarily.

## 2. Empty-leg data: what can actually be obtained

| Source | Access | Freshness | Usage rights |
|---|---|---|---|
| Avinode Marketplace / API | Members only. API access for members in good standing, from the Ultimate tier ($2,119/month) plus an API subscription. Sandbox once an integration starts. | Searched on demand. No published refresh rate for postings. | No operator names, tail numbers or identifying images without Avinode approval. No storing results or building a database. End clients cannot send RFQs to operators directly. "Empty leg postings do not represent Scheduled Flights." |
| Avi-Go Empty Leg API | Commercial. 7-day free sandbox, then a one-time setup fee and a monthly subscription (prices not published). Needs custom development. | Vendor claims "real-time"; refresh terms agreed per customer. | Licence not published. Operator confirms price and availability before booking. |
| FL3XX (operator software) | Through the operator, under FL3XX partner agreement, developer terms, NDA and DPA. | Only legs the operator enables one by one. | Operator-controlled. The most authoritative data, but one fleet at a time. |
| XO marketplace | Closed. Operators sell empty legs by the seat inside XO. | n/a | No third-party feed found. |
| Air Charter Service | Register routes with a specialist and receive alerts. | Ad hoc | No feed. |
| Jettly API | Page blocked to automated retrieval. | Unknown | Unknown |

What is realistic: no source offers pre-launch Biluxr a feed with clear rights to show operator-identified empty legs to members. Legs move or vanish when the originating trip changes, and prices are often missing. Start with **staff-only route alerts** (brokers, then an Avi-Go trial under written licence). Show a member a leg only after a named broker or operator confirms it in writing, labelled "subject to operator confirmation". Per-seat resale falls outside Part 295, which covers single-entity charter only (§295.5(h)). Counsel should review it (inference).

## 3. First three aviation relationships

1. **Linear Air, Travel Partner Program.** The only fully published concierge-relevant terms found: 5% to 8% of eligible completed charter revenue by calendar-year tier, paid by ACH within 30 days after the flight and cleared payment. No fees stated. Linear does operator due diligence and handles payment. To confirm: that a membership company qualifies, Linear's Part 295 capacity, and its audit standard.
2. **Wheels Up agency programme (through Delta Pro).** "Incentive programs for agents" (rates not public) and a dedicated agency team (agency@wheelsup.com). Wheels Up discloses its structure: bona fide agent for the charterer, or direct air carrier when its own certificate operates. Wheels Up Private Jets LLC is on the FAA Part 135 list.
3. **Presidential Aviation (Fort Lauderdale), direct operator.** On the FAA Part 135 list (9PVA, South Florida CHDO SO19, 14 aircraft rows). The company states ARGUS Platinum, Wyvern Wingman and IS-BAO Stage 2. Use it for local departures. Collect AOC, D085, insurance certificates and audit reports. Alternate: Fly Alliance, Inc. (3GJA, same self-stated audits, Miami location listed).

Phase 2: Avinode (once eligible), Avi-Go (staff tool), Air Charter Service (groups, international), Magellan "Certified Advisor" (terms unknown). VistaJet, NetJets and Flexjet publish no third-party distribution, only member referral or brand-benefit partnerships. Status: PrivateFly is now FXAIR (Flexjet sister company). Victor was sold to Aviation Investment Group in 2023; its current status is unverified. Blade's passenger business has been a Joby subsidiary since August 2025, with no verified Miami service.

## 4. First two yacht relationships

1. **Northrop & Johnson.** Fort Lauderdale, Palm Beach and Naples offices. Focus on 98 ft+ yachts. The firm cites first-hand knowledge of U.S. regulations, which matters given the Passenger Vessel Services Act (PVSA) and USCG limits below.
2. **Camper & Nicholsons.** Miami office (33131) plus Fort Lauderdale and Palm Beach. Publishes member-ready terms: APA "typically 30–40%" of the charter fee with unused funds returned, a 50% deposit, and the balance plus APA due one month before embarkation.

Alternates: Fraser (Fort Lauderdale charter team, brand-partner programme) and Burgess (Miami, Palm Beach). Referral terms at all four require direct discussion. For group events only: *Biscayne Lady* (USCG PSIX: Passenger (Inspected)). Not recommended: Boatsetter (peer-to-peer) and YachtSys (bareboat fleets). Ankor (limited to "Retail Agents") is Phase 2.

## 5. Regulatory notes (sources in JSON evidence)

### Air charter brokers: 14 CFR Part 295 (in force since Feb 14, 2019)
- **Definitions (§295.5).** An *air charter broker* holds out, sells or arranges single-entity charter, as an indirect air carrier (principal) or as a *bona fide agent* of the charterer or the carrier. The *direct air carrier* holds operational control.
- **§295.20.** Sell only carriers with DOT economic and FAA safety authority.
- **Advertising (§295.23).** All solicitations, web pages included, must state "clearly and conspicuously" that the broker is an air charter broker, not a direct air carrier, and that a licensed direct air carrier provides the service.
- **Disclosures (§295.24).** Before contract: the operator's name and DBAs, the broker's capacity, and liability insurance with limits. On request: relationships with the carrier, total cost, third-party fees. Late or changed information gives the charterer a right to cancel with a full refund.
- **Refunds (§295.26).** Prompt. Credit cards per 14 CFR 374.3 / 12 CFR 226; cash and check within 20 days.
- **§295.50.** Prohibits implying direct-carrier status; misrepresenting safety, certification or **audit standards**; claiming an arrangement without a binding operator commitment. Violations fall under 49 U.S.C. 41712 and carry civil penalties.
- **Not required.** Registration (NBAA Q&A), insurance (disclosure only), escrow. NBAA recommends E&O cover and documented operator due diligence.

### Operator verification
- The FAA Part 135 Operators and Aircraft List (weekly spreadsheet) lets you check operator and N-number authority; AVInfo searches by DBA; if something is missing, ask the FSDO. NBAA: obtain the AOC and **D085** aircraft list and never book a tail that is not on it.
- **ARGUS** (operator registry; Certified Charter Broker audit, on-site every two years), **Wyvern** (Wingman operators and brokers) and **IS-BAO** (IBAC's voluntary SMS standard) are voluntary signals. Under §295.50(b)(7), Biluxr must verify each claim with the auditor before repeating it.

### Florida Seller of Travel (Fla. Stat. ch. 559, Part XI)
"Seller of travel" includes any business "offering membership in a travel club or travel services for an advance fee or payment". That can describe Biluxr's paid membership. Registration is annual, costs $300 per year per registration, and requires a bond. Advertisements must carry the registration statement. Direct federally regulated carriers are exempt (§559.935); brokers are not listed as exempt. XO shows a Florida Seller of Travel number. **This is a priority question for counsel.**

### Yachts
- **PVSA (46 U.S.C. 55103).** Carrying passengers between U.S. points requires a coastwise-qualified vessel (U.S.-citizen owned, coastwise endorsement); the penalty is $300 per passenger. Foreign-flag superyachts therefore typically run Miami–Bahamas itineraries rather than Miami-to-Miami trips, subject to CBP rulings (inference).
- **USCG (46 U.S.C. 2101).** Under 100 GT: more than 6 passengers with one paying, or chartered with crew and more than 6, makes a *small passenger vessel*, which needs inspection and a COI. With no crew provided, the line is more than 12. The uninspected "6-pack" is run by an OUPV-licensed captain. From 100 GT, an uninspected vessel may carry up to 12. Owner-supplied crew makes a "bareboat" deal a crewed charter. Verify vessels in USCG PSIX.
- **Florida.** Ch. 326 licenses yacht *sales* brokers and does not reach charter-only arrangers on its face (counsel to confirm). Seller of Travel may apply.
- **MYBA.** The standard agreement for large crewed yachts. Membership is for "confirmed, established" brokers (entry fee EUR 500, annual fee EUR 300–1,000). **APA** is an advance on running costs (fuel, food, dockage) that the captain accounts for, with unused funds refunded.

## 6. Questions for aviation counsel

1. If Biluxr only introduces members to a Part 295 broker or Part 135 operator and receives a fee, is Biluxr itself an "air charter broker" as a bona fide agent under §295.5(b)–(c)? Which activities (quoting, collecting preferences, relaying confirmations) cross the line?
2. Does a paid membership that includes aviation arranging make Biluxr a "seller of travel" or "travel club" under Fla. Stat. 559.927(11)? What bond and registration apply, and is there any exemption?
3. Must the §295.23 statement appear on member-facing app screens and emails even in the referral model? What wording?
4. How should referral fees be disclosed to members (§295.24(a)(3) and §295.50(b)(6)) so that no conflict of interest is implied?
5. Under the agent model, can Biluxr collect member funds without becoming a principal? What refund timing and holding structure does §295.26 require? Should funds be held in trust or escrow?
6. Federal excise tax: when would Biluxr be primarily or secondarily liable for collection or remittance?
7. Minimum insurance (E&O, contingent aviation liability) for each model, and the exact §295.24(a)(6) disclosure wording.
8. Can Biluxr show empty legs from Avinode or Avi-Go, and under what wording, to avoid §295.50(b)(8) (claiming a flight is arranged without a binding commitment)? Are per-seat empty-leg sales ever lawful for Biluxr without Part 380 authority?
9. Can Biluxr state an operator's ARGUS, Wyvern or IS-BAO status without breaching §295.50(b)(7)? What verification record should it keep?
10. Contract template: required clauses with operators (operational control, D085, insurance naming, cancellation pass-through) and with members (capacity statement, cancellation and refunds).
11. Does selling or recommending foreign-flag yacht charters raise PVSA exposure for Biluxr as an arranger, and what itinerary checks should be made before referral?
