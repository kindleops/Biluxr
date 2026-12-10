# Commercial authorization batch one

Prepared 2026-12-10. **Nothing in this batch has been sent.** Every record is an information request
or an introduction. None accepts terms, pays a fee or files an application, so the founder can
authorize the whole batch without committing Biluxr to anything. Those commitments are listed
separately at the end, and each one is authorized on its own on the Activation Desk.

Files, built by `node scripts/build-batch-one.mjs`:

| Set | File | Records | Source |
|---|---|---|---|
| Supplier inquiries | `batch-one-suppliers.json` | 11 | New Phase V research: `hospitality-inquiries.json`, `blacklane-inquiry.json`, `supplier-inquiries.json` |
| Direct providers | `batch-one-providers.json` | 10 | Chosen from the 25 Phase IV proposals (`research/phase4/provider-drafts.json`) |
| Referral introductions | `batch-one-referrals.json` | 10 | Chosen from the 30 Phase IV proposals (`research/phase4/referral-drafts.json`) |

Each record carries:
- the verified recipient or official submission route, with its source URL and the date it was
  verified;
- the personalized message, the commercial objective and the supporting evidence links;
- `track` (always `informational` here) and `financial_commitment`;
- the follow-up plan (days after sending; stop after the last one).

The authorization required is the same for every record: a second person approves each message,
then the founder authorizes the batch with a note. The database refuses "sent" without that.

## Supplier inquiries (11)

| # | Partner | Category | Route | Why first |
|---|---|---|---|---|
| 1 | Fora | Hotels (host agency) | joinus@foratravel.com | Best fit for Biluxr's model (70/100). The message asks the 14 written questions: entity and brand, membership fees, staff accounts, AI, app integration, API, data ownership, content rights, hotel benefits, Florida Seller of Travel, insurance, commission and payout, exit and portability, and a deeper relationship |
| 2 | Gifted Travel Network | Hotels (backup) | joinus@giftedtravelnetwork.com | Its gaps are unpublished rather than ruled out, and it publishes its Florida registration |
| 3 | Departure Lounge | Hotels (third) | info@departurelounge.com (recorded 12-09; now hidden on the site, so re-check before sending) | Strongest named hotel programmes, but its first-year sales expectation does not fit a pre-launch start |
| 4 | Blacklane | Chauffeur | see `blacklane.md` | Fastest working supplier. The inquiry covers API and strategic terms; the agency account itself is a separate authorization |
| 5 | Linear Air | Aviation | Hello@linearair.com | The only broker found publishing its commission (5–8%), with no joining fee; it contracts with and takes payment from the traveler |
| 6 | Wheels Up | Aviation | agency@wheelsup.com | Agency programme with no upfront fees |
| 7 | Air Charter Service | Aviation | Florida office phone or the quote form | Multi-leg, groups, international; empty-leg route alerts (whole-aircraft referral only) |
| 8 | Le Collectionist | Villas (Europe) | Travel partners form | Villa stays with on-site teams; trade programme |
| 9 | Villas of Distinction | Villas (Caribbean, Mexico, Hawaii, Florida) | Named business contact | Replaces Rental Escapes, which pays only through a host agency and lists no Florida homes |
| 10 | F1 Experiences | Experiences | Resellers@F1Experiences.com | Miami Grand Prix, 30 April – 2 May 2027 |
| 11 | Context Travel | Experiences | sales@contexttravel.com | Private guided experiences worldwide; advisor programme |

## Direct providers (10 of the 25)

The selection weighed actual member value, whether a property can negotiate a benefit directly,
responsiveness (a published business email beats a web form), quality and reliability. Hotels whose
benefits come only through brand programmes (for example The Ritz-Carlton Key Biscayne) are left to
the host-agency route.

| # | Provider | Why in batch one | Why it can negotiate |
|---|---|---|---|
| 1 | The Setai, Miami Beach | Oceanfront, central Miami Beach; frequent member demand | Sales office with a published email; property-level preferred terms are common |
| 2 | Acqualina Resort & Residences | Sunny Isles family stays; named sales contact | Property-level agreements |
| 3 | The Boca Raton | Multi-property resort with a yacht club; named contact | Owner-operated resort sales team |
| 4 | Faena Hotel Miami Beach | Culture and events district | Events and sales team reachable directly |
| 5 | Pier Sixty-Six Hotel & Marina | Superyacht marina plus resort (Fort Lauderdale) | Also a referral route (its residences) |
| 6 | The Breakers Palm Beach | Family-owned resort; Palm Beach weekends | Independent ownership |
| 7 | Villazzo | South Florida villas with hotel-style service | Fills the local villa gap that neither villa trade partner covers |
| 8 | Groot Hospitality | One relationship reaches several of Miami's most-requested tables and venues | Group-level arrangement |
| 9 | The Bastion Collection (L'Atelier, Le Jardinier) | Two starred restaurants | Events team; private dining |
| 10 | Tropic Ocean Airways | Seaplane to the Keys and the Bahamas, often asked for | Part 135 operator with a marketing contact; Biluxr refers, never operates |

Not in batch one, but kept in the 25 for later: Carey (covered by the Blacklane route first), Jet
Linx and Hop-A-Jet (aviation through the broker first), the yacht brokers (yachts are outside the
first launch scope), Café Boulud, COTE, Zuma, Carillon, Luxury Rentals Miami Beach, Vizcaya, the
Ritz-Carlton Key Biscayne and the Miami Grand Prix (through F1 Experiences instead).

## Referral introductions (10 of the 30)

One per category the brief prioritized, with developments weighted first because one relationship
reaches many buyers at the moment they set up a new home.

| # | Organization | Category | Why |
|---|---|---|---|
| 1 | Related Group | Residential developments | Several towers selling; buyer-onboarding fit |
| 2 | Cipriani Residences Miami | Branded development | Buyer amenity conversation |
| 3 | Four Seasons Private Residences Coconut Grove | Waterfront development | Waterfront buyers |
| 4 | ONE Sotheby's International Realty | Waterfront brokerage | Relocation and new development |
| 5 | Bessemer Trust | Family office | Families who already delegate; consent-based introductions only |
| 6 | Northrop & Johnson | Yacht broker | Owners and charter clients who travel |
| 7 | Jet Linx | Private aviation | Jet-card holders who need ground and stay coordination |
| 8 | Chief of Staff Network | Executive assistants and chiefs of staff | The people who arrange principals' lives |
| 9 | The Collection | High-end automotive | Clients overlap with the membership |
| 10 | The Bath Club | Private club | Members who already value a club relationship |

**Rules that hold for all ten.** No referral fee is offered in a first message. Any compensation
needs counsel's review first, because licensed real estate, financial and medical professionals
face referral-fee restrictions. The aim is a trusted introduction, not a lead list.

## Kept separate: actions that commit Biluxr (not messages)

Each of these is an Activation Desk item with its own authorization, and none is triggered by
authorizing this batch.

| Action | Commitment | Desk item |
|---|---|---|
| Join Fora | $299 a year and Fora's contract (exclusivity, affiliation statement) | `host-agency` |
| Open the Blacklane agency account | Accepts Blacklane's agency terms | `transport-partner` |
| Sign Linear Air's Travel Partner Agreement | Accepts its terms; tax form and ACH details | `aviation-partner` |
| Register a villa trade account | Accepts the trade terms | `villa-partner` |
| Florida Seller of Travel registration or independent-agent filing | A regulated application and a fee (the bond if full registration) | `seller-of-travel` |
| Live payments | Real customer charges | `payments-live` |
