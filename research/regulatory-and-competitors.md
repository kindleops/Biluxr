# Biluxr: preliminary regulatory readiness and competitor audit

Prepared 2026-12-08 for review by qualified counsel and accountants. **This is not legal, tax or accounting advice.** It is a research audit that identifies issues, cites sources and lists questions. Every conclusion needs professional confirmation. Detailed records with sources are in `regulatory.json` (32 entries) and `competitors.json` (8 entries).

## 1. Headline assessment

Biluxr is a Miami concierge that will charge **advance membership and initiation fees** and will **arrange travel** (lodging, transfers, charters) through suppliers and probably a host agency. Under that model, the biggest gating item is the **Florida Sellers of Travel Act**. Fla. Stat. 559.927(11) defines a seller of travel to include "any business entity offering membership in a travel club or travel services for an advance fee or payment", even if no travel is sold. It excludes only third parties that "do not participate in travel fulfillment". Biluxr's model sits inside the definition on its face. Using a host agency is unlikely to remove the obligation. Florida's lighter "independent agent" status requires that the agent "not receive a fee... directly from the purchaser", and Biluxr will collect membership fees directly. The ARC-based partial exemption needs 3 years of ARC contracting, so it is unavailable at launch.

The second gating item is **how money flows**. If suppliers or a host are merchant of record for every third-party booking and Biluxr invoices only its own fees, the following questions largely fall away:

- state trust-account rules (California, Washington, Hawaii);
- Florida money-transmitter questions (ch. 560);
- chargeback exposure on travel;
- Florida transient-rental and admissions tax collection.

If Biluxr collects travel money, each of these returns.

Third, any **private aviation or yacht** offering carries specific federal rules:

- **Aviation:** 14 CFR Part 295 requires a broker statement on every ad and web page, plus pre-contract disclosures.
- **Yachts:** PVSA and USCG passenger-for-hire rules apply, and a concierge that pairs a "bareboat" with a captain can help create an illegal charter.

### Status of the other state seller-of-travel laws

| State | Status for Biluxr | Key facts |
|---|---|---|
| California | Depends | Registration, $100 per location, required 10 days before soliciting CA residents. "Doing business" includes soliciting purchasers located in CA. |
| Washington | Depends | License ($222 per WAC 308-129). A trust account, a bond of $10k–$50k, or association cover with $1M E&O is required if funds are held more than 5 business days. |
| Hawaii | Depends | Registration plus a client trust account. A waiver exists for out-of-state, electronic-payment-only agencies. |
| Iowa | No | Ch. 9D repealed by 2020 Acts ch. 1103. |
| Nevada | No | Registration permanently repealed by SB 311 (2017). |

### Rules that likely do not apply at launch

- **Florida Digital Bill of Rights:** applies only above $1bn revenue plus other criteria.
- **CCPA/CPRA:** the revenue threshold is $26,625,000, unless the 100k-consumer or data-sale tests are met.
- **EU Package Travel Directive:** applies only if Biluxr packages trips for EU residents.

### Rules that do apply from day one

- Florida Information Protection Act: 30-day breach notice and reasonable security.
- CAN-SPAM, which explicitly covers B2B email.
- FTC Endorsement Guides and the FTC Consumer Reviews Rule (16 CFR 465).
- PCI DSS.
- Florida's automatic-renewal law (501.165) if memberships auto-renew.
- 1099 reporting for referral payments.

## 2. Must be in place before the first paying member

1. **Entity and local licensing.** Form a Florida entity (or register a foreign entity) and get an EIN. Get Miami-Dade and City of Miami local business tax receipts. Under 559.935(6), the FDACS registration or exemption letter is needed before the receipt is issued. Open a business bank account kept separate from any client funds.
2. **Florida seller-of-travel registration**, unless counsel confirms an exemption in writing:
   - $300/yr fee;
   - bond up to $25,000, or up to $50,000 plus a $100 document fee if any benefit is a "vacation certificate";
   - registration number on every ad and contract;
   - list of independent agents.
   - Do this before any marketing that could be an "offer for sale". **Avoid membership benefits such as undated "included nights"** unless the higher bond and the 559.932 contract rules are accepted.
