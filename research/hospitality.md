# Hospitality distribution: structure and first relationships

Verified 2026-12-08. Dataset: `research/hospitality.json` (37 records). Biluxr is pre-launch, with no members, no production history and no partnerships. Commercial terms that are not published are marked "Requires direct discussion". Claims based only on third-party sources say so.

## 1. The five operating structures

| | Host agency | Accredited independent (IATA/IATAN, ARC, CLIA, TRUE) | B2B distribution platform | Direct hotel relationships | Combination |
|---|---|---|---|---|---|
| **Economics** | You get a split of supplier commission: Fora pays 70/30, moving to 80/20 at $300k ([Fora](https://intercom.help/join-us-help-center/en/articles/14303041-how-commission-works-at-fora)); KHM pays 80-90% ([KHM](https://khmtravel.com/individual-membership/)); Gifted Travel Network (GTN) pays 70-90% with fees of $0-$2,500 a year ([HAR](https://hostagencyreviews.com/hosts/gifted-travel-network)). Fixed costs are low. | You keep 100% of commission, but you pay for accreditation, bonding, E&O insurance and tools. IATAN charges $280 for a head office from 2026 ([IATAN](https://www.iata.org/globalassets/iatan/documents/iatan-accreditation-requirements.pdf)). | Net rates plus your markup, or commissionable rates ([HBX](https://developer.hotelbeds.com/documentation/hotels/knowledge-base/pricing-models/)). Margins on luxury product are thin and the build cost is high. | Commission is set by each property. Brand programs pay a set rate: Hilton for Luxury pays 15% on select rates and suites through January 2028 ([Hilton](https://www.hilton.com/en/portal/travel-agents/hilton-for-luxury/)). | Starts on host economics and moves to independent economics as volume grows. |
| **Access** | Available now. The host's memberships cover the amenity programs: GTN is a Virtuoso member and lists Four Seasons, Rosewood, STARS, Fan Club, PenClub, Hyatt Privé and Hilton for Luxury among its partners ([GTN](https://www.giftedtravelnetwork.com/our-partners)). | Access to brand programs is by invitation and depends on production ([Mandarin Oriental](https://www.mandarinoriental.com/en/fan-club), [Hilton](https://stories.hilton.com/releases/hilton-introduces-enhanced-global-luxury-travel-advisor-program)). New credentials alone do not open them. | Approval is by contract, with sandboxes and certification ([Expedia Rapid](https://developers.expediagroup.com/rapid/setup), [Booking.com](https://developers.booking.com/demand/docs/getting-started/prerequisites)). These platforms carry no advisor amenities. | Trade portals and sales teams are open to anyone ([Aman](https://www.aman.com/trade-professionals/overview), [Auberge](https://auberge.com/travel-professionals/)). Preferred status comes later. | Gives the widest access from the first day. |
| **Customer and data ownership** | This is the main risk. Some hosts keep host-generated leads: Avoya and Departure Lounge list "lead belongs to host agency", while Fora lists "agent" ([HAR](https://hostagencyreviews.com/hosts/avoya-travel)). Exit and non-solicit terms are not published. | Biluxr owns everything. | Biluxr owns the front end. The supplier also receives guest data. Booking.com redirect flows hand the customer to Booking.com ([Booking.com](https://developers.booking.com/demand/docs/getting-started/overview)). | Biluxr owns the relationship. The hotel holds stay data under its own privacy policy. | Ownership can be set in the host contract. Biluxr's own CRM and membership agreement should be the system of record. |
| **Integration limits** | No member API. Bookings go through host portals or GDS. | Needs a GDS or booking tools. Amadeus self-service has closed; its Enterprise APIs require a contract ([Amadeus](https://amadeus.com/en/industry-messaging/statement-regarding-amadeus-for-developers-portal)). | Best APIs, but certification is heavy. HBX checks vouchers, rate comments and source-market rules ([HBX](https://developer.hotelbeds.com/documentation/hotels/knowledge-base/certification-process/)). PCI compliance is required for property-collect bookings ([Expedia](https://developers.expediagroup.com/rapid/lodging/booking/property-collect)). | Mostly manual work by email and phone. | Biluxr's app records requests and confirmations. Booking stays in host tools. |
| **Regulatory responsibility** | The host carries most of the burden, including accreditation and E&O. Florida requires an annual $50 filing for each independent sales agent ([FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel)). | Full responsibility. Florida Seller of Travel registration costs $300 plus a bond of up to $25,000 ([FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel)). IATAN requires two years of experience for the qualifying person, $10,000 of capital for a new business, and E&O insurance ([IATAN](https://www.iata.org/globalassets/iatan/documents/iatan-accreditation-requirements.pdf)). | Biluxr becomes the seller (or the merchant) and takes on payment risk. Collecting card data brings PCI obligations. | Seller of Travel obligations still apply. | Shared. Biluxr registers itself in Florida; legal review needed. The host carries accreditation. |
| **Long-term value** | Fast start. Margin and brand control are both capped. | Highest margin and control, but it takes two or more years to qualify for the programs that matter. | Useful for non-luxury fill-in inventory. Weak brand fit. | Builds a lasting advantage in Miami. | Highest |

**Conclusion.** No single structure works for a pre-launch luxury concierge. Accreditation alone does not open brand programs, and B2B platforms do not deliver the hotel benefits members would value. Direct relationships take time to earn.

## 2. Recommended initial structure

Biluxr should run a **combination**. A luxury, Virtuoso-member **host agency** acts as the accreditation and booking layer, and Biluxr stays the client-facing membership and concierge brand. In parallel, Biluxr builds **direct relationships** with Miami properties. B2B APIs wait until Biluxr has an in-app booking flow and real demand data.

Year-one requirements:

1. **Host contract terms that protect Biluxr.** Clients and data stay with Biluxr, client-facing use of the Biluxr name is allowed, and no non-solicit clause applies to Biluxr's own members. OutsideAgents/Opulence says agencies can "maintain your agency brand" ([Opulence](https://outsideagents.com/opulence-luxury-travel-advisor-division/)). That makes it the brand-preserving fallback if a Virtuoso host will not agree.
2. **Florida Seller of Travel registration** for Biluxr (or a confirmed exemption) before selling, with counsel confirming how host and agent filings interact ([FDACS](https://www.fdacs.gov/Business-Services/Sellers-of-Travel)).
3. **A path to independent accreditation.** Hiring a qualifying person with two years of experience could shorten the IATAN timeline ([IATAN](https://www.iata.org/globalassets/iatan/documents/iatan-accreditation-requirements.pdf)). Even then, brand-program invitations will depend on production.
4. **A product-truth gate in the app.** A benefit shows as confirmed only after the hotel confirms it.

## 3. First five hospitality relationships

1. **Gifted Travel Network (host)**, benchmarked against **Departure Lounge**. GTN accepts new advisors and brings Virtuoso membership, hotel elite programs and 150+ preferred partners ([GTN hosting](https://www.giftedtravelnetwork.com/hosting)). Its directory listing shows no minimum sales ([HAR](https://hostagencyreviews.com/hosts/gifted-travel-network)). Departure Lounge lists a $160,000 minimum, which may be negotiable ([HAR](https://hostagencyreviews.com/hosts/departure-lounge)). Virtuoso itself is out of reach for now: it requires an average of $200k in preferred-partner sales per advisor ([LATTE](https://latteluxurynews.com/2026/08/27/revealed-virtuoso-sets-minimum-sales-goal-for-every-advisor/)). This is the gateway to the four relationships below.
2. **Marriott STARS (and Luminous).** STARS covers Ritz-Carlton, St. Regis, BVLGARI, EDITION and Luxury Collection, which is the densest luxury footprint in Miami (inferred). Benefits are consistent: breakfast for two, a $100 credit and an upgrade subject to availability ([OMAAT](https://onemileatatime.com/guides/marriott-stars-luminous/)). Book through the host and build property-level sales contacts.
3. **Four Seasons Preferred Partner.** The program is by invitation. Benefits are among the strongest: breakfast per bedroom, a credit of $100 or more, and an upgrade subject to availability ([OMAAT](https://onemileatatime.com/guides/four-seasons-preferred-partner/), [Prince of Travel](https://princeoftravel.com/prince-collection/four-seasons-preferred-partner/)). Book through the host, then work toward a direct relationship with the South Florida properties. Which South Florida properties to approach is still to be confirmed.
4. **Aman, regional relationship.** Aman Miami Beach opens in 2028 ([Aman](https://www.aman.com/trade-professionals/overview)). Registering on the trade portal and getting to know the regional sales team now positions Biluxr before opening, when pre-opening relationships form. No advisor amenity program is published, so do not promise one.
5. **Rosewood Elite, through the host.** It fits the brand well and is a common destination for globally mobile members. Benefits: breakfast for two, an upgrade based on availability, and property-specific amenities, on published rates and Elite offers only ([OMAAT](https://onemileatatime.com/guides/rosewood-elite/)).

**Held back:**
- Hilton for Luxury and Mandarin Oriental Fan Club are invitation-only for top producers, and Mandarin Oriental Miami does not reopen until 2030 ([Mandarin Oriental](https://www.mandarinoriental.com/en/fan-club)).
- Signature ($2M minimum) and Serandipians (capped, vetted membership) are out of reach for now ([HAR](https://hostagencyreviews.com/consortia/signature-travel-network), [The Traveler](https://www.thetraveler.org/traveller-made-courts-u-s-luxury-agencies-as-seats-open/)).
- Bedbanks (HBX, Expedia Rapid, WebBeds, RateHawk, TBO) wait for phase 2.
- Expedia TAAP can be a zero-build backstop once credentials exist ([TAAP](https://www.expediataap.com/)).

## 4. Hotel-benefits model note

Advisor programs share a common pattern:
- **Daily breakfast for two** (per room or per bedroom).
- **A one-time property credit**, usually about $100. Some programs scale it: $100-$200 depending on room type (Four Seasons, Dorchester), or €100 rising to €200 for stays of two nights or more (Oetker).
- **A room upgrade.**
- **Early check-in and late check-out.**
- **A welcome amenity.**

Sources: Virtuoso ([OMAAT](https://onemileatatime.com/guides/virtuoso-hotels-travel-agent/)), Signature ([Signature](https://www.signaturetravelnetwork.com/)), STARS, Four Seasons, Rosewood, Hilton ([Hilton](https://www.hilton.com/en/portal/travel-agents/hilton-for-luxury/)), Accor, Belmond, Peninsula and Hyatt (OMAAT guides cited in the dataset).

**Availability-dependent benefits are never guaranteed.** Upgrades, early check-in and late check-out are stated as "subject to availability" or "based on availability" in almost every program. Even upgrades "guaranteed at booking" (PenClub, Oetker) carry exclusions or depend on availability at booking time ([OMAAT PenClub](https://onemileatatime.com/guides/peninsula-penclub/), [OMAAT Oetker](https://onemileatatime.com/guides/oetker-collection-pearl-partner/)). Credits and inclusions vary by property and by eligible rate. Rosewood benefits, for example, apply only to published rates and Elite offers.

What this means for the product:
- Show only what a booking actually holds. Breakfast and credit appear only after the hotel confirms them for that reservation.
- Show upgrades and early or late timing as "requested, subject to availability" until the hotel confirms at check-in.
- Never advertise a program benefit Biluxr cannot book through its current host.
- Most amenity details above come from third-party guides written by an affiliated advisor (OMAAT), because official program pages were blocked or behind logins. Confirm each with the host or brand before displaying it.

## 5. Gaps

- **Official pages blocked or unavailable:** Virtuoso, Fora pricing, Serandipians, TBO, Four Seasons, Hyatt, Peninsula, Dorchester, Oetker, Six Senses/IHG, One&Only/Kerzner, Accor Preferred and the Rosewood Elite program pages.
- **Not researched:** The web search budget ran out, so Sabre hotel content and the One&Only, Six Senses and Auberge advisor programs are unverified.
- **Not published anywhere:** host contract terms on client ownership.
