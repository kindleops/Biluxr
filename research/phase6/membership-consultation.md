# Membership consultation and private presentation

Prepared 2026-12-11 for the founder. Builds on `research/phase5/founder-sales-process.md` and `research/phase4/membership-sales-kit.md` §C. Sources: `SERVICE_COMMITMENTS` (`src/lib/economics/corrected.ts`), `FOUNDING_OFFERS` (`src/lib/economics/launch.ts`), `src/lib/economics/labor.ts`, `docs/BRAND.md`, `research/phase4/FACTS.md`.

**Status.** The Founding offer is a proposal until the founder records the decision on the Activation Desk. Until then, use this for rehearsal and research conversations only, and quote no fee.

---

## PART A: Founder-led consultation framework

### A1. Purpose

The consultation finds out, in both directions, whether Biluxr can serve this person well now. It is not a pitch. The founder leaves with a yes, no or not yet; the prospect leaves knowing exactly what exists today. A bad first member costs more than an empty seat.

### A2. Who is invited

- Real people only, introduced by name with their consent: the founder's own network first, then batch-one referral partners once a partner has agreed to introduce.
- Never purchased lists, scraped contacts, or anyone who has not agreed to a conversation.
- Demo members (`src/lib/demo`) and rehearsal records ("(rehearsal)", `@rehearsal.test`) are fictional. They are never approached, counted or mentioned as people.
- **Cap.** The founder alone can serve about 11 Founding members at baseline hours (`labor.ts`, `founderCapacity`). Do not take consultations to agreement beyond that number until the first concierge is hired, whatever the 20 founding seats in `FOUNDING_OFFERS` allow.

### A3. Preparation (15 minutes, the day before)

Use only public information and the founder's own notes:

- What the introducer said the person needs.
- Public professional context: role, home city, any public move or project.
- Which launch categories are open on the day, and which are not.
- The founder's own capacity: members served, open requests, hours left.

Never research or infer anyone's finances: no property records, valuations, net-worth estimates or guesses from lifestyle.

### A4. The 45-minute agenda

| Time | Section | Aim |
|---|---|---|
| 0–5 | Open | Who the founder is, where Biluxr stands, that this is a two-way fit check. Ask permission to take notes. |
| 5–20 | Discovery | The questions in A5. Listen more than speak. |
| 20–28 | What exists today | Slides 1 to 4 of Part B. Optional demonstration of the member app in the demo environment, said out loud to be a demonstration. |
| 28–35 | Service commitments | Slides 5 to 8: hours, acknowledgement, included and charged, what Biluxr does not do. |
| 35–40 | Value | The non-anchoring questions in A7. |
| 40–45 | Concerns and next step | Objections (A8), then slide 9: what happens after the call. |

### A5. Discovery questions

Ask about needs and time, never about income, assets or net worth.

**Household**
1. Who would make requests: you alone, you and a partner, others in the household, an assistant or office?
2. Is anyone else involved in decisions about travel or plans?

**Travel pattern**
3. Where do you spend the year, and how much of it in South Florida?
4. How often are you travelling in a typical month, and is it mostly weekdays or weekends?

**Current arrangements**
5. Who arranges things today: you, an assistant, a family office, an agency, a card concierge, a villa agent?
6. Which of those would you keep regardless?

**Frustrations**
7. Tell me about the last arrangement that went wrong. What happened?
8. What takes up more of your time than it should?

**Response-time expectations**
9. When you send a request, how quickly do you expect an acknowledgement? And options?
10. How often do you need help in the evening or overnight, and for what?

**Categories**
11. Which do you arrange most: stays, transport and drivers, dining, events and experiences, villas, flights, yachts?
12. Is anything coming up in the next 60 days: a trip, a move, a celebration?

Write each frustration down as a plain sentence in the prospect's words. By the end, aim for three concrete requests Biluxr could take in the first 60 days.

### A6. Presenting what exists today

Say it once, calmly, and then move on: Biluxr is pre-launch; membership opens by invitation with a small founding cohort.

- **Categories.** Name the South Florida categories open at launch, and which are not. Promise nothing outside them.
- **Benefits.** No signed partnerships, no partner benefits. A benefit is mentioned only once confirmed in writing and recorded in the app.
- **Hotels.** Through the host-agency affiliation once it is in place. Claim no consortium or programme.
- **Aviation.** Through licensed operators and established brokers. Biluxr does not operate aircraft or act as a direct air carrier. No quote is confirmed until the broker confirms it.
- **Booking.** No live booking integrations; people source and confirm every request.
- **Not provided.** No medical, security or emergency assistance; Biluxr directs the member to emergency services and their own assistance cover.
- **Money.** Biluxr never advances supplier money. Members pay suppliers directly or through hosted checkout.

