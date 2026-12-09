/**
 * SIMULATED founding-member rehearsal (Phase IV §21). Every person, partner,
 * payment and booking here is fictional and lives only in the test database:
 * names end in "(rehearsal)", addresses use @rehearsal.test, the payment is a
 * test-mode event and no supplier is contacted. It walks one founding member
 * from invoice to a confirmed weekend through five complications, using the
 * same database rules that production uses. See docs/REHEARSAL.md.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, createUser, db, one, rejects } from "./helpers.mjs";

let concierge, founder, member, partnerUser, partner, request, invoice;
const steps = {};

const add = (fields) =>
  as(concierge, () =>
    one(
      `insert into public.request_plan_steps (request_id, category, title, starts_at, depends_on, estimate_minor, currency, quote_expires_at, provider_label)
       values ($1, $2, $3, $4, $5, $6, 'USD', $7, $8) returning id`,
      [
        request,
        fields.category,
        fields.title,
        fields.startsAt ?? null,
        fields.dependsOn ?? [],
        fields.estimate ?? null,
        fields.quoteExpiresAt ?? null,
        fields.provider ?? null,
      ],
    ),
  ).then((r) => r.id);
const move = (id, state, extra = "") =>
  as(concierge, () =>
    db.query(`update public.request_plan_steps set state = $2 ${extra} where id = $1`, [id, state]),
  );
const decide = (id, decision, note = null) =>
  as(member, () =>
    db.query("select public.member_decide_plan_step($1, $2, $3)", [id, decision, note]),
  );
const get = (id) => one("select * from public.request_plan_steps where id = $1", [id]);
const later = (hours) => new Date(Date.now() + hours * 3_600_000).toISOString();

async function asService(fn) {
  await db.query("begin");
  try {
    await db.query("set local role service_role");
    await db.query(`select set_config('request.jwt.claims', '{"role":"service_role"}', true)`);
    const result = await fn();
    await db.query("commit");
    return result;
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}

before(async () => {
  await db.connect();
  concierge = await createStaff("concierge@rehearsal.test");
  founder = await createStaff("founder@rehearsal.test", "admin");
  member = await createMember("founding.member@rehearsal.test");
  partnerUser = await createUser("frontdesk@rehearsal.test", "Front Desk (rehearsal)");
  await db.query("update public.profiles set role = 'provider' where id = $1", [partnerUser]);
  partner = (
    await one(
      "insert into public.providers (name, status) values ('Harbor Villa (rehearsal)', 'vetting') returning id",
    )
  ).id;
  await db
    .query("update public.providers set status = 'approved' where id = $1", [partner])
    .catch(() => {});
  await db.query("insert into public.provider_users (provider_id, user_id) values ($1, $2)", [
    partner,
    partnerUser,
  ]);
});

after(async () => {
  await db.end();
});

describe("simulated founding-member rehearsal", () => {
  test("1. the founding designation and a test-mode invoice, paid by a simulated processor event", async () => {
    const { id: membership } = await one("select id from public.memberships where member_id = $1", [
      member,
    ]);
    const number = (
      await as(founder, () => one("select public.staff_designate_founding($1) as n", [membership]))
    ).n;
    assert.ok(number >= 1);

    invoice = await as(concierge, () =>
      one(
        "insert into public.membership_invoices (member_id, kind, description, amount_minor) values ($1, 'annual', 'Founding Membership (rehearsal)', 1500000) returning id, processor_mode",
        [member],
      ),
    );
    assert.equal(invoice.processor_mode, "test");
    await as(concierge, () =>
      db.query(
        "update public.membership_invoices set status = 'open', checkout_session_id = 'cs_test_rehearsal' where id = $1",
        [invoice.id],
      ),
    );
    const applied = await asService(() =>
      one(
        "select public.apply_payment_event('stripe', 'evt_rehearsal_1', 'checkout.session.completed', 'test', $1, 1500000, 'usd', 'pi_rehearsal') as r",
        [invoice.id],
      ),
    );
    assert.equal(applied.r, "applied");
    const paid = await one(
      "select status, processor_mode from public.membership_invoices where id = $1",
      [invoice.id],
    );
    assert.deepEqual(paid, { status: "paid", processor_mode: "test" });
    // A test-mode payment is never counted as cash collected.
    const live = await as(founder, () =>
      all("select * from public.payments_reconciliation() where mode = 'live'"),
    );
    assert.equal(live.length, 0);
  });

  test("2. the member asks; the concierge proposes villa, flight and car", async () => {
    request = (
      await as(member, () =>
        one(
          "insert into public.requests (member_id, title, brief) values ($1, 'Palm Beach weekend (rehearsal)', 'Friday evening to Sunday, two of us, a quiet villa and a short flight.') returning id",
          [member],
        ),
      )
    ).id;
    steps.villa = await add({
      category: "hotel",
      title: "Harbor Villa, two nights (rehearsal)",
      estimate: 480000,
      quoteExpiresAt: later(-1),
      provider: "Harbor Villa (rehearsal)",
    });
    steps.flight = await add({
      category: "aviation",
      title: "Light jet MIA–PBI (rehearsal)",
      startsAt: later(72),
      estimate: 900000,
    });
    steps.car = await add({
      category: "mobility",
      title: "Sedan from PBI (rehearsal)",
      startsAt: later(73),
      dependsOn: [steps.flight],
      estimate: 30000,
    });
    // A proposal is never shown as confirmed availability.
    assert.notEqual((await get(steps.villa)).availability_class, "verified");
  });

  test("complication: the villa quote expired before the member saw it", async () => {
    await rejects(move(steps.villa, "awaiting_member"), /quote expired/);
    await as(concierge, () =>
      db.query("update public.request_plan_steps set quote_expires_at = $2 where id = $1", [
        steps.villa,
        later(48),
      ]),
    );
    await move(steps.villa, "awaiting_member");
  });

  test("the flight cannot reach the member until a licensed operator is verified", async () => {
    await rejects(move(steps.flight, "awaiting_member"), /operating carrier/);
    await as(concierge, () =>
      db.query(
        "update public.request_plan_steps set operator_name = 'Example Air Charter (rehearsal)', operator_certificate = 'EXRH001X', operator_verified_at = now() where id = $1",
        [steps.flight],
      ),
    );
    await move(steps.flight, "awaiting_member");
    await move(steps.car, "awaiting_member");
    for (const id of [steps.villa, steps.flight]) await decide(id, "approve");
  });

  test("complication: the arrival time changes, so the car goes back to a proposal", async () => {
    await decide(steps.car, "revise", "We now land at 18:30, not 17:00.");
    await as(concierge, () =>
      db.query("update public.request_plan_steps set starts_at = $2 where id = $1", [
        steps.car,
        later(74.5),
      ]),
    );
    await move(steps.car, "awaiting_member");
    await decide(steps.car, "approve");
    assert.ok((await get(steps.car)).member_approved_at);
  });

  test("complication: the accommodation is unavailable, and an alternative is proposed", async () => {
    await move(steps.villa, "requested");
    await move(steps.villa, "declined");
    // Changed only because it was declined; the member must approve the new one.
    await as(concierge, () =>
      db.query(
        "update public.request_plan_steps set title = 'Ocean Cottage, two nights (rehearsal)', provider_label = 'Ocean Cottage (rehearsal)', estimate_minor = 420000, quote_expires_at = $2 where id = $1",
        [steps.villa, later(48)],
      ),
    );
    await move(steps.villa, "proposed");
    await rejects(move(steps.villa, "requested"), /cannot move from proposed to requested/);
    await move(steps.villa, "awaiting_member");
    await decide(steps.villa, "approve");
    await move(steps.villa, "requested");
    await move(steps.villa, "confirmed", ", confirmation_number = 'OC-REHEARSAL-1'");
    assert.equal((await get(steps.villa)).availability_class, "verified");
  });

  test("complication: the operator cancels a confirmed flight; the car is flagged", async () => {
    await move(steps.flight, "requested");
    await move(steps.flight, "confirmed", ", confirmation_number = 'EX-REHEARSAL-9'");
    await move(steps.flight, "cancelled");
    const car = await get(steps.car);
    assert.equal(car.needs_review, true);
    assert.match(car.review_reason, /cancelled/);
  });

  test("complication: alternative transport replaces the flight and the car is re-planned", async () => {
    steps.drive = await add({
      category: "mobility",
      title: "Chauffeured SUV Miami–Palm Beach (rehearsal)",
      startsAt: later(72),
      estimate: 85000,
    });
    await move(steps.drive, "awaiting_member");
    await decide(steps.drive, "approve");
    await move(steps.drive, "requested");
    await move(steps.drive, "confirmed", ", confirmation_number = 'CH-REHEARSAL-4'");
    // The airport car is no longer needed.
    await move(steps.car, "cancelled");
    const states = await all(
      "select title, state from public.request_plan_steps where request_id = $1 order by created_at",
      [request],
    );
    assert.deepEqual(
      states.map((s) => s.state),
      ["confirmed", "cancelled", "cancelled", "confirmed"],
    );
  });

  test("on arrival, the partner confirms membership with a one-time code", async () => {
    const issued = await as(member, () =>
      one("select * from public.member_issue_credential_code(null, true)"),
    );
    const check = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code($1)", [issued.code]),
    );
    assert.equal(check.valid, true);
    assert.equal(check.designation, "Founding member");
    const reuse = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code($1)", [issued.code]),
    );
    assert.equal(reuse.valid, false);
  });

  test("nothing in the rehearsal reached a live processor or the outreach switch", async () => {
    const live = await all(
      "select id from public.membership_invoices where processor_mode = 'live'",
    );
    assert.equal(live.length, 0);
    const sent = await all(
      "select id from public.outreach_messages where status = 'sent' and recipient_email like '%@rehearsal.test'",
    );
    assert.equal(sent.length, 0);
  });
});
