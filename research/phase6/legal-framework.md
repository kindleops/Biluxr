# Legal decision framework for the founder

Prepared 2026-12-11. **This is a decision framework, not legal advice.** It sorts the open legal choices, proposes defaults and lists what to ask counsel. Nothing here has been cleared by counsel. No entity has been formed, nothing has been filed or registered, and no agreement exists.

Sources are the phase 4 and 5 research files and `src/lib/launch/activation.ts`, cited inline. Question numbers (E1–E4, 1–39) refer to `research/phase5/legal-review.md`. Costs come only from the repo.

---

## 1. Entity structure

Every supplier application names a legal entity. Blacklane's agency form asks for "the contracting party's legal name, or a registered fictitious name" (`blacklane.md` §3). Fora pays an LLC once linked (`hospitality-decision.md` F6). The bank, Stripe and FDACS all follow from the entity (`activation.ts`: `business-bank`, `payments-test`, `seller-of-travel` depend on `legal-entity`).

### Options

- **(a) New standalone LLC.** Owned by the founder directly.
- **(b1) New subsidiary LLC under Luxor International.** Only if Luxor International exists and is in good standing.
- **(b2) A trade name (DBA) of Luxor International.** Same condition. Luxor International itself would be the contracting party.

**Do not assume Luxor International exists.** Before (b1) or (b2) is considered, the founder confirms in writing:

1. Its exact legal name and entity type.
2. Its state of formation, and whether it is registered in Florida.
3. That it is active and in good standing, with annual reports filed.
4. Its owners, officers and voting percentages.
5. Debts, guarantees, claims, litigation or tax liabilities it carries.
6. What business it does now, and whether that business conflicts with Biluxr or could pull Biluxr into its liabilities (or the reverse).
7. Whether its owners have sold travel through any entity in the last five years. FDACS asks this (559.928(1)).

### Comparison

| Factor | (a) Standalone LLC | (b1) Subsidiary of Luxor International | (b2) DBA of Luxor International |
|---|---|---|---|
| Liability separation | Clean. Biluxr's risk stays in Biluxr. | Separate entity, but parent's affairs and any guarantees need review. | None. Member claims reach all of Luxor International's assets, and its liabilities reach Biluxr's. |
| Supplier applications | Biluxr is the named party. | Biluxr subsidiary is the named party; parent may be asked about. | Luxor International is the named party on every application. |
| Stripe and banking | Own EIN and account. | Own EIN and account. | Luxor International's EIN and accounts; membership money mixes with other business. |
| Seller of Travel | Biluxr registers. | Biluxr registers. A registration is not valid for an affiliate (559.928(6)). Owners' other travel entities disclosed. | Luxor International registers, so its whole business sits under the registration and its name appears on every contract and ad (559.928(5)–(6), E3). |
| Insurance | Biluxr's own policies. | Own policies, or named on the parent's if the insurer agrees. | Luxor International's policies must be extended to concierge and travel work. |
| Cost (FL figures, placeholders) | $125 formation, $138.75 annual report ($538.75 after 1 May), registered agent $125/yr or $0; counsel $600–$2,000 flat (`launch-costs.json`) | Same filing fees, plus counsel time on the parent structure (unpublished) | Fictitious-name fee not in the repo (unpublished); counsel time on the parent (unpublished) |
| Time | Not stated in the repo | Not stated; depends on confirming the parent | Not stated; depends on confirming the parent |

Formation state is a separate choice. A Delaware LLC costs $70 to file and $400 a year, plus $125 to qualify in Florida (`legal-review.md` §1). Florida is not assumed. The `legal-entity` item on the Activation Desk was reworded in Phase VI so it no longer presumes a Florida LLC.

**Recommended default: (a), a new standalone LLC, or (b1) if Luxor International is confirmed and counsel prefers a holding structure. Not (b2).** Question for counsel (E1, E2): "Given our owners and tax position, should Biluxr be a standalone LLC or a subsidiary of Luxor International, in which state, and does either route help or constrain the Seller of Travel position?"

---

## 2. Florida Seller of Travel

**Planning assumption: full registration.** That means $300 a year plus a bond of up to $25,000, with a premium of about $250–$500 a year (`launch-costs.json`; `MINIMUM_BUDGET` carries $800). The reason: Biluxr collects membership fees directly from purchasers. Florida's definition covers "any business entity offering membership in a travel club or travel services for an advance fee" (559.927(11)). The $50 independent-agent filing requires that the agent take no fee "directly from the purchaser" (559.927(5), 559.928(3)). A membership fee likely fails that test.

**This is not settled.** Counsel must confirm it. Open points (`legal-review.md` §2): whether a fee priced only for non-travel services changes the result; whether any tier is a "vacation certificate" (559.927(14)), which raises the bond to $50,000; and whether registration is needed before pre-launch marketing (E4). Operating unregistered carries civil and criminal penalties (559.936, 559.937).