### A7. Willingness to pay without anchoring

Do not say a number first, and do not discount on the spot. See "Internal: pricing hypotheses to test" below for the method and the questions.

### A8. Objections

| They say | Honest answer |
|---|---|
| "You have no members yet." | "That is right. You would be among the first, you would shape the service, and I would serve you personally." Never give a count, remaining seats or a waiting list. |
| "Who are your partners?" | "None are signed yet. When a benefit is confirmed in writing, we will tell you." Never say partners are "on board". |
| "Why trust a new company?" | Point to what can be checked: the written agreement, payment through a hosted processor, no supplier money held by Biluxr, confirmations from the supplier itself. |
| "What if you cannot deliver?" | "Then I will tell you early and say why." Name the categories that are not open. |
| "What about refunds?" | "Our working position is that the unearned part of the fee is refundable. The exact terms are in the agreement, which counsel is reviewing; read it with your own adviser if you wish." Promise nothing more. |
| "What does this give me that my assistant does not?" | Answer from their own frustrations (A5, questions 7 and 8). If there is no good answer, say so. |

Record each objection verbatim. One with no honest answer is a gap, not something to talk past.

### A9. Qualification

**Good fit (all of these)**
- At least three concrete requests in categories open at launch within the first 60 days.
- Their pattern fits weekday cover (9:00–19:00 Eastern, Saturdays by message) with after-hours help limited to active-trip disruptions.
- Requests come from the member and at most one partner.
- They accept that supplier costs are separate and quoted per request.
- They are comfortable joining at the start, with no partner benefits.

**Disqualifiers (any one)**
- Needs 24/7 coverage, or fast overnight response, now.
- Needs household staff, several family members or delegates to make requests now.
- Needs medical, security or assistance services.
- Needs services Biluxr cannot deliver, or mainly needs a category not open at launch.
- Expects Biluxr to operate aircraft or guarantee charter availability.
- Values the membership mainly for partner benefits, or expects Biluxr to advance funds.
- Would take the founder past the capacity cap in A2.

**Black and Private are not offered.** Black is not offered until its staffing prerequisite exists: 07:00–01:00 cover, seven days, needs 4 people on the rota before the first sale (`labor.ts`, `coverageStaff`). Private needs 5 people for 24/7 cover, and **Private memberships are never sold before that operational capacity exists.** If someone needs that level, say it is not available and note the interest. Never accept a fee, deposit or commitment for either.

### A10. What is recorded, and where

In the prospect's application record (Command → Applications, as application notes), with the outcome in Command → Founding cohort:

- Source (the introducer) and consent to be contacted.
- Who would make requests; travel pattern; categories; current arrangements (provider types, not finances).
- Frustrations, objections and the willingness-to-pay answer, verbatim.
- Response-time expectations and three example requests.
- Fit decision and reason; follow-ups sent.

Never recorded: income, assets, net worth, account details, identity documents, health information, security arrangements, or anything about third parties beyond the need.

### A11. Follow-up

- Within one business day, one written summary: what was discussed, what Biluxr will and will not do, the next step.
- Then at most two follow-ups. No reply to the second: stop and close the record. The person may always come back.
- "No", "not now" or a request not to be contacted ends follow-up at once.
- No invented urgency, scarcity or deadlines.

### A12. Hand-off to the membership agreement

Only when all of these exist:

1. The founder has recorded the Founding offer and fee decision on the Activation Desk.
2. Counsel-approved membership terms exist. The sales kit's §E is an outline, not the agreement.
3. The Seller of Travel position is settled with counsel.

Then: a personal invitation (`/command/membership`), the agreement, and a hosted-checkout invoice. Payment runs through Stripe test mode until live payments are authorized; test payments never count. A person becomes a member only when the webhook confirms a live payment and the app records it.

---

## PART B: Private presentation

Use on a tablet or laptop in person. No prices appear on any slide.

### Slide 1. Biluxr

**On screen:** Biluxr. One relationship. Wherever life moves. A private membership concierge, founded in Miami, serving South Florida first.

**Speaker notes:** Introduce yourself. Say the conversation is as much about whether Biluxr fits them as the reverse.

### Slide 2. Where we are

**On screen:** Biluxr is pre-launch. Membership opens by invitation, with a small founding cohort. There are no members, signed partnerships or partner benefits yet. Anything we describe as confirmed will be confirmed in writing.

