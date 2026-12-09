# Biluxr launch cost inputs (sourced)

Verified 2026-12-09. Machine-readable version: `launch-costs.json` (72 items). **These are inputs for a budget, not a budget.** Each figure comes from an official fee schedule, a vendor price page, government wage data or, where noted, a secondary or marketplace source. Where no source was found the row says **unknown**; nothing was estimated to fill a gap. This is not legal, tax or insurance advice.

How to read the ranges: "low–high" is the published range or the spread between sources. A single number means one published price.

## What matters most

1. **The bond is the biggest number, but it is security, not spend.** Florida requires a seller-of-travel bond of up to **$25,000** ($50,000 if any benefit is a "vacation certificate"). The cash cost is the surety premium, about **$250–$500 a year** with good credit (vendor figure). Keeping undated "included nights" out of the tiers keeps the bond at the lower tier and avoids the $100 document fee.
2. **There is no "host agency" exemption in Florida.** The only exemptions open to a new travel seller need 3 years of direct ARC contracting, or the *identical* ownership of an exempt seller (559.935). Independent-agent status ($50) is closed to anyone who takes fees directly from the purchaser. Plan for the **$300/yr registration**.
3. **How members pay matters more than any software line.** A $25,000 membership paid by US card costs about **$725** in Stripe fees, plus 0.7% (Billing) or 0.4–0.5% (Invoicing), plus 1.5% if the card is foreign. By ACH it costs **$5** (0.8%, capped). Invoice by ACH or wire by default and offer cards as a fallback.
4. **Insurance figures are for ordinary small travel agencies.** They are the right order of magnitude for a first quote, but cover for concierge, sourcing and events work, at limits suited to UHNW members, will cost more. Get broker quotes.
5. **Legal will likely be the largest one-time cost**, and the most uncertain. No published flat fee exists for a Florida travel or aviation regulatory opinion. Budget hours × $378–$427/hr and ask counsel for a written cap.

## 1. Formation and local licences