---

## 3. Aviation referrals

Biluxr does not operate aircraft and never holds operational control. **A referral arrangement is not automatically exempt from 14 CFR Part 295.** The rule reaches anyone who "holds out, sells or undertakes to arrange" single-entity charter (295.3), including a bona fide agent (295.5(c)). DOT keeps no broker registry and its rule does not address pure referral sources (`aviation-shortlist.md`).

Rules until counsel rules otherwise:

- Biluxr never presents itself as an operator, carrier or broker.
- Biluxr does not compare broker quotes, relay acceptance, sign for a member or collect charter money. Each likely makes it a broker or indirect air carrier.
- No wholesale pricing and no seat sales.
- Every aviation mention carries the draft statement, final wording from counsel: *"Biluxr is not an air carrier and does not operate aircraft. Flights are arranged through licensed air charter brokers and operated by properly licensed direct air carriers, which hold operational control."*
- The referral fee is disclosed to the member in writing before a quote is accepted.

Questions for counsel (14–18; `aviation-shortlist.md` Q1–Q12): does listing "private aviation" count as holding out? Does any partner agreement contain appointment language? How must the 5–8% Linear commission be disclosed?

---

## 4. Membership agreement

Counsel drafts from the outline in `membership-sales-kit.md` §E. Points that need a decision:

- **Auto-renewal (501.165).** If it applies: clear disclosure, notice 30–60 days before the cancellation deadline, cancellation by the same means as sign-up. A violation voids the renewal clause. "Consumer" excludes business-purpose contracts, which matters for family-office memberships. ROSCA may also apply. Default to propose: manual annual renewal by invoice (Q32).
- **Refunds and unearned fees.** The model treats collected but unearned fees as a liability, refundable under the agreement (`corrected.ts`). Any nonrefundable term must be disclosed before the fee is accepted (559.9335(10)). Waivers of the Act are void unless required by supplier contracts and fully disclosed (559.936(5)). A pro-rata rule is needed for mid-term cancellation (Q34).
- **Limitation of liability.** Outline proposes a cap at fees paid in the prior 12 months, with legal carve-outs. Counsel checks enforceability under FDUTPA.
- **Supplier terms flow-through.** Each booking is a contract between the member and the supplier. Blacklane: free cancellation more than one hour out. Linear: credit, not refund, more than 48 hours out. Blacklane's US terms impose arbitration on anyone booked for (Q33, Q35).
- **No medical or security services.** Biluxr coordinates. It directs members to emergency services and their own assistance cover (`corrected.ts`).
- **Data and privacy.** 501.715 applies below the $1bn threshold; sharing sensitive data with suppliers may need consent. Breach notice under 501.171. CCPA likely out of scope; counsel confirms (Q37–Q39).

---

## 5. Referral partners

Default for every partner type: **unpaid introductions, with the person's consent, until counsel agrees otherwise.** The Activation Desk already says to send no referral compensation offer before counsel's review (`batch-referrals`).

| Partner | Rule to check | Default |
|---|---|---|
| Real-estate licensee | Fla. Stat. 475.25(1)(h) bars paying referral fees to unlicensed persons; RESPA §8 | Unpaid. A developer may buy memberships directly; nothing routed through agents |
| Wealth manager, bank, trust company | SEC Marketing Rule; FINRA Rule 3220; the firm's own gift policy | Unpaid. No gifts or complimentary memberships to advisers without checking their firm's policy |
| Yacht broker | Ch. 326 (sale commissions go only to licensed brokers); 46 U.S.C. 2101 passenger-for-hire risk | No fee on sales. Charter fees only after counsel (Q19–Q22) |
| Any paid arrangement | FTC Endorsement Guides | Disclose the material connection |

Source: `membership-sales-kit.md` compensation checklist; `launch-costs.json`.

---

## 6. Insurance

| Cover | Figure in repo | Note |
|---|---|---|
| General liability | $350/yr median | `launch-costs.json` |
| Professional (E&O) | $270–$451/yr for plain travel agents | Concierge scope and higher limits will cost more. Fora's E&O covers claims against Fora in the US only; "LLCs marketed independently of Fora are likely not covered" (F10). Biluxr needs its own policy. |
| Cyber | $400–$1,609/yr | Member data pushes toward the high end |
| Workers' compensation | $872/yr median | Needed with the first employee if Florida requires it. The repo notes 4+ employees, unverified |
| Non-owned aircraft | Unpublished | Ask counsel whether to carry it or disclose none (Q23) |

The desk range is $1,020–$2,410 a year; `MINIMUM_BUDGET` carries $1,201.

---

## 7. Decision table