**Speaker notes:** Say this once and plainly, then move on. If asked how many people have joined, the answer is none.

### Slide 3. How a request moves

**On screen:** You ask once, by message or in the member app. We research and put options to you. We secure only what you approve. Nothing is shown as confirmed until the supplier confirms it.

**Speaker notes:** If showing the app, say it is the demo environment with fictional data. Never present demo members or bookings as real. Every booking is made by a person; there are no live integrations.

### Slide 4. What we coordinate

**On screen:** Stays, chauffeured transport, dining, events and experiences in South Florida, in the categories open at launch. Hotels further afield through our host-agency affiliation once it is in place. Private aviation through licensed operators and established brokers.

**Speaker notes:** Name which categories are open on the day, and which are not. Villas and experiences only where a route is open. Biluxr does not operate aircraft; the broker quotes and contracts the flight.

### Slide 5. Founding Membership: when we are there

**On screen:** Weekdays 9:00–19:00 Eastern. Saturdays by message. Acknowledgement within 2 business hours. Options within 1 business day; complex itineraries within 3. After hours: disruptions to an active trip, best effort within 60 minutes.

**Speaker notes:** After hours means the founder on call for an active trip only. It is not 24/7 cover. If they need more, say so now; it is a disqualifier, not something to work around.

### Slide 6. Founding Membership: who and how much

**On screen:** A named concierge: the founder at launch. You and one partner. Up to 8 open requests at a time; a multi-country trip counts as one project. Term: 12 months.

**Speaker notes:** Founding members receive a founding designation and a permanent member number, and a standing say in how the service develops. Renewal terms are in the agreement. Do not discuss the fee here.

### Slide 7. Included, and charged separately

**On screen:** Included: research, options, booking coordination, itinerary changes, dining and event requests, disruption handling in covered hours. Charged separately: every supplier cost, private aviation via the broker, event production, relocation, projects over 10 hours (quoted first).

**Speaker notes:** Members pay suppliers directly or through hosted checkout. Biluxr never advances supplier money. Anything over 10 hours is quoted before work begins.

### Slide 8. What Biluxr does not do

**On screen:** We do not operate aircraft or vessels. We do not provide medical or security services. We never advance supplier money. We promise no partner benefit until it is confirmed in writing. The member card is not a payment card.

**Speaker notes:** In a medical or security situation, Biluxr directs the member to emergency services and their own assistance cover. If asked for longer hours or wider household cover: not available until the staff exist.

### Slide 9. How joining works

**On screen:** A written summary of today. If we both want to proceed: an invitation, the membership agreement to read at your pace, then an invoice through secure hosted checkout. Membership begins when payment is confirmed.

**Speaker notes:** The invitation follows only once counsel-approved terms exist and live payments are authorized. Encourage them to read the agreement with their own adviser. No deadline.

### Slide 10. Your questions

**On screen:** What would not fit? We would rather know now. Tell us what you would need from us in the first 60 days.

**Speaker notes:** Capture objections verbatim. Close with the next step and when the summary will arrive. If the fit is poor, say so kindly and stop.

---

## Internal: pricing hypotheses to test

Never shown on a slide, written in a summary or quoted as an offer.

| Tier | Hypothesis | Status |
|---|---|---|
| Founding | $15,000 a year | A proposal for the founder's decision. Test it in conversation; do not quote it. |
| Black | $60,000 a year | Not offered. Needs 4 people on the rota before the first sale. |
| Private | $180,000 a year | Not offered. Needs 5 people; never sold before that capacity exists. |

**How to test without anchoring.** This replaces the direct-quote question in `founder-sales-process.md` step 9 until the founder approves a fee.

1. Ask about time and fees today, not wealth: "How many hours a month do you or your assistant spend arranging these things? Do you pay an agency, card concierge or villa agent?"
2. Let them name value first: "For this service, what annual fee would feel clearly worth it? Expensive? Too expensive to consider? So low you would doubt it?"
3. If they ask the fee: "The founder has not approved one yet. It will be in the written invitation if we both want to go ahead." Do not hint at a range.
4. For Black or Private interest, ask only which hours and how many people they would need covered. Record it; make no offer.
5. Record every answer verbatim in the application notes.

**Review after 10 consultations**, per `founder-sales-process.md`: if most answers sit at or above $15,000, hold it and protect service hours. If most fall below $12,000, the founding tier does not cover the founder's time; narrow the service or raise the fee for later cohorts, never lower service quality.
