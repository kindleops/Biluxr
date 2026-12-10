# Legal review package: questions for counsel

Prepared 2026-12-10. **These are questions for qualified counsel, not legal advice.** Nothing here clears any activity. Each statutory statement links to the official text: Florida statutes are the 2026 edition at flsenate.gov, federal rules come from eCFR, govinfo or uscode. It builds on `../regulatory-and-competitors.md`, `phase4/launch-costs.md` and `phase4/aviation-model.md` §5–6, and does not repeat them.

## 0. Corrections and updates to earlier research

1. **The "independent agent" filing is in s. 559.928(3), not s. 559.935.** The definition is in [559.927(5)](https://www.flsenate.gov/Laws/Statutes/2026/559.927). [559.935](https://www.flsenate.gov/Laws/Statutes/2026/559.935) lists exemptions and contains no independent-agent exemption. An independent agent is not exempt from the Act; it files ($50) instead of registering and bonding, and remains subject to [559.9335](https://www.flsenate.gov/Laws/Statutes/2026/559.9335) ("any seller of travel, independent agent…").
2. **Florida Digital Bill of Rights.** The $1bn "controller" test ([501.702](https://www.flsenate.gov/Laws/Statutes/2026/501.702)) does not cover everything. [501.715](https://www.flsenate.gov/Laws/Statutes/2026/501.715) applies to *any* for-profit entity that does business in Florida and collects personal data. Such an entity may not sell sensitive data without prior consent, and must post a notice if it does.
3. **CCPA threshold.** $26,625,000 for 2025–2026. It rises to **$28,488,750 from 1 Jan 2027** ([CPPA, posted 8 Dec 2026](https://cppa.ca.gov/regulations/cpi_adjustment.html)).
4. **FTC click-to-cancel.** The 2024 amendments were vacated by the Eighth Circuit in July 2025, so the 1973 prenotification rule is back in force. The FTC began new rulemaking with an ANPRM on 13 Mar 2026; comments closed 13 Apr 2026 ([91 FR 12318](https://www.govinfo.gov/content/pkg/FR-2026-03-13/html/2026-04952.htm)). No proposed rule was found as of 2026-12-10.
5. **Delaware LLC annual tax is $400**, not $300 ([6 Del. C. 18-1107(b)](https://delcode.delaware.gov/title6/c018/sc11/index.html); [Division instructions](https://corp.delaware.gov/alt-entitytaxinstructions/)). The Division FAQ still says $300; confirm.

---

## 1. Entity and formation

Four layers. Each is a separate filing. Florida incorporation is **not** assumed.

| Layer | What it is | Authority / cost | Depends on |
|---|---|---|---|
| **Formation state** | Where the entity is organised (Florida, Delaware or elsewhere). Possibly a subsidiary or sister of "Luxor International", whose jurisdiction and structure are unknown. | FL LLC: $100 + $25 registered agent; annual report $138.75, or $538.75 if filed after 1 May ([Sunbiz LLC fees](https://dos.fl.gov/sunbiz/forms/fees/llc-fees/)). DE LLC: $70 statutory filing fee ([18-1105(a)(3)](https://delcode.delaware.gov/title6/c018/sc11/index.html)), $400 annual tax due 1 June, $200 late penalty ([instructions](https://corp.delaware.gov/alt-entitytaxinstructions/)). | Ownership decision |
| **Foreign qualification in Florida** | Needed if formed outside Florida and "transacting business" here. A Miami office and staff serving members almost certainly qualify; counsel to confirm. | Foreign LLC: certificate of authority with a home-state certificate of existence no older than 90 days ([605.0902](https://www.flsenate.gov/Laws/Statutes/2026/605.0902)); $125 ([Sunbiz](https://dos.fl.gov/sunbiz/forms/fees/llc-fees/)). Foreign corporation: [607.1501](https://www.flsenate.gov/Laws/Statutes/2026/607.1501). Safe-harbour activities: [605.0905](https://www.flsenate.gov/Laws/Statutes/2026/605.0905). | Formation |
| **Travel registration (FDACS)** | Florida Seller of Travel registration, independent-agent filing or exemption letter (see §2). | The application must state domestic or foreign status, state and date of incorporation, charter number, Florida registration date if foreign, owners and officers, other entities the owners used to sell travel in the last 5 years, independent agents, bond, and the [559.9285](https://www.flsenate.gov/Laws/Statutes/2026/559.9285) certification ([559.928(1)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)). | Formation + foreign qualification |
| **Local** | Miami-Dade County local business tax receipt **and** City of Miami BTR. The City usually requires a Certificate of Use first. | Both need the FDACS certificate or exemption letter shown first ([559.928(4)](https://www.flsenate.gov/Laws/Statutes/2026/559.928), [559.935(6)](https://www.flsenate.gov/Laws/Statutes/2026/559.935), [205.194](https://www.flsenate.gov/Laws/Statutes/2026/205.194)); [City of Miami BTR](https://www.miami.gov/Business-Licenses/Business-Licensing/Get-a-Business-Tax-Receipt-BTR); [Miami-Dade LBT](https://www8.miamidade.gov/global/service.page?Mduid_service=ser149979632911111). | FDACS |

**Order:** form the entity, qualify it in Florida if needed, get the EIN, then FDACS, then the County and City receipts. Only then accept supplier terms (Blacklane, Fora) and take any fee.

**Counsel questions: entity**
- E1. Which formation state and entity type (LLC or corporation, single- or multi-member), given the planned owners, investors and tax position? Should travel and charter-referral activity sit in a separate subsidiary from the membership business?
- E2. If Luxor International (structure unknown) owns or controls the operating entity, three things follow. Its owners' other travel entities must be disclosed ([559.928(1)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)). A registration is not valid for an affiliate ([559.928(6)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)). The affiliate exemption needs *identical* ownership with an ARC-exempt seller ([559.935(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.935)). Does any of this help or constrain the structure?
- E3. Will the membership be sold under a trade name? If so, does a Florida fictitious-name registration apply, and must the Seller of Travel statement in contracts and ads use the registered name ([559.928(5)–(6)](https://www.flsenate.gov/Laws/Statutes/2026/559.928))?
- E4. Does the entity need to be registered with FDACS before any pre-launch or waitlist marketing? That depends on whether the marketing is an "offer for sale" under [559.927(6)](https://www.flsenate.gov/Laws/Statutes/2026/559.927).

---

## 2. Florida Seller of Travel: reconciling the pathways

**Statutory anchors** ([559.927](https://www.flsenate.gov/Laws/Statutes/2026/559.927)):
- **Seller of travel (11):** "includes any business entity offering membership in a travel club or travel services for an advance fee or payment, even if no travel contracts… are sold". It excludes "third parties who may offer prearranged travel or tourist-related services, but do not participate in travel fulfillment".
- **"Prearranged travel or tourist-related services" (7):** includes "car rentals, lodging, transfers" for which a purchaser "contracts or pays before or after departure".
- **Independent agent (5):** solicits on behalf of a seller of travel under a written contract with a seller "operating in compliance with this part". It "does not receive a fee, commission, or other valuable consideration directly from the purchaser for the sale of travel", holds no unissued ticket stock, and cannot issue tickets or travel documents.
- **559.928(3) adds two points.** It repeats the definition, but with "for the seller of travel" in place of "for the sale of travel". It also excludes affiliates and employees of the seller of travel. Each independent agent files annually, before doing business, giving name, trade name, addresses and every seller represented; the fee is $50 ([559.928(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)).
- **Registration costs** $300 a year ([559.928(2)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)). The bond is up to $25,000, or $50,000 if vacation certificates are offered; it can be waived only after 5 compliant years ([559.929](https://www.flsenate.gov/Laws/Statutes/2026/559.929)).
- Operating without registration or an exemption is a violation ([559.9335(1)–(2)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335)). It carries civil penalties ([559.936](https://www.flsenate.gov/Laws/Statutes/2026/559.936)) and is a first-degree misdemeanour ([559.937](https://www.flsenate.gov/Laws/Statutes/2026/559.937)).

### Pathway table

| Pathway | Basis | Key conditions | Cost | May take money from members? | Fit with a paid-membership Biluxr |
|---|---|---|---|---|---|
| **A. Full registration (Biluxr entity)** | [559.928(1)–(2)](https://www.flsenate.gov/Laws/Statutes/2026/559.928), [559.929](https://www.flsenate.gov/Laws/Statutes/2026/559.929) | Annual registration, bond, 559.9285 certification, registration number on every contract and ad, list of independent agents | $300/yr + bond up to $25k (premium ~$250–$500/yr per `launch-costs.md`) | Yes | **Likely required**: the travel-club and advance-fee clause in 559.927(11). Counsel to confirm. |
| **B. Independent agent of a host (e.g., Fora)** | [559.927(5)](https://www.flsenate.gov/Laws/Statutes/2026/559.927), [559.928(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.928) | Written contract with a compliant seller; **no fee, commission or other consideration directly from the purchaser**; no ticket stock; cannot issue documents; not an affiliate or employee of the seller | $50/yr per agent; no bond | **No** | **Not available to Biluxr while it collects membership fees directly**, if the fee is consideration "for the sale of travel" or "for the seller of travel". Possibly available to individual advisors who take nothing from members. Counsel to confirm. |
| **C. Host's bona fide employee** | [559.935(1)(a)](https://www.flsenate.gov/Laws/Statutes/2026/559.935) | Employee "engaged solely in the business of her or his employer" | — | — | No. Fora advisors are contractors (Phase IV research), and Biluxr staff work for Biluxr. |
| **D. ARC 3-year exemption** | [559.935(2)(a)](https://www.flsenate.gov/Laws/Statutes/2026/559.935) | 3 consecutive years of direct ARC contracting under the same ownership; no vacation certificates | Exemption letter | Yes | No: Biluxr has no ARC history. |
| **E. Affiliate of an exempt seller** | [559.935(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.935) | Identical ownership, control and voting percentages with a seller exempt under (2) | Exemption letter | Yes | Only if Luxor International were such a seller with identical ownership. Unknown; unlikely. |
| **F. Other 559.935(1) exemptions** | [559.935(1)(b)–(i)](https://www.flsenate.gov/Laws/Statutes/2026/559.935) | Carriers, hotels, timeshare, vehicle rental, own or employee or financially-related travel, dive | — | — | None fits travel for members. |
| **G. "No fulfillment" third party** | [559.927(11)](https://www.flsenate.gov/Laws/Statutes/2026/559.927) last sentence | Offers travel but does not take part in fulfilment | — | — | Hard to square with a concierge that arranges and manages trips. Counsel question. |
| **H. Structural split** | Untested | A membership entity sells only non-travel services; travel is sold by the host, with advisors as independent agents | — | — | Speculative. The travel-club clause covers "travel services for an advance fee", so substance likely governs. Counsel question. |

### Direct answers to the brief (from statute text; counsel to confirm)

- **Requirements for the independent-agent filing.** A written contract with a seller of travel "operating in compliance with this part"; no fee from purchasers; no ticket stock; no issuing ability; not an affiliate or employee of the seller. The annual application must be filed *before* doing business; the fee is $50 ([559.928(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)).
  - FDACS says independent sales agents are not eligible for the military fee waiver ([FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel)).
  - The registering seller must list all authorized independent agents ([FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel/What-is-required-for-registration)).
  - The form is FDACS-10211; filing is moving to [consumercompliance.fdacs.gov](https://consumercompliance.fdacs.gov/Business-Search/).
- **Must the host be a registered Florida seller of travel?** The statute says the host must be "operating in compliance with this part", meaning registered *or* exempt. It does not literally say "registered". Fora states it is registered in Florida (below).
- **May an independent agent take payment from customers?** No. It may not receive any "fee, commission, or other valuable consideration directly from the purchaser".
- **Can an entity be an independent agent?** The definition uses "a person" and "his or her". Florida's general definition of "person" includes firms and corporations ([1.01(3)](https://www.flsenate.gov/Laws/Statutes/2026/1.01)), and the filing asks for a "legal business or trade name". So an entity appears able to file, but counsel must confirm. Even so, an entity that collects membership fees fails the no-consideration condition.
- **Does a separate membership or concierge fee change the analysis? Likely yes; flag for counsel.** Four reasons:
  - (i) It is the "advance fee" that brings a "travel club or travel services" business within 559.927(11).
  - (ii) It is probably "valuable consideration directly from the purchaser", which rules out pathway B.
  - (iii) Undated travel entitlements bundled into tiers could make the membership a "vacation certificate" ([559.927(14)](https://www.flsenate.gov/Laws/Statutes/2026/559.927)). That brings a $50k bond, document submission ([559.9295](https://www.flsenate.gov/Laws/Statutes/2026/559.9295)) and 30-day cancellation and refund rights ([559.933](https://www.flsenate.gov/Laws/Statutes/2026/559.933)).
  - (iv) Any nonrefundable cancellation policy must be disclosed *before* the fee is accepted ([559.9335(10)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335)).

  Whether a fee priced and documented as payment only for non-travel services avoids (i)–(ii) is an open question for counsel.

### Is Fora Travel a registered Florida seller of travel?

- **Fora's own help centre.** For Florida: "Requires registration", "Fora is registered", "Bond/trust requirements handled by Fora". It gives no number: "Registration information is provided during onboarding and available from support". Advisors operating "a substantially separate business entity" may register independently ([Fora SoT article](https://intercom.help/join-us-help-center/en/articles/14304345-seller-of-travel-what-you-need-to-know), "updated this week", fetched 2026-12-10).
- **Registration number found: ST43973**, as published by a Fora-hosted advisor: "Advisor is hosted by and affiliated with Fora Travel, a CA, FL and WA Seller of Travel, Agency #33520476" and "Florida - Seller of Travel Registration No. ST43973" ([Elizabeth Hills Travel terms](https://app.tern.travel/public/terms_of_service/irMwaaFJNh02AFLzX46AvQ), updated 23 Feb 2025). This is consistent with `hospitality-decision.md` F21.
- **Not verified on FDACS.** The new [FDACS License Lookup](https://consumercompliance.fdacs.gov/Business-Search/) returned "No licenses found" for every automated query, including the generic "Travel", which suggests the search does not work for automated requests. FDACS notes that records are still being migrated. The legacy lookup returned HTTP 503. **Action:** search both FDACS databases by hand for "Fora" and ST43973, or get the number from Fora in writing.
- **Note:** Fora's registration covers Fora's sales. It does not register Biluxr's membership (pathway A vs. B).

---

## 3. Counsel questions by topic

### Seller of travel
1. Does Biluxr's paid annual membership make it a "seller of travel" under the travel-club and advance-fee clause ([559.927(11)](https://www.flsenate.gov/Laws/Statutes/2026/559.927)), even if every booking is made and paid through a host or supplier?
2. Is any route open to Biluxr other than full registration (pathways B, G, H)? If not, please confirm in writing that Biluxr should register before it markets or takes any fee.
3. Do the planned tiers include anything that is a "vacation certificate" ([559.927(14)](https://www.flsenate.gov/Laws/Statutes/2026/559.927))? What drafting keeps them out?
4. Does Biluxr need other states' seller-of-travel registrations (e.g., CA, WA, HI per `regulatory-and-competitors.md`) for out-of-state members, or should it geo-limit at launch?
5. What wording should replace "(NAME OF FIRM) is registered with the State of Florida as a Seller of Travel. Registration No. ___" ([559.928(5)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)), and on which surfaces must it appear: site, app, emails, membership agreement, supplier outreach?

### Independent advisor arrangements
6. If Biluxr employees are also individual Fora advisors, who is the "purchaser"'s counterparty for each booking? Can those staff be independent agents of Fora while Biluxr, their employer, collects membership fees? Does [559.928(3)](https://www.flsenate.gov/Laws/Statutes/2026/559.928)'s affiliate and employee exclusion matter here?
7. If Biluxr registers as a seller of travel, can its staff still book as Fora advisors (Fora exclusivity), or does Biluxr's own registration make it the "substantially separate business entity" Fora describes? Which entity's registration number goes on which document?
8. Do commission payouts from Fora to Biluxr LLC, rather than to the advisor, change the analysis?

### Host agency coverage (E&O)
9. Does the host's E&O cover Biluxr the company, its non-advisor staff, and concierge work outside travel? Fora's cover depends on a visible Fora affiliation (Phase IV research). Must Biluxr also hold its own E&O?
10. Which host-agreement terms must be fixed before signing: client and data ownership on exit, non-solicit, client-facing use of the Biluxr name, indemnities, and notice of breaches affecting Biluxr members? FIPA sets 10 days for third-party agents to notify the covered entity ([501.171(6)](https://www.flsenate.gov/Laws/Statutes/2026/501.171)).

### Annual membership fees
11. Can the initiation and annual fees ($15k / $60k / $180k hypotheses) be partly or wholly nonrefundable? How must that be disclosed to satisfy [559.9335(10)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335) and [559.936(5)](https://www.flsenate.gov/Laws/Statutes/2026/559.936), which voids waivers of the Act unless "necessitated by contractual arrangements with travel service suppliers and fully disclosed"?
12. Should the membership agreement allocate the fee between travel and non-travel services, and would that allocation matter under 559.927?
13. Florida sales tax on the membership fee: carried over from `regulatory-and-competitors.md` Q16–19 (accountant).

### Air charter: referral vs. brokerage (14 CFR Part 295)
Definitions: an **air charter broker** "as an indirect air carrier, foreign indirect air carrier, or a bona fide agent, holds out, sells, or arranges single entity charter air transportation" ([295.5(b)](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-295)). A **bona fide agent** acts for a charterer or a direct air carrier that "has appointed or authorized such agent" (295.5(c)). An **indirect air carrier** acts "as a principal" and contracts separately with direct carriers (295.5(g)). Applicability: any person who "holds out, sells or undertakes to arrange" such transportation (295.3). DOT keeps no broker registry ([83 FR 46874](https://www.govinfo.gov/content/pkg/FR-2018-09-17/pdf/2018-18345.pdf)). Violations are unfair or deceptive practices under 49 U.S.C. 41712 (295.50(a)).

14. Which of these acts would make Biluxr an air charter broker? Please rule on each, alone and in combination:
    - (a) listing "private aviation" as a membership service (holding out);
    - (b) taking the member's brief;
    - (c) passing it to one Part 295 broker (e.g., Linear) and relaying quotes;
    - (d) comparing quotes from several brokers;
    - (e) relaying the member's acceptance;
    - (f) receiving a commission from the broker after the flight;
    - (g) collecting any charter money.
15. If Biluxr acts for the member, is it a bona fide agent "of the charterer", with the 295.24(a)(3) relationship disclosure? Is an agent of another broker (as opposed to a direct carrier) outside 295.5(c), and what follows from that?
16. Does collecting charter payment make Biluxr a principal, that is, an indirect air carrier (295.5(g))? What refund duties follow (295.26)?
17. Must the [295.23](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-295) advertising statement appear on Biluxr's site, app and emails even in a pure-referral model? Please give approved wording. (See also `aviation-model.md` §6, Q1–Q3; not repeated.)
18. Is a member's private flight arranged through Biluxr also "prearranged travel" for Florida Seller of Travel purposes ([559.927(6)–(7)](https://www.flsenate.gov/Laws/Statutes/2026/559.927))?

### Yacht charter referrals (question level only)
Definitions in [46 U.S.C. 2101](https://www.law.cornell.edu/uscode/text/46/2101):
- **"passenger for hire"** (32): consideration "contributed as a condition of carriage… whether directly or indirectly flowing to the owner, charterer, operator, agent, or any other person having an interest in the vessel";
- **"small passenger vessel"** (49): under 100 GT, more than 6 passengers with one for hire, or more than 6 if chartered with crew, or more than 12 if chartered without crew;
- **"uninspected passenger vessel"** (55).

19. Could Biluxr's referral commission, or the membership fee itself, count as consideration flowing "indirectly" to an "agent… having an interest in the vessel", and so turn a guest into a passenger for hire?
20. What must Biluxr verify before referring members? Candidates: Certificate of Inspection or bareboat structure, master's credential, flag, insurance, and PVSA coastwise status for U.S.-to-U.S. trips ([46 U.S.C. 55103](https://www.law.cornell.edu/uscode/text/46/55103)).
21. USCG enforcement releases say a charter stops being "bareboat" when the owner dictates the captain ([USCG press releases](https://www.news.uscg.mil/Press-Releases/Article/4077268/coast-guard-sector-miami-partners-stop-12-illegal-charters-2-violated-federal-o/); not fetched, HTTP 403). Can Biluxr staff suggest captains at all on a bareboat charter?
22. Should yacht work be referral-only to licensed brokers, with no Biluxr payment flow? Does a charter commission create liability for Biluxr?

### Insurance
23. Which limits suit UHNW members for E&O (concierge, sourcing and events, not only travel), general liability and cyber? Should Biluxr carry non-owned aircraft liability, or disclose that it has none under [295.24(a)(6)](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-295)?
24. Is marine or charter-referral liability excluded from standard E&O forms?

### Merchant of record and payment flows
25. Confirm that Biluxr is not merchant of record for hotel stays booked through Fora (supplier MoR). Can that be documented in member terms?
26. Blacklane charges the card on file chosen by the agency: agency card, client card or invoice ([Blacklane payment options](https://help.blacklane.com/en/articles/2693903-which-payment-options-are-available)). If Biluxr pays rides on its own card and recharges members, does it then (a) collect travel money, (b) need trust handling, (c) raise Florida ch. 560 money-transmission questions, or (d) affect the "vacation certificate" 10-business-day remittance test ([559.927(14)](https://www.flsenate.gov/Laws/Statutes/2026/559.927))? Is a member's own card on file the safer default?
27. Stripe hosted checkout for membership fees only: anything to watch, such as descriptor, refund handling, or card-network renewal rules?

### Consumer protection (FDUTPA)
28. [501.204](https://www.flsenate.gov/Laws/Statutes/2026/501.204) bars unfair or deceptive acts and follows FTC Act s. 5 interpretations. Which marketing claims carry most risk? Candidates: "access", upgrades "subject to availability", partner names before signed agreements, and response-time promises. Also relevant: [559.9335(9)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335) (misrepresenting amenities and rights) and [559.9335(16)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335), which bars using registered trademarks (e.g., Blacklane's, Fora's) in promotional materials without written authorization.
29. Where and how must supplier commissions and referral fees be disclosed to members?

### Auto-renewal
30. Would an auto-renewing annual membership be a "service contract" sold to a "consumer" under [501.165](https://www.flsenate.gov/Laws/Statutes/2026/501.165)? "Consumer" excludes individuals contracting for business purposes, which matters for family-office or company-paid memberships. If it applies:
    - the renewal term must be disclosed clearly and conspicuously;
    - written or electronic notice is due 30–60 days before the cancellation deadline;
    - members must be able to cancel "in the same manner, and by the same means" as they joined;
    - a violation voids the renewal provision ([501.165(2)(f)](https://www.flsenate.gov/Laws/Statutes/2026/501.165)).
31. ROSCA ([15 U.S.C. 8403](https://www.law.cornell.edu/uscode/text/15/8403)) covers online negative-option sales: clear disclosure, express informed consent, and simple cancellation. Does it apply to a Stripe-hosted membership sale? The FTC's 2024 click-to-cancel amendments are vacated, and new rulemaking is only at the ANPRM stage ([91 FR 12318](https://www.govinfo.gov/content/pkg/FR-2026-03-13/html/2026-04952.htm)). Should Biluxr design to the vacated standard anyway, given state laws?
32. Is a manual annual renewal, invoiced by ACH or wire, a simpler compliance position than auto-renewal for this price point?

### Refund policies
33. Member-facing pass-through of supplier terms: Blacklane (free cancellation more than 1 hour out; no-show charged in full, per [Terms](https://www.blacklane.com/en/terms/) §4.6), Linear (credit, not refund, more than 48 hours out), hotels. How must Biluxr present these so that [559.9335(7), (10)](https://www.flsenate.gov/Laws/Statutes/2026/559.9335) and FDUTPA are satisfied?
34. What pro-rating rule applies to mid-term cancellation of the membership itself?

### International suppliers
35. **Blacklane:** which terms bind an agency account? The global T&Cs (Blacklane GmbH, German law, Berlin jurisdiction) or the US Guest Terms (Blacklane North America Inc.)? The US terms impose AAA arbitration in New York and a class-action waiver on "any person on behalf of whom you make a booking", and say accounts may not be used "on behalf of third parties" ([US Guest Terms](https://www.blacklane.com/en/US-guest-terms/), rev. 25 Feb 2025). Can Biluxr accept these for members? Must members be told before a booking?
36. For European suppliers (e.g., Le Collectionist, Blacklane GmbH): any EU Package Travel Directive organiser risk when Biluxr combines services? Carried over from `regulatory-and-competitors.md` Q14.

### Data protection
37. Does sharing member data with suppliers count as a "sale" of "sensitive data" under [501.715](https://www.flsenate.gov/Laws/Statutes/2026/501.715)? Examples: health or dietary needs, precise location, children's details. 501.715 applies below the $1bn controller threshold ([501.702](https://www.flsenate.gov/Laws/Statutes/2026/501.702)). Which consent flow is needed?
38. FIPA ([501.171](https://www.flsenate.gov/Laws/Statutes/2026/501.171)) requires notice to individuals without unreasonable delay, and to the Department within 30 days for breaches affecting 500 or more Floridians. What contract terms do suppliers and hosts need?
39. CCPA applies only above $26.625M revenue ($28,488,750 from 1 Jan 2027), 100k consumers, or 50% of revenue from selling or sharing data ([CPPA](https://cppa.ca.gov/regulations/cpi_adjustment.html)). Confirm that Biluxr is out of scope. Also confirm the GDPR Art. 3(2) position for EU-resident members, and the transfer of member data to Blacklane GmbH, the named controller ([privacy policy](https://www.blacklane.com/en/privacy-policy/)).

---

## 4. Sources

**Florida statutes (2026, flsenate.gov):**
- Seller of Travel Act: [559.926](https://www.flsenate.gov/Laws/Statutes/2026/559.926), [559.927](https://www.flsenate.gov/Laws/Statutes/2026/559.927), [559.928](https://www.flsenate.gov/Laws/Statutes/2026/559.928), [559.9285](https://www.flsenate.gov/Laws/Statutes/2026/559.9285), [559.929](https://www.flsenate.gov/Laws/Statutes/2026/559.929), [559.9295](https://www.flsenate.gov/Laws/Statutes/2026/559.9295), [559.933](https://www.flsenate.gov/Laws/Statutes/2026/559.933), [559.9335](https://www.flsenate.gov/Laws/Statutes/2026/559.9335), [559.935](https://www.flsenate.gov/Laws/Statutes/2026/559.935), [559.936](https://www.flsenate.gov/Laws/Statutes/2026/559.936), [559.937](https://www.flsenate.gov/Laws/Statutes/2026/559.937)
- Consumer protection and privacy: [501.165](https://www.flsenate.gov/Laws/Statutes/2026/501.165), [501.171](https://www.flsenate.gov/Laws/Statutes/2026/501.171), [501.204](https://www.flsenate.gov/Laws/Statutes/2026/501.204), [501.702](https://www.flsenate.gov/Laws/Statutes/2026/501.702), [501.715](https://www.flsenate.gov/Laws/Statutes/2026/501.715)
- Entities and local tax: [605.0902](https://www.flsenate.gov/Laws/Statutes/2026/605.0902), [605.0905](https://www.flsenate.gov/Laws/Statutes/2026/605.0905), [607.1501](https://www.flsenate.gov/Laws/Statutes/2026/607.1501), [205.194](https://www.flsenate.gov/Laws/Statutes/2026/205.194), [1.01](https://www.flsenate.gov/Laws/Statutes/2026/1.01)

**Florida agencies:**
- FDACS: [Sellers of Travel](https://www.fdacs.gov/Business-Services/Sellers-of-Travel), [registration requirements](https://www.fdacs.gov/Business-Services/Sellers-of-Travel/What-is-required-for-registration), [License Lookup](https://consumercompliance.fdacs.gov/Business-Search/)
- Sunbiz: [LLC fees](https://dos.fl.gov/sunbiz/forms/fees/llc-fees/), [corporate fees](https://dos.fl.gov/sunbiz/forms/fees/corporate-fees/)
- Local: [City of Miami BTR](https://www.miami.gov/Business-Licenses/Business-Licensing/Get-a-Business-Tax-Receipt-BTR), [Miami-Dade LBT](https://www8.miamidade.gov/global/service.page?Mduid_service=ser149979632911111)

**Delaware:** [6 Del. C. ch. 18 subch. XI](https://delcode.delaware.gov/title6/c018/sc11/index.html), [LLC tax instructions](https://corp.delaware.gov/alt-entitytaxinstructions/)

**Federal:**
- Aviation: [14 CFR Part 295 (eCFR)](https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-295), [83 FR 46874 (2018 final rule)](https://www.govinfo.gov/content/pkg/FR-2018-09-17/pdf/2018-18345.pdf)
- Marine: [46 U.S.C. 2101](https://www.law.cornell.edu/uscode/text/46/2101), [46 U.S.C. 55103](https://www.law.cornell.edu/uscode/text/46/55103)
- Negative option: [15 U.S.C. 8403 (ROSCA)](https://www.law.cornell.edu/uscode/text/15/8403), [FTC Negative Option ANPRM, 91 FR 12318 (13 Mar 2026)](https://www.govinfo.gov/content/pkg/FR-2026-03-13/html/2026-04952.htm), [WilmerHale on the 8th Cir. vacatur (Aug 2025)](https://www.wilmerhale.com/en/insights/client-alerts/20250801-eighth-circuit-vacates-the-ftcs-click-to-cancel-rule-but-federal-and-state-regulators-likely-to-remain-active)

**California:** [CPPA monetary thresholds](https://cppa.ca.gov/regulations/cpi_adjustment.html)

**Fora:** [Seller of Travel help article](https://intercom.help/join-us-help-center/en/articles/14304345-seller-of-travel-what-you-need-to-know), [Fora-hosted advisor terms showing ST43973](https://app.tern.travel/public/terms_of_service/irMwaaFJNh02AFLzX46AvQ)

**Blacklane:** [Terms](https://www.blacklane.com/en/terms/), [US Guest Terms](https://www.blacklane.com/en/US-guest-terms/), [privacy policy](https://www.blacklane.com/en/privacy-policy/); full list in `blacklane.md`

**Could not be fetched on 2026-12-10:**
- FDACS legacy lookup (503) and the FDACS PDF guides (login wall);
- USCG press releases (403);
- foratravel.com (429).
