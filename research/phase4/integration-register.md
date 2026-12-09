# Supplier integration activation register

Verified on 2026-12-09 against official developer portals, partner pages and published terms. Machine-readable version: `integration-register.json`. Biluxr has no supplier contracts and no live integrations. Nothing on this page has been signed up for or accepted.

"Requires direct discussion" means the supplier does not publish it. "Unconfirmed" means the official sources did not settle it.

## Register

| Programme | Contract needed | Free sandbox without commitment | Fees | Before production | Time to activate | Value for first members |
|---|---|---|---|---|---|---|
| **Blacklane** (agency portal; API on request) | Agency terms at self-registration; API is partner-gated | No API sandbox. The portal itself is free to use | None stated. **10% standard commission** | Portal: none. API: onboarding (not published) | Portal: same day | **High**: transfers are the most frequent early request, no build needed |
| **Hotelbeds / HBX APItude** | Yes for live (commercial terms and pricing model agreed with HBX sales) | **Yes, self-serve.** Evaluation key on registration, 50 requests/day | Evaluation free. Commercial terms: requires direct discussion | Six-area certification with apitude@hotelbeds.com, then a live test booking and cancellation | Sandbox: same day. Live: about 2–4 months (estimate) | Low: wholesale rates, no amenities |
| **Viator Partner API** | Affiliate: click-through programme terms. Full/Booking: approval. Merchant: qualification and deposit | **Yes, self-serve.** Basic Access key on affiliate sign-up | Free. 8% affiliate commission, 30-day cookie | Full+Booking or Merchant: certification forms | Basic: same day. Full: 2–6 weeks (estimate) | Low: mass-market inventory, sale completes on viator.com |
| **OpenTable** (Consumer Booking / Directory API) | Yes. "Sign contract" step before production | Partial. Portal says "instant Sandbox access", but how a portal account is created is unconfirmed | Requires direct discussion | Production review takes 2–4 weeks, then the contract, then a beta of at least 2 weeks | 1–3 months | Low: no commission; acting "on behalf of third parties" needs explicit permission |
| **Expedia Rapid** | Yes (Expedia partner agreement, reviewed case by case) | No. Key only after partner approval | Requires direct discussion | Site review against launch requirements | 2–6 months (estimate) | Low |
| **RateHawk / ETG** | Yes. "Before using the API, the relevant agreement must be signed" | No (not confirmed as self-serve) | Requires direct discussion | Written certification, 14–30 days | 1–3 months | Low |
| **Avi-Go** (empty-leg data) | Yes (setup fee and monthly subscription) | Partial. 7-day trial with no card, but only on request for verified organisations | Requires direct discussion | None published | Trial: days after request | Low: data only, Part 295 issues |
| **Avinode** | Yes (membership, 6- or 12-month prepaid, plus an API subscription) | No. Sandbox only for members building an integration | $740 / $1,058 / $2,119 per month by tier; API extra | KYB, about 30 days. API build takes 4–6 months | 6+ months; **not eligible pre-launch** | Low for now |

### Prerequisites and restrictions that matter for a concierge membership

- **All travel programmes.** Florida Seller of Travel registration (FDACS, Fla. Stat. 559.927–559.929) likely applies to Biluxr's advance-fee membership whichever supplier is used. Counsel to confirm. No programme above requires IATA, ARC, CLIA or TIDS in its published material.
- **Aviation (Avinode, Avi-Go).** DOT 14 CFR Part 295 broker duties apply if Biluxr holds out or arranges charters. Avinode requires charter to be "a significant and public component" of the business, plus KYB. Avinode data cannot be stored, and operator names and tail numbers cannot be shown without approval. Empty legs must be described as subject to operator confirmation.
- **Hotelbeds.** Registering accepts the API Terms of Use (confidentiality, assignment of derived inventions, Spanish law, courts of Palma de Mallorca). On a Net rate, Biluxr may add its own markup unless `hotelMandatory=true`. Vouchers must say "Payable through … acting as agent".
- **Viator.** Affiliate sales complete on viator.com at the recommended retail price. Reviews and Viator unique content must not be indexable by search engines, and caching cadences are prescribed. Affiliate network terms ban bidding on the brand name and require approval for promotional email. When staff book for members, the separate Travel Agent Program fits better than the affiliate cookie.
- **OpenTable.** The Platform Policy bars using the APIs "on behalf of third parties (unless expressly permitted in the Terms)", scraping, and sharing credentials.
- **Blacklane.** Fares are fixed and all-inclusive at booking. Rides can be changed or cancelled free up to 1 hour before pickup. Vehicle models are not guaranteed. Whether Biluxr can add its own fee requires direct discussion.
- **AI and automation clauses.** None found in any public terms reviewed. Unconfirmed for the non-public contracts.

## Verified technical details for the self-serve sandboxes

### Hotelbeds (evaluation key)
Source: https://developer.hotelbeds.com/documentation/getting-started/ and the official OpenAPI file https://d2gsjv9lq0esbh.cloudfront.net/open-api-documentation/OpenAPI-Hotel-BookingAPI-3.0.yaml