| Decision | Options | Recommended default | Why | Needs counsel? | Cost | Blocks first paying member? | Item id |
|---|---|---|---|---|---|---|---|
| Entity structure | Standalone LLC; Luxor subsidiary; Luxor DBA | Standalone LLC (or subsidiary if Luxor confirmed) | Liability separation; clean supplier and FDACS filings | Yes | $125 + $138.75/yr + agent $0–$125; counsel $600–$2,000 | Yes | `legal-entity` |
| Formation state | Florida; Delaware + FL qualification | Counsel's choice | Tax and investor position | Yes | DE $70 + $400/yr + $125 FL | Yes | `legal-entity` |
| Counsel scope | Hourly; flat fees | Written scope and cap | Regulatory opinion unpriced | — | $399–$427/hr; budget line $5,590 | Yes | `counsel-review` |
| Seller of Travel | Full registration; $50 agent filing | Full registration | Fees collected from purchasers | Yes | $300/yr + bond premium $250–$500 | Yes | `seller-of-travel` |
| Renewal model | Auto-renewal; manual invoice | Manual invoice | Fewer 501.165 and ROSCA duties | Yes | Within agreement fee $1,000–$4,358 | Yes | `membership-agreement` |
| Refund terms | Pro-rata; partly nonrefundable | Pro-rata on unearned fee | 559.9335(10), 559.936(5) | Yes | Within agreement fee | Yes | `membership-agreement` |
| Insurance | GL, E&O, cyber; add aircraft | GL + own E&O + cyber | Host E&O does not cover Biluxr | Limits only | $1,020–$2,410/yr | Yes | `insurance` |
| Local tax receipts | County and City | Apply after FDACS | Need FDACS certificate first | No | County $45–$75; City unpublished | Yes (desk corrected in Phase VI) | `business-tax-receipt` |
| Aviation | Referral; agent; principal | Disclosed referral only | Part 295 exposure | Yes | $0 fixed; 5–8% commission earned | No | `aviation-partner` |
| Referral pay | Unpaid; paid | Unpaid | 475.25, SEC, FINRA, Ch. 326 | Yes | $0 | No | `batch-referrals` |

---

## 8. What must not be assumed

- No legal clearance has been obtained for anything.
- No entity, EIN, registration, bond, policy or tax receipt exists.
- Luxor International's existence, standing and fitness are unconfirmed.
- Fora's Florida registration is not Biluxr's. ST43973 is not FDACS-verified.
- Brand permission is not automation permission. Nothing is pulled from the Fora Portal, Virtuoso or Fora Reserve without written consent.
- Host E&O is not Biluxr's E&O.
- "The relationship remains with you" may mean the advisor, not Biluxr.
- Concierge fees allowed by Fora does not mean a membership fee is approved.
- A referral is not automatically outside Part 295.
- Blacklane's US terms bar use "on behalf of third parties". Agency use must be clarified first.
- A partner's trademark may not appear in Biluxr materials without written authorization (559.9335(16)).
- The local tax receipt now blocks the first paying member on the desk, matching `legal-review.md` §1 (receipts before any fee). Counsel confirms the order relative to the FDACS certificate.

---

## 9. Questions for the first counsel meeting

Ordered by what blocks the first paying member. Numbers refer to `legal-review.md`.

1. Standalone LLC or Luxor International subsidiary, which state, which owners? Does Luxor's structure help or constrain Seller of Travel? (E1, E2)
2. Will a trade name be used, and must the Seller of Travel statement use the registered name? (E3)
3. Confirm that Biluxr must register as a seller of travel. Is any other pathway open? (1, 2)
4. Must Biluxr register before pre-launch or waitlist marketing? (E4)
5. Does any tier risk being a vacation certificate, and what drafting avoids it? (3)
6. Approved wording and placement for the registration statement. (5)
7. Out-of-state members: other states' registrations, or geo-limit at launch? (4)
8. Auto-renewal or manual renewal; does 501.165 or ROSCA apply? (30–32)
9. Can any part of the fee be nonrefundable, and how is it disclosed? Pro-rata rule? (11, 34)
10. Should the fee be allocated between travel and non-travel services? (12)
11. Enforceability of the liability cap and supplier flow-through wording. (33)
12. Stripe checkout for fees only; member's card on file for rides rather than Biluxr's card. (26, 27)
13. Confirm Biluxr is not merchant of record for hotel stays. (25)
14. Insurance limits for E&O, GL and cyber; non-owned aircraft cover. (23, 24)
15. Sensitive-data consent and supplier breach terms. (37, 38)
16. Order of local tax receipts relative to the first fee.
17. Host agreement terms to fix before signing; staff as Fora advisors while Biluxr collects fees. (6–10)
18. Blacklane's arbitration and "third parties" clauses. (35)
19. Aviation: which acts make Biluxr a broker; disclosure wording; appointment language. (14–18)
20. Referral compensation by partner type; yacht referral rules. (19–22, 29)
21. Florida sales tax on membership fees, for the accountant. (13)
