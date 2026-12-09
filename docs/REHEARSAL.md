# Founding-member rehearsal (simulated)

> **Simulated.** No real member, partner, payment or booking is involved. The
> rehearsal runs in the isolated test database on every `npm run test:db`
> (`tests/db/rehearsal.test.mjs`). Every name ends in "(rehearsal)", every
> address uses `@rehearsal.test`, the payment is a test-mode processor event,
> and no supplier is contacted. Nothing here is evidence of commercial
> activity.

The point is that the first real member should not be the first full test. Each
step below goes through the same database rules production uses, so if a rule
is wrong the rehearsal fails.

## The run

| #   | Step                                             | What the system enforces                                                                                                                                                           |
| --- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Founder designates the member as founding        | The founding number comes from `staff_designate_founding`, capped by the cohort size.                                                                                              |
| 2   | A $15,000 annual invoice is issued and opened    | Invoices are test mode unless live payments are authorized in `app_settings`; the amount is fixed once issued.                                                                     |
| 3   | A simulated signed processor event marks it paid | Only `apply_payment_event` (service role, the webhook) can mark a card invoice paid. Test-mode money never appears in cash collected.                                              |
| 4   | The member asks for a Palm Beach weekend         | Members write requests; only staff draft plans.                                                                                                                                    |
| 5   | The concierge proposes villa, flight and car     | Every proposal starts unverified, and nothing is shown as available until a supplier confirms.                                                                                     |
| 6   | **Complication: quote expiry**                   | The villa quote had expired, so the step could not go to the member until the quote was refreshed.                                                                                 |
| 7   | Aviation operator check                          | The flight could not go to the member until a named operating carrier and certificate were recorded as verified by staff.                                                          |
| 8   | **Complication: changed arrival time**           | The member asked for changes to the car, which returned it to a proposal. The time could change only then, and the member approved it again.                                       |
| 9   | **Complication: unavailable accommodation**      | The villa was declined by the supplier. An alternative replaced it while declined. It could not be requested before the member approved it, and it was confirmed with a reference. |
| 10  | **Complication: provider cancellation**          | The operator cancelled the confirmed flight, and the dependent airport car was flagged for review with the reason.                                                                 |
| 11  | **Complication: alternative transport**          | A chauffeured drive replaced the flight through the same approve, request and confirm path, and the unneeded car was cancelled.                                                    |
| 12  | Arrival                                          | The member issued a one-time code. The partner redeemed it once and saw "Founding member". The second use was refused.                                                             |
| 13  | Clean-up check                                   | No live invoice exists and no outreach was sent.                                                                                                                                   |

## What the rehearsal does not cover

- Real supplier response times, or real quotes and availability.
- A real Stripe checkout. The sandbox checkout test is a separate founder
  action on the Activation Desk (`payments-test`), and it needs Stripe test
  keys.
- Email delivery: no sender identity is configured.
- The member's experience on a phone. The end-to-end suite covers the screens
  with demo data, which is also fictional.

## For the founder

Read the table, then record the "Founding-member rehearsal reviewed" item on
the Activation Desk as done, or list what should change. For evidence, link
this file and the passing test run.
