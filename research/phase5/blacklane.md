# Blacklane: agency account vs. API partnership

Verified 2026-12-10 against official Blacklane sources only: blacklane.com pages, the help centre (help.blacklane.com), the published terms, and the JavaScript of the live registration form, which holds its field list, validation rules and consent text. Each fact carries the date the source shows. Prior work (`phase4/integration-register.*`, `phase4/foundational-partners.md`) is confirmed below, with corrections marked **Correction**.

**Status: prepared, not submitted.** No account has been opened, no form submitted and no terms accepted. Registering the agency account accepts Blacklane's terms, so it needs separate founder authorization.

## 1. Verified facts

| Topic | What the official source says | Source (date shown) |
|---|---|---|
| **Eligibility** | No accreditation is required. The travel-agency form has an optional "Agency accreditation type" field (ARC, CLIA, IATA, TIDS, TrueID). The schema marks it `.allow('').optional()`. The help centre asks for an accreditation number "only if you have one". Approval is manual: "we'll review and get back to you via email in 1-3 business days to activate your account". The help article says 24 hours. No other criteria are published. | Registration form bundle (`BusinessRegistrationPage` chunk, fetched 2026-12-10); [help: create agency account](https://help.blacklane.com/en/articles/13161855-how-do-i-create-an-account-for-my-travel-agency) (15 Dec 2025) |
| **Commission** | "All agencies are eligible for 10% standard commission." The travel-agencies page adds "Further commission can be gained" and says to "Speak to our team". The 2024 agency handbook's "10% of net ride price excl. VAT" comes from Phase IV and was not re-verified. | [help: commission](https://help.blacklane.com/en/articles/13162003-how-much-is-my-commission-as-a-travel-agent) (15 Dec 2025); [travel agencies](https://www.blacklane.com/en/travel-agencies/) |
| **Commission payout** | Paid by bank transfer "to the travel agent's account, as provided during the sign-up process". A booking overview and commission invoice arrive within the first 3 business days of the following month, and payment follows within 30 days of the invoice. A custom threshold is not possible; a quarterly cycle can be requested from the account manager. | [how paid](https://help.blacklane.com/en/articles/2694039-how-will-i-receive-my-commission), [when paid](https://help.blacklane.com/en/articles/2694041-when-will-i-receive-my-commission), [consolidation](https://help.blacklane.com/en/articles/2694128-can-i-consolidate-my-monthly-commissions-to-a-larger-total-amount) (all 4 Jun 2021) |
| **Coverage, Miami** | Miami is served. The MIA airport-transfer page lists MIA, the FLL–MIA route, Port of Miami cruise terminals (A+G, C, D+E, F, J, V) and a Miami–Palm Beach city-to-city route. Classes: Business, First, Business Van/SUV. **OPF and PBI are not listed** as airports. Network: "60+ countries" (integrations page). | [Miami airport transfer](https://www.blacklane.com/en/countries/us/miami/airport-transfer/); [business integrations](https://www.blacklane.com/en/business-integrations/) |
| **Account types** | The same registration flow offers two types. (1) **Business**: a corporate account for "you and your coworkers", created instantly; asks for travel budget and employee count. (2) **Travel agency**: a lead sent to Blacklane sales for review. Monthly invoicing is "available only for business accounts", after a credit assessment requested by email. | Registration bundle; [create company account](https://help.blacklane.com/en/articles/2689457-how-can-i-create-a-new-account-for-my-company) (15 Dec 2025); [invoicing](https://help.blacklane.com/en/articles/2689476-can-i-pay-for-my-company-s-journeys-with-a-monthly-invoice) (15 Dec 2025) |
| **Booking process / traveler record** | Booking runs through the web booker portal (`/booker/`), with saved guest and employee contacts and roles; fares are "confirmed and all inclusive" at booking. To book for someone else, the booker enters the guest's name, email and phone. The booker can edit or cancel. **Conflict:** the agencies FAQ says "Booking confirmations are only sent to the booker, and never to the client" and that the client gets no price, only chauffeur details by email/SMS. The help article (22 Sep 2026) says the guest receives an email with a claim link. Test before any member booking. | [agency benefits](https://help.blacklane.com/en/articles/13161939-how-does-my-travel-agency-benefit-from-blacklane) (15 Dec 2025); [book for someone else](https://help.blacklane.com/en/articles/8129678-can-i-book-a-ride-for-someone-else-using-my-account) (22 Sep 2026); [travel agencies FAQ](https://www.blacklane.com/en/travel-agencies/) |
| **Payment responsibility** | The agency chooses: client credit card, agency card, or invoice. Cards accepted: Visa, Mastercard, Amex, Diners, Discover, Maestro; no cash. Paying by card saves it to the account and authorizes Blacklane to store it. Card charges are due immediately; bank transfers follow the invoice terms. The account holder is liable for no-shows and for cleaning or damage charged to the card on file. | [payment options](https://help.blacklane.com/en/articles/2693903-which-payment-options-are-available) (6 Apr 2026); [Terms](https://www.blacklane.com/en/terms/) §5.4–5.6 (Jan 2024); [US Guest Terms](https://www.blacklane.com/en/US-guest-terms/) (rev. 25 Feb 2025) |
| **Cancellation** | Free if cancelled more than 1 hour before pickup (transfer, long-distance and hourly); full price at 1 hour or less. Cancellation must be made in the website or app. No-show: 30 min after pickup (60 min at airports and long-distance stations), full price. Free waiting: 60 min at airports and stations, 15 min elsewhere; extra minutes charged pro rata. | [Terms](https://www.blacklane.com/en/terms/) §4.6, §5.3.1; [cancellation help](https://help.blacklane.com/en/articles/3810157-what-is-the-cancellation-policy-and-how-can-i-cancel-my-ride) (23 Sep 2026) |
| **API access** | For "TMCs, booking agents, and corporate travel teams". Routes: GDS and aggregators (GroundSpan, Sabre, Amadeus, Travelport, "fully live for bookings and cancellations"), online booking tools (SAP Concur, Navan), and a custom/direct API. "Highly detailed API documents" are shared at onboarding. **No public sandbox, eligibility threshold or pricing is published.** Request route: the "Talk to our team" form. | [business integrations](https://www.blacklane.com/en/business-integrations/) |
| **Branding / white label** | Agency and corporate pages offer no white label. The only "fully white-label" offer is a "complimentary ride booking solution" on the **Cruise** track of the strategic-partnerships page (tracks: aviation, cruise, financial services, hotel). That page has no application form. The global terms grant only a "revocable right to use the BL Tools according to its intended purpose". The US terms reserve all IP and trademarks to Blacklane, with no licence to use Blacklane marks. | [strategic partnerships](https://www.blacklane.com/en/strategic-partnerships/); [Terms](https://www.blacklane.com/en/terms/) §8; [US Guest Terms](https://www.blacklane.com/en/US-guest-terms/) |
| **Customer ownership / data** | Not addressed for agency bookings. Blacklane GmbH (Berlin) is the named controller, and the privacy notice allows "customer data" to be used "to send you marketing communications about Blacklane services". A guest who claims a ride must create or sign into their own Blacklane account. | [privacy policy](https://www.blacklane.com/en/privacy-policy/) (issued 2 Dec 2026); [book for someone else](https://help.blacklane.com/en/articles/8129678-can-i-book-a-ride-for-someone-else-using-my-account) |
| **Contracting party and law** | The global T&Cs name Blacklane GmbH: German law, Berlin jurisdiction for merchants. Blacklane only "arranges" a contract with an independent transportation service provider (TSP). For US riders, the US Guest Terms name Blacklane GmbH and Blacklane North America Inc. They require AAA consumer arbitration in New York City and a class-action waiver, and bind "any person on behalf of whom you make a booking". The US terms also say an account may not be used "on behalf of third parties". That conflicts with the agency use case, so it must be clarified. | [Terms](https://www.blacklane.com/en/terms/) §1–2, §9.3; [US Guest Terms](https://www.blacklane.com/en/US-guest-terms/) §2, §4 |
| **Permitted integration methods** | Portal (manual) for any account. GDS/OBT/custom API only after Blacklane onboarding. The global T&Cs say "Registrations by automated processes are prohibited", and use beyond the intended purpose is prohibited. No published clause permits scraping or automating the portal. | [Terms](https://www.blacklane.com/en/terms/) §3, §8 |
| **Chauffeur programme** | `/en/partners/` is for "insured, licensed chauffeur companies" with vehicles and chauffeurs. Biluxr operates no vehicles and **does not qualify**; it is out of scope. | [partners](https://www.blacklane.com/en/partners/) |

**Corrections to Phase IV**
- The registration URL `/en/agency-direct-registration/` now only redirects to `/en/business/register/?type=travel-agency`.
- Approval is **not** instant for agencies (1–3 business days); "minutes" applies to the corporate account.
- Miami supply is confirmed for MIA, FLL–MIA and the cruise port; private-aviation terminals (OPF) are not listed.

## 2. Standard agency account vs. strategic/API partnership

| | Standard travel-agency account (self-serve) | Needs an API or strategic partnership |
|---|---|---|
| Access | Web booker portal, manual bookings by Biluxr staff | GDS/OBT connection or custom/direct API, after a compatibility check and onboarding |
| Commission | 10% standard | "Further commission" (unpublished) |
| Payment | Card on file (agency or client); invoicing after credit assessment | Centralized billing and reports (corporate/TMC pages); terms unpublished |
| Branding | Blacklane-branded chauffeur messages to the passenger; no white label | White label published only for the cruise complimentary-ride track; anything else must be negotiated |
| Data | Blacklane holds guest records; Blacklane's privacy policy applies | Data flows and ownership negotiable (unpublished) |
| Support | 24/7 support; business@blacklane.com | Dedicated account manager ("Every TMC partner"), personalised onboarding |
| Terms | Published T&Cs and privacy policy, accepted by checkbox | A written agreement (not published) |

**Implication:** for the first members, the portal account is enough. Staff book in the portal and record each ride in Biluxr's desk flow. Do not show "live booking" anywhere in the product. An API conversation is premature without volume, so the inquiry below asks only for thresholds and terms.

## 3. Registration package (travel-agency account)

The route is the official form at **https://www.blacklane.com/en/business/register/?type=travel-agency** (choose "Travel agency"). Fields come from the live form code, fetched 2026-12-10. The step order is account type, organisation details, admin, confirmation.

**Step 1: "Tell us about your travel agency"**

| Field | Required | Needs the legal entity? | What to enter |
|---|---|---|---|
| Agency accreditation (code lookup) | No | No | Leave blank. Biluxr has no ARC/CLIA/IATA/TIDS/TRUE number. **Do not enter a host agency's number** without the host's written permission; it would misstate who the agency is. |
| Accreditation type | No | No | Leave blank |
| Agency name (max 50) | Yes | **Yes**: the contracting party's legal name, or a registered fictitious name | Entity name as formed |
| Street address, postal code, city, country (max 50) | Yes | **Yes**: the entity's business address | |
| Website | Yes | Practically yes (a live site on the entity's domain) | Biluxr site |
| Expected rides per month (0–10 / 11–100 / 100+) | Yes | No | "0–10" (honest pre-launch figure) |

**Step 2: "Create an admin" (main contact)**

| Field | Required | Notes |
|---|---|---|
| Title (Mr./Ms./Mx.), first name, last name | Yes | The person accepting the terms. They must have authority to bind the entity. |
| Mobile | Yes | Valid phone format |
| Job title (max 100) | Yes | |
| Work email | Yes | Login is by a one-time code sent to this address. Use a Biluxr-domain role mailbox the company controls. |
| **Terms checkbox** | **Yes** (records a `termsAcceptedAt` timestamp) | "By checking this box, you agree to the terms & conditions and privacy policy of Blacklane Travel Agency." Links go to [/en/terms/](https://www.blacklane.com/en/terms/) (global T&Cs, Jan 2024, which point US riders to the [US Guest Terms](https://www.blacklane.com/en/US-guest-terms/), rev. 25 Feb 2025) and [/en/privacy-policy/](https://www.blacklane.com/en/privacy-policy/) (2 Dec 2026). **No separate agency agreement or commission contract is published.** |

**Collected after approval, not on the form** (from the help centre):
- the bank account for commission ("as provided during the sign-up process"; needs to be in the entity's name);
- a payment card, or a request for monthly invoicing (credit assessment, likely using entity financials).

Whether Blacklane asks for a W-9 or tax ID is not published; prepare one.

**Prerequisites for the founder:**
1. The legal entity is formed. Florida foreign qualification applies if the entity is formed elsewhere (see `legal-review.md` §1).
2. Counsel has reviewed the arbitration clause, the "on behalf of third parties" wording and German-law terms (questions B1–B5 in `legal-review.md`).
3. A role mailbox and a company card or bank account.
4. Founder authorization to accept the terms.

After approval, run one internal test ride or quote (MIA to Miami Beach) to check two things: which emails the passenger receives, and whether Blacklane marketing reaches them.

## 4. API and strategic inquiry

- **Verified official route:** the "Talk to our team" form at **https://www.blacklane.com/en/business-integrations/#get-in-touch**. Fields: first name, last name, work email, phone, country, company name, where are you based, company size, how did you hear about us, how can we help.
- The strategic-partnerships page has no form.
- business@blacklane.com is published "for account support", so use it only as a fallback.
- The paragraph below goes in "How can we help?". The same text is in `blacklane-inquiry.json`.

> Hello, I am writing from Biluxr, a private membership concierge founded in Miami that coordinates stays, transport, dining and experiences for its members. We are pre-launch: we have no members and no booking volume yet, and we have not opened a Blacklane account. We are considering registering through your travel agency form before our first members join, and we would like to understand what lies beyond the standard account before we do. Is the 10% standard commission the whole agency arrangement, and what does the further commission mentioned on your travel agencies page depend on? Is there a written agency agreement beyond the published terms, and may an agency add its own service fee? For API, GDS or custom integration, is there a minimum volume or other threshold, and can documentation or a test environment be seen before approval? When an agency books for a client, does Blacklane use that client's details for its own marketing, and can passenger messages leave out marketing? Finally, how deep is your Miami supply for MIA, FLL and private-aviation terminals such as Opa-locka? We are glad to start with the portal and return to integration later.
>
> {{sender_name}}
> {{sender_title}}, Biluxr
>
> If you would rather not hear from us, reply and we will not write again.

## 5. Open items

- **Unpublished:**
  - "further commission" criteria;
  - API thresholds, sandbox, pricing;
  - any agency agreement;
  - data-ownership terms;
  - whether a service fee may be added;
  - W-9 or tax-ID collection.
- **Conflicts to test:** the 24-hour vs. 1–3 business-day review; the booker-only confirmations (FAQ) vs. the guest claim-link email (help article).
- **Not re-verified:** the 2024 handbook's "net of VAT" commission basis.