- **Test base URL:** `https://api.test.hotelbeds.com/hotel-api/1.0`. Card-payment test host: `https://api-secure.test.hotelbeds.com`. **Live base URL: unconfirmed.** The official docs do not state it.
- **Headers:** `Api-key: <key>` and `X-Signature: <hex SHA-256 of apiKey + secret + Unix time in seconds>`, plain concatenation. The official example is `echo -n ${apiKey}${secret}$(date +%s)|sha256sum`. Also send `Accept: application/json`, `Accept-Encoding: gzip`, and `Content-Type: application/json` on POST.
- **Status:** `GET https://api.test.hotelbeds.com/hotel-api/1.0/status`
- **Availability:** `POST /hotel-api/1.0/hotels` (5 s timeout). Required: `stay.checkIn`, `stay.checkOut`, and `occupancies[]` (rooms, adults, children), plus a hotel list (up to 2,000 codes), a `geolocation`, or `keywords`. Minimal body: `{"stay":{"checkIn":"2027-03-15","checkOut":"2027-03-17"},"occupancies":[{"rooms":1,"adults":2,"children":0}],"geolocation":{"latitude":25.7907,"longitude":-80.13,"radius":10,"unit":"km"}}`
- **Key response fields:** `hotels.hotels[].code/name/categoryName`, then `rooms[].rates[].rateKey`, `rateType` (BOOKABLE or RECHECK), `net`, `sellingRate`, `hotelMandatory`, `paymentType`, `boardCode`, `cancellationPolicies[]`, `taxes`, `rateCommentsId`. Also `minRate`, `maxRate`, `currency`.
- **Quota:** 50 requests per day on evaluation keys; going over returns 403. No other published rate limit. The certification-environment quota is unconfirmed.

### Viator (Basic-access affiliate)
Source: https://docs.viator.com/partner-api/technical/ and https://partnerresources.viator.com/travel-commerce/affiliate/basic-access/golden-path/

- **Base URLs:** sandbox `https://api.sandbox.viator.com/partner`, production `https://api.viator.com/partner`. All testing must be done in sandbox. Whether the Basic key works on sandbox is unconfirmed.
- **Headers:** `exp-api-key: <key>`, `Accept: application/json;version=2.0` (400 if the version is missing), `Accept-Language: en-US`, and `Content-Type: application/json` on POST.
- **Health check:** there is no dedicated status endpoint. Use `GET /destinations` as the smoke test.
- **Search:** `POST /products/search`, minimal body `{"filtering":{"destination":"<id from /destinations>"},"currency":"USD","pagination":{"start":1,"count":10}}`. Key response fields: `products[].productCode`, `title`, `pricing.summary.fromPrice`, `productUrl` (affiliate link), `reviews`, `flags`, `totalCount`.
- **Availability:** Basic Access gets `GET /availability/schedules/{product-code}`. Real-time `POST /availability/check` is Full Access only.
- **Rate limits:** a per-endpoint allowance over a rolling 10-second window per partner account, plus an overall cap per IP. Read the `RateLimit-*` headers; a 429 response comes with `Retry-After`. The numbers are not published, and the sandbox quota is unconfirmed.

## Recommendation

1. **First activation: open the Blacklane travel-agency account** (portal, not API). It offers the most commercial value per dollar for the first members: no fee, no build, 10% standard commission, and free cancellation up to an hour before pickup. Before quoting Miami transfers to members, place one test quote (MIA/FLL to Miami Beach) to check local supply.
2. **First API sandbox: register a Hotelbeds evaluation key.** It costs nothing and lets engineering exercise the hotel adapter end to end within 50 requests a day. It earns nothing until HBX agrees commercial terms and certifies the integration. Hold that step until merchant of record and Florida Seller of Travel are settled with counsel.
3. **Optional: Viator Basic Access**, for staff-reviewed fallback experience content only.
4. **Defer** Expedia Rapid, RateHawk, OpenTable production, Avi-Go and Avinode until Biluxr has launch volume and counsel's views on Part 295 and merchant of record.

## Account-setup checklist

| # | Action | Who | Terms accepted | Authorization |
|---|---|---|---|---|
| 1 | Register Blacklane agency account at https://www.blacklane.com/en/agency-direct-registration/ (company details, payment method or invoicing request) | Founder | Blacklane agency and booking terms | **Requires founder authorization** |
| 2 | Request one Miami test quote in the Blacklane portal (no booking) | Staff | None beyond #1 | Covered by #1 |
| 3 | Register at https://developer.hotelbeds.com/register (Biluxr business email, not a personal one) | Founder or delegated engineer | Hotelbeds API Terms of Use, Privacy Policy, Cookie Policy (confidentiality agreement under Spanish law) | **Requires founder authorization** |
| 4 | Store the Hotelbeds key and secret as `SUPPLIER_HOTELBEDS_KEY` / `SUPPLIER_HOTELBEDS_SECRET` in the server environment for test only, never in the client | Engineer | None | No new terms |
| 5 | (Optional) Sign up at https://partners.viator.com/signup?program=affiliate, verify email, generate key under Tools > Affiliate API | Founder | Viator Partner Program terms; payout details | **Requires founder authorization** |
| 6 | Ask counsel: Florida Seller of Travel registration and bond; merchant of record for any prepaid hotel; Part 295 position before any aviation display | Founder and counsel | None | Founder decision |
| 7 | Later: HBX commercial terms, Viator Full Access, OpenTable production, Expedia partner application | Founder | Commercial contracts | **Requires founder authorization** and counsel review |

Do not mark any adapter "connected" in the product until a production credential exists and the supplier has certified the integration.