| Item | Cost | Unit | Source | Notes |
|---|---|---|---|---|
| Florida LLC articles + registered agent designation | $125 | one-time | [Sunbiz e-file help](https://efile.sunbiz.org/llc_filing_help.html) | $100 + $25. Certified copy $30, certificate of status $5 (optional). |
| LLC annual report | $138.75 | annual | [Sunbiz LLC fees](https://dos.fl.gov/sunbiz/forms/fees/llc-fees/) | Due 1 Jan–1 May. **$400 late charge** after 1 May. Page blocked direct fetch; confirmed via search. |
| Registered agent service | $125 | annual | [Northwest](https://www.northwestregisteredagent.com/registered-agent/florida) | One vendor only. $0 if a founder with a Florida street address acts as agent. |
| EIN | $0 | — | [IRS](https://www.irs.gov/businesses/small-businesses-self-employed/get-an-employer-identification-number) | "You never have to pay a fee for an EIN." |
| Miami-Dade local business tax receipt (seller of travel, 1–10 staff) | $45–$75 | annual | [MDC Tax Collector categories](https://www.mdctaxcollector.gov/categories-s-z) | $45 inside a city, $75 unincorporated, plus $4.50/$7.50 per extra employee. Page blocked direct fetch; from search results. Needs the FDACS letter first. |
| City of Miami business tax receipt | **unknown** | annual | [City of Miami BTR (archive)](https://archive.miami.gov/finance/BusinessTax.html) | Set by City Code s. 31-50; no published figure found. Call the BTR office. A Certificate of Use may also apply. |

## 2. Seller of travel

| Item | Cost | Unit | Source | Notes |
|---|---|---|---|---|
| Florida registration (FDACS) | $300 | annual | [FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel), [559.928](https://www.flsenate.gov/Laws/Statutes/2025/559.928) | Same fee for initial and renewal. ($1,000/$2,500 tiers apply only to sellers of travel to terrorist states.) |
| Bond amount (security) | up to $25,000 / $50,000 | held | [559.929](https://www.flsenate.gov/Laws/Statutes/2025/559.929) | $50,000 if vacation certificates. Waiver only after 5 compliant years. Security-reduction form exists. Ask FDACS whether a CD or LOC is accepted. |
| Bond premium | $250–$500 | annual | [SuretyBonds.com](https://www.suretybonds.com/states/florida/seller-of-travel-bond) | 1–2% for good credit; 5–10% for weak credit (vendor). |
| Vacation-certificate document fee | $100 | annual | FDACS | Avoid by not offering undated travel entitlements. |
| Independent agent filing | $50 per agent | annual | [559.928(3)](https://www.flsenate.gov/Laws/Statutes/2025/559.928) | Not available to Biluxr itself: it takes fees from members directly ([559.927(5)](https://www.flsenate.gov/Laws/Statutes/2025/559.927)). |
| California registration | $100 per location | annual | [CA AG](https://oag.ca.gov/travel/statute) | Only if soliciting CA residents. Trust account or bond also needed. |
| Washington license | $222 + BLS fees | annual | [WA DOL](https://dol.wa.gov/professional-licenses/sellers-travel/get-your-license-sellers-travel) | Only if selling to WA residents. Bond of $10k–$50k only if funds are held more than 5 business days. |
| Hawaii renewal | $138 | biennial | [HI DCCA](https://cca.hawaii.gov/pvl/programs/travel/) | Initial fee unknown. A waiver from the trust account exists for out-of-state, electronic-only agencies. |

CA, WA and HI figures come from `regulatory.json` (verified 2026-12-08) and were not re-fetched. Simplest launch path: geo-limit membership to states already cleared.

## 3. Insurance (median small-agency premiums)

| Cover | Annual | Source | Notes |
|---|---|---|---|
| General liability $1M/$2M | $350 | [Insureon travel agents](https://www.insureon.com/professional-services-business-insurance/travel-agents/cost) | Median. BOP (GL + property) $621. |
| Professional liability / E&O $1M | $270–$451 | Insureon; Hiscox ad (search snippet) | Must be extended to concierge, sourcing and events work, which costs more. |
| Cyber | $400–$1,609 | Insureon [travel](https://www.insureon.com/professional-services-business-insurance/travel-agents/cost), [all SMB](https://www.insureon.com/small-business-insurance/cyber-liability/cost) | Travel median $1,609; small-business range ~$400 to $8,000+. UHNW data pushes toward the top. |
| Workers' comp | $872 | Insureon | Scales with payroll. |
| Charter (non-owned aircraft liability) | **unknown** | [14 CFR 295](https://www.govinfo.gov/content/pkg/CFR-2025-title14-vol4/xml/CFR-2025-title14-vol4-part295.xml) | **Not legally required.** Part 295.24 requires *disclosing* whether you hold it and its limits. No published broker premium; quote needed. |

Insureon's figures are medians from its own applicants, most with fewer than 5 employees.

## 4. Legal

| Item | Cost | Source | Notes |
|---|---|---|---|
| Florida lawyer average | $378/hr | [Clio FL (Oct 2026)](https://www.clio.com/resources/legal-trends/compare-lawyer-rates/fl/) | From search results (page blocked direct fetch). |
| Florida business / corporate | $399–$427/hr | Clio 2025 FL data via secondary sources | Miami large firms are likely higher (not sourced). |
| Entity formation (flat) | $600–$2,000 | [FindLaw](https://www.findlaw.com/smallbusiness/starting-a-business/how-much-does-it-cost-to-form-an-llc.html) | ContractsCounsel FL bids $425–$1,500. |
| Membership agreement drafting | $1,000–$4,358 | [ContractsCounsel](https://www.contractscounsel.com/m/membership-agreement-pricing) | Marketplace averages are the low end. Biluxr's agreement is complex (auto-renewal, refunds, seller-of-travel wording, Part 295, commissions). |
| Travel/aviation regulatory opinion | **unknown** | — | No published fee. Hours × rate above; ask for a capped scope. |

## 5. Accreditation (all optional with a host agency)

| Item | Cost | Source |
|---|---|---|
| IATA TIDS | Free, **but not available in the USA** | [IATA TIDS FAQ](https://www.iata.org/en/services/accreditation/tids/faq/) |
| IATAN Head Office | $280 application + $120/yr (ICB $110 + $110/yr; ID card $48) | [IATAN fee schedule 2026](https://www.iata.org/globalassets/iatan/documents/iatan-fee-schedule.pdf) |
| CLIA agency membership | $429/yr (includes one $139 individual membership) | [CLIA](https://cruising.org/travel-agent-center/become-a-member/agency-membership) (2026 dues; 2027 not yet confirmed) |
| ARC accreditation | $2,300 + $20,000 minimum bond/LOC/cash; VTC $195 | [ARC](https://www2.arccorp.com/products-participation/travel-agencies/become-an-arc-accredited-agent) (from regulatory.json) |

## 6. Software and payments

| Item | Price | Source |
|---|---|---|
| Supabase Pro | $25/mo per org (includes $10 compute, 100k MAU); PITR +$100/mo | [supabase.com/pricing](https://supabase.com/pricing) |
| Vercel Pro | $20/mo per developer seat (includes $20 usage) | [vercel.com/pricing](https://vercel.com/pricing) |
| Postmark | $15–$16.50/mo for 10k emails | [postmarkapp.com/pricing](https://postmarkapp.com/pricing) |
| Resend | Free (3k/mo) or $20/mo (50k) | [resend.com/pricing](https://resend.com/pricing) |
| Sentry Team | $26/mo annual, $29/mo monthly | [sentry.io/pricing](https://sentry.io/pricing/) |
| Google Workspace | Starter $7.00–$8.40, Standard $14.00–$16.80 per user/mo (annual–flexible) | [Google](https://knowledge.workspace.google.com/admin/billing/ai-features-and-pricing-updates-for-google-workspace-business-editions) |
| .com domain | $11.90/yr | Vercel Domains price API |
| **Stripe cards** | 2.9% + $0.30; +1.5% international; +1% conversion; +0.5% manual entry (third-party report) | [stripe.com/pricing](https://stripe.com/pricing), [June 2023 update](https://support.stripe.com/questions/june-2023-pricing-updates-for-businesses-based-in-us) |
| **Stripe ACH debit** | 0.8%, capped at $5; failed $4; dispute $15 | [Stripe local payment methods](https://stripe.com/pricing/local-payment-methods) |
| Stripe bank transfer / wire | 0.5% capped at $5; $15 per wire | same |
| Stripe Billing | 0.7% of volume (or $620/mo up to $100k/mo) | [Stripe Billing pricing](https://stripe.com/billing/pricing) |
| Stripe Invoicing | 0.4% (Starter) / 0.5% (Plus) per paid invoice | [Stripe Invoicing pricing](https://stripe.com/invoicing/pricing) |
| Stripe card dispute | $15 | stripe.com/pricing |

**Claude API** ([official pricing](https://platform.claude.com/docs/en/about-claude/pricing), per million tokens)

| Model | Input | Output | Cache hit | Batch (50% off) |
|---|---|---|---|---|
| Claude Opus 5.5 | $4 | $20 | $0.20 | $2 / $10 |
| Claude Sonnet 5.5 | $2 | $10 | $0.10 | $1 / $5 |
| Claude Haiku 5.5 (≤100k-token prompt) | $0.10 | $0.50 | $0.01 | $0.05 / $0.25 |
| Claude Haiku 5.5 (>100k-token prompt) | $0.50 | $2.50 | $0.05 | $0.25 / $1.25 |

Web search costs $10 per 1,000 searches. US-only inference adds 10%. There is no free tier; the minimum credit purchase is $5.

## 7. Physical membership card

| Item | Per card (≈100 qty) | Source | Notes |
|---|---|---|---|
| Stainless, no chip | $2.75 (at 100) – $5.17 (at 50) | [My Wholesale Business Card](https://mywholesalebusinesscard.com/product/metal-membership-cards/) | Business-card size (3.5×2 in), not credit-card CR80. A boutique maker quotes $4–$6 each (100 for $400–600). |
| Stainless with NFC | $7.15–$11.95 | [My Wholesale NFC](https://mywholesalebusinesscard.com/product/metal-nfc-business-cards/), GS-JJ, Print Peppermint (search) | NFC215 URL chip with encoding included. Solid metal blocks NFC, so the chip sits in a cutout or printed back. Secure/encrypted chips not priced. 2–3 weeks lead time. |

Vendor pages show "$" without always naming the currency; confirm USD and landed cost (shipping, finishes).

## 8. Staffing (BLS OEWS May 2025, Miami–Fort Lauderdale–West Palm Beach MSA)

| Role (SOC) | Median | 25th–75th pct | 90th pct | Employed |
|---|---|---|---|---|
| Concierge (39-6012) | $35,870 ($17.25/hr) | $34,010–$42,050 | $63,990 | 2,140 |
| Travel agent (41-3041) | $50,720 ($24.38/hr) | $39,110–$75,040 | $78,190 | 4,560 |
| Executive assistant (43-6011) | $73,180 ($35.18/hr) | $58,060–$88,570 | $102,180 | 5,090 |
| Event planner (13-1121) | $61,260 ($29.45/hr) | $45,210–$78,390 | $100,150 | 3,240 |

Source: [BLS OEWS](https://www.bls.gov/oes/2025/may/oes_33100.htm), pulled through the BLS Public Data API. OEWS "concierge" is mostly hotel and building concierges. Staff serving UHNW members will likely cost at or above the 90th percentile (not sourced). Commission-only advisors are not in OEWS.

**Fully loaded cost:** wages × **1.25–1.43**. BLS ECEC June 2026 puts private-industry benefits at 30.0% of total compensation, which is 1.43× wages ([BLS](https://www.bls.gov/news.release/ecec.nr0.htm)). The MIT rule of thumb is 1.25–1.4× ([Hadzima](https://nutsandbolts.mit.edu/BBJ/EmployeeCost.php)). Neither includes office space, equipment or recruiting.

## 9. Marketing and acquisition

| Item | Cost | Source | Notes |
|---|---|---|---|
| Private dining room, food and beverage | $35–$70 per guest | [Tagvenue Miami](https://www.tagvenue.com/us/hire/private-dining-rooms/miami) | Marketplace average (Dec 2026). Miami Beach was cited at $60–$100 (search only). Excludes tax, service charge, bar upgrades. |
| Minimum spend | $1,000–$7,000 per event | Tagvenue | |
| Venue hire (where charged) | $240–$600/hr (avg ~$365) | Tagvenue | |
| Letterpress invitation | $8–$18 per card (50–100 qty) | [Paperlust 2026 guide](https://paperlust.co/blog/wedding-invitation-cost-guide-2026/) (search) | Fixed setup makes 50 cost nearly as much as 100. Postage extra. |
| Real-estate referral norm | 20–40% of agent commission (25% typical) | [CFA 2020](https://consumerfed.org/wp-content/uploads/2020/09/Real-Estate-Referral-Fees-Report-9-21-20.pdf) | **Florida licensees may not pay referral fees to unlicensed persons** ([475.25(1)(h)](https://www.flsenate.gov/Laws/Statutes/2025/475.25)). This is not Biluxr revenue unless licensed. |

No sourced norms were found for referral fees in other high-end service categories (aviation, yachts, hospitality), so none are listed.

## Illustrative arithmetic (sums of the rows above only)

- **Day-one government and bond cash** (LLC $125, Miami-Dade receipt $45–$75, FDACS $300, bond premium $250–$500): **$720–$1,000**. Add $125/yr for a paid registered agent and the City of Miami receipt (unknown). The annual report ($138.75) is due from year two.
- **Baseline insurance** (GL + E&O + cyber, small-agency medians): **$1,020–$2,410/yr** before concierge extensions and higher limits.
- **Core software for two staff** (Supabase Pro, 1–2 Vercel seats, free–$20 email, free–$29 Sentry, Workspace Starter to Standard): **about $59–$148/mo** before PITR (+$100), AI usage and Stripe fees.

## Caveats and gaps

- These pages blocked automated fetch, so figures came from search results of the same pages: Sunbiz fee page, MDC Tax Collector categories, Clio Florida, CLIA, Hiscox. Re-check them by hand before committing.
- **Unknown:** City of Miami BTR amount; Hawaii initial fee; regulatory-opinion fees; charter liability premium; standalone 2027 CLIA dues.
- Stripe's +0.5% manual-entry fee is reported by third parties, not shown in the Stripe page text retrieved.
- Insurance, card, event and invitation figures are vendor or marketplace data. They show order of magnitude, not quotes.
- The Florida workers' comp threshold mentioned in the JSON (4+ employees, non-construction) was not verified in this pass.