3. **Out-of-state selling decision.** Either register or confirm exemptions in CA, WA and HI, or geo-limit marketing and membership to states already cleared.
4. **Payment architecture.**
   - Use a processor-hosted checkout (redirect or PCI-compliant hosted fields) so Biluxr stays within SAQ A.
   - Never take card numbers by chat, email or phone into general tools.
   - Contractually make the host or supplier merchant of record for third-party travel.
   - Biluxr bills only membership, initiation and service fees.
5. **Host agency agreement.** It should define who the seller of travel and merchant of record is for each booking, the commission splits, E&O coverage, data-sharing and breach-notice terms (FIPA's 10-day agent notice), and brand and fee rights.
6. **Insurance.** Bind professional/E&O cover that includes concierge, sourcing and events, not only travel. Also bind general liability and cyber/privacy. Confirm aviation and marine operators' coverage. Part 295.24(a)(6) requires disclosing whether Biluxr itself holds charter liability insurance.
7. **Member terms and policies.**
   - Membership agreement covering scope, the limits of what Biluxr does, and an agent-only role for suppliers.
   - Auto-renewal disclosures and pre-renewal notice. Cancellation must be possible by the same means used to sign up.
   - Refund policy for initiation and annual fees.
   - Supplier-commission disclosure (FTC material connections).
   - Privacy notice and security program.
   - Aviation broker statement and disclosure flow.
   - Yacht supplier due-diligence checklist.
8. **Tax set-up.** Register with Florida DOR if any taxable sales are expected. Get an accountant's written view (ideally a DOR Technical Assistance Advisement) on whether the membership fee is taxable.
   - Fla. Stat. 212.02(1) treats dues to clubs "providing recreational... facilities, including... yachting, boating" as taxable admissions at 6%.
   - TAA 14A-010 analysed a non-facility membership component by component and found it not subject to sales tax.
   - No TAA on concierge fees was found.
   - Collect a W-9 before paying any referral partner.
9. **Marketing hygiene.** CAN-SPAM-compliant outreach. No automated calls or texts without written consent (TCPA and Florida FTSA). Analyse Florida Telemarketing Act licensing before any phone sales program. Use only genuine testimonials and do not show fabricated presence or metrics.

## 3. Questions for qualified legal and accounting review

**Seller of travel**

1. Does Biluxr's advance membership fee make it a Florida "seller of travel" under the travel-club clause, even if every booking runs through a host?
2. Is any planned benefit a "vacation certificate" (559.927(14))?
3. Is pre-launch waitlist or founding-member marketing an "offer for sale" that requires prior registration?
4. Can Biluxr staff, ambassadors or partners be "independent agents" when Biluxr collects fees directly?
5. Do CA, WA or HI rules apply to out-of-state members from day one? Should sales be geo-limited?

**Payments and money**

6. Can Biluxr ever collect consolidated payments (sourced goods, events) without Florida money-transmitter licensing?
7. If it does, which trust-account regimes apply?
8. Can initiation fees be non-refundable? How should annual fees be pro-rated on cancellation under Florida law and card network rules?

**Aviation and marine**

9. Does a paid referral to a charter broker make Biluxr an "air charter broker" (bona fide agent) under Part 295?
10. Which disclosures must appear in the booking flow?
11. What yacht-supplier verification protects Biluxr under PVSA and USCG rules? Does a charter commission create liability?

**Marketing and privacy**

12. Where must supplier-commission and referral-reward disclosures appear?
13. Do member referral credits need endorsement disclosure?
14. Does serving a few EU or UK residents trigger GDPR Art. 3(2) and Art. 27 representatives, or EU Package Travel Directive organiser duties?
15. Is passing member preference data to suppliers or a host a "sale" or "sharing" under the CCPA?

**Tax**

16. Is a facility-free concierge membership exempt from Florida sales tax?
17. Does adding boating, yacht-club or recreational access to a tier convert the fee into a taxable admission?
18. Are Biluxr service fees on lodging part of taxable "rent" if Biluxr collects them?
19. Should Biluxr request a DOR Technical Assistance Advisement before launch?
20. Confirm the 1099-NEC/MISC threshold for 2026 payments ($2,000 per secondary sources on OBBBA s. 70433) and whether non-cash member credits are reportable.

**Structure and insurance**

21. Should travel and charter-referral activity sit in a separate subsidiary?
22. What insurance limits suit UHNW members?
23. Does the host's E&O cover Biluxr's non-travel services?

## 4. Competitor comparison

All figures below are as published, with sources in `competitors.json`. "n/p" means no price is published or none could be verified.

| Company | Model | Published price (source) | Scale / financials (source) |
|---|---|---|---|
| Ten Technologies Group (formerly Ten Lifestyle Group, AIM: TENG) | B2B2C: bank- and brand-sponsored concierge platform | n/p (paid by corporate clients) | FY to 31 Aug 2026: Net Revenue £69.7m, Adj. EBITDA £16.1m, 461k Active Members (preliminary results, 11 Nov 2026) |
| Quintessentially | Private and corporate concierge membership | n/p (site returned 403) | Secondary only: FT-reported 2019 revenue £50m, loss £4.4m (unverified) |
| Knightsbridge Circle | Private concierge club | n/p (site blocked) | None verified |
| Velocity Black | App-led concierge | n/p (site returned 403) | Capital One acquisition widely reported, **not verified** in this audit |
| John Paul (Accor subsidiary) | Mainly B2B concierge for banks and luxury brands, plus "Elite" individual subscription | Elite: price on request | ~280–300 concierges; offices include **Miami** (site) |
| Inspirato (private since Feb 2026, acquired by Exclusive Investments) | Travel subscription with leased and managed homes | Club $15,000 (initiation + 1st-year dues), then $5,500/yr; invitation tier from $50,000/yr (site) | FY2024 revenue $279.9m; 12,200 Active Subscriptions; net loss $8.8m (10-K) |
| Exclusive Resorts | Destination club, 10-year plans | From $195,000 (Standard) / $235,000 (Plus) initiation; 2026 dues $1,835 per Plan Day (site) | Private; affiliate of Inspirato's acquirer |
| Soho House (private since Jan 2026) | Physical clubs; membership-economics reference | Every House ~$5,200/yr (FY2024 10-K) | FY2024 revenue $1,204m, membership revenue $418m; ~271,500 members (10-K) |

### What this implies for Biluxr's pricing hypotheses

The internal tiers of $25k, $50k, $100k and $250k+ are **hypotheses, not validated prices**.

- **No verified concierge-only benchmark exists at these levels.** The concierge pure-plays (Quintessentially, Knightsbridge Circle, Velocity Black, John Paul Elite) do not publish prices or could not be accessed. Every verified price point above $5,500/yr belongs to a company that **bundles access to real-estate inventory** (Inspirato, Exclusive Resorts), and Biluxr owns none. Ten shows that mass-affluent concierge economics run on sponsor fees of roughly £150 net revenue per active member (our calculation), not on member-paid dues.
- **$25k tier.** This is about 4.5x Inspirato's ongoing Club dues and above its first-year cost, with no lodging inventory included. Willingness to pay must be validated through founding-member interviews and conversion, not assumed.
- **$50k tier.** This matches Inspirato's invitation tier "from $50,000/year", but that tier includes stays. To compete, Biluxr would need tangible, deliverable value: guaranteed response times, named dedicated staff, and real supplier access. Product-truth rules mean it must not promise access it cannot evidence.
- **$100k and $250k+ tiers.** These overlap with the initiation level of Exclusive Resorts ($195k–$235k for 10 years), which is close to a real-asset purchase. Concierge-only tiers at this level are most plausible as **family-office or enterprise retainers** with a defined scope and staffing, priced as services.
- **Regulatory interaction.** Bundling undated travel entitlements to justify high tiers risks Florida "vacation certificate" status (higher bond, contract rules). Bundling boating or club facility access may make dues a taxable admission. Both need counsel and accountant review before tier design is final.

## 5. Sources that could not be accessed or verified

- quintessentially.com, velocity.black and knightsbridgecircle.com blocked automated access. No pricing was verified.
- No primary source (Capital One press release or SEC filing) confirmed the Velocity Black acquisition. Capital One's FY2023 and FY2025 10-Ks do not mention it.
- The FCC TCPA page (403) and the FTC reviews-rule page (404) were unavailable. The CFR text on govinfo was used instead.
- No IRS primary page was retrieved for the 1099 threshold change; secondary sources only.
- The official Washington RCW 19.138 page returned 503; DOL and WAC pages were used.
- Not retrieved: the TRUE code fee, Hawaii initial application fee, Florida Telemarketing Act license fee and bond, UK ICO fee tiers, and Miami-Dade surtax and tourist-tax rates.
- The California automatic renewal law and the UK Package Travel Regulations were not verified.
- The web-search quota for this session ran out partway through. Later items relied on direct fetches of official URLs.
