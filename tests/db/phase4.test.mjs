/**
 * Phase IV: founder-authorized outreach batches, the Activation Desk, one-time
 * credential codes, test-mode payments, quote expiry, benefit evidence and the
 * AI spending ledger. Each rule is enforced by the database, not the screen.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, createUser, db, one, rejects } from "./helpers.mjs";

let staff, second, admin, member, lapsed, partnerUser, otherPartnerUser, provider, otherProvider;

/** Run as the processor's webhook would: the service role, no user session. */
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

async function createPartner(email, name) {
  const user = await createUser(email, `Partner ${name}`);
  await db.query("update public.profiles set role = 'provider' where id = $1", [user]);
  const { id } = await one(
    "insert into public.providers (name, status) values ($1, 'vetting') returning id",
    [name],
  );
  await db
    .query(
      "update public.providers set status = 'approved', test_request_status = 'passed' where id = $1",
      [id],
    )
    .catch(() => {});
  await db.query("insert into public.provider_users (provider_id, user_id) values ($1, $2)", [
    id,
    user,
  ]);
  return { user, id };
}

before(async () => {
  await db.connect();
  staff = await createStaff("desk@phase4.test");
  second = await createStaff("second@phase4.test");
  admin = await createStaff("founder@phase4.test", "admin");
  member = await createMember("principal@phase4.test");
  lapsed = await createMember("lapsed@phase4.test");
  ({ user: partnerUser, id: provider } = await createPartner(
    "frontdesk@phase4.test",
    "Harbor House",
  ));
  ({ user: otherPartnerUser, id: otherProvider } = await createPartner(
    "desk@other4.test",
    "Other Hotel",
  ));
  await db.query(
    "update public.app_settings set value = 'false' where key = 'outreach_authorized'",
  );
});

after(async () => {
  await db.end();
});

describe("outreach batches", () => {
  let batch, sender, messages;

  const draft = (prospect, body) =>
    as(staff, () =>
      one(
        `insert into public.outreach_messages (prospect_id, purpose, recipient_email, subject, body, batch_id, queue, objective, rank)
         values ($1, 'introduction', $2, 'Introduction from {{sender_name}}', $3, $4, 'provider', 'An introductory conversation', 1) returning id`,
        [prospect, `gm${prospect.slice(0, 6)}@batch.test`, body, batch],
      ),
    ).then((r) => r.id);

  test("a batch is assembled from individually written drafts with placeholders resolved by the sender", async () => {
    batch = (
      await as(staff, () =>
        one(
          "insert into public.outreach_batches (name, purpose) values ('Providers — first ten', 'Hotels and villas in Miami') returning id",
        ),
      )
    ).id;
    sender = (
      await as(staff, () =>
        one(
          "insert into public.sender_identities (display_name, title, email) values ('Rhea Calder', 'Founder', 'rhea@phase4.test') returning id",
        ),
      )
    ).id;
    const prospects = [];
    for (const org of ["Harbor House", "Bay Villas"]) {
      prospects.push(
        (
          await as(staff, () =>
            one(
              "insert into public.partnership_prospects (organization, kind, division) values ($1, 'supplier', 'hospitality') returning id",
              [org],
            ),
          )
        ).id,
      );
    }
    messages = [
      await draft(
        prospects[0],
        "Dear team, a specific note about Harbor House. {{sender_name}}, {{sender_title}}. If you would rather not hear from us, reply and we will not write again.",
      ),
      await draft(
        prospects[1],
        "Dear team, a note about Bay Villas without an opt-out. {{sender_name}}",
      ),
    ];
    await rejects(
      as(staff, () => db.query("select public.staff_assign_batch_sender($1, $2)", [batch, sender])),
      /approved sender/,
    );
    await as(admin, () =>
      db.query("update public.sender_identities set status = 'approved' where id = $1", [sender]),
    );
    const { staff_assign_batch_sender: n } = await as(staff, () =>
      one("select public.staff_assign_batch_sender($1, $2)", [batch, sender]),
    );
    assert.equal(n, 2);
    const first = await one("select subject, body from public.outreach_messages where id = $1", [
      messages[0],
    ]);
    assert.equal(first.subject, "Introduction from Rhea Calder");
    assert.match(first.body, /Rhea Calder, Founder\./);
  });

  test("each message needs a second person and an opt-out line", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          messages[0],
        ]),
      ),
      /second person/,
    );
    await rejects(
      as(second, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          messages[1],
        ]),
      ),
      /opt-out line/,
    );
    await as(second, () =>
      db.query("update public.outreach_messages set status = 'approved' where id = $1", [
        messages[0],
      ]),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.outreach_batches set status = 'ready' where id = $1", [batch]),
      ),
      /still need a second person/,
    );
    await as(staff, () =>
      db.query(
        "update public.outreach_messages set status = 'cancelled', cancelled_reason = 'Rewrite with an opt-out' where id = $1",
        [messages[1]],
      ),
    );
    await as(staff, () =>
      db.query("update public.outreach_batches set status = 'ready' where id = $1", [batch]),
    );
  });

  test("nothing is recorded as sent until the founder authorizes the batch with a note", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.outreach_messages set status = 'sent' where id = $1", [
          messages[0],
        ]),
      ),
      /not been authorized/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "update public.outreach_batches set status = 'authorized', authorization_note = 'Go' where id = $1",
          [batch],
        ),
      ),
      /only the founder/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.outreach_batches set status = 'authorized' where id = $1", [batch]),
      ),
      /needs a note/,
    );
    await as(admin, () =>
      db.query(
        "update public.outreach_batches set status = 'authorized', authorization_note = 'Authorized: one message to Harbor House from Rhea Calder.' where id = $1",
        [batch],
      ),
    );
    const b = await one("select * from public.outreach_batches where id = $1", [batch]);
    assert.equal(b.message_count, 1);
    assert.equal(b.authorized_by, admin);
    // The global switch is still off; the batch authorization is what permits this.
    await as(staff, () =>
      db.query("update public.outreach_messages set status = 'sent' where id = $1", [messages[0]]),
    );
  });

  test("an authorized batch is closed to new messages and to edits of its authorization", async () => {
    const prospect = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, kind, division) values ('Late Addition', 'supplier', 'hospitality') returning id",
        ),
      )
    ).id;
    await rejects(
      draft(prospect, "A late message. If you would rather not hear from us, reply."),
      /being assembled/,
    );
    await rejects(
      as(admin, () =>
        db.query(
          "update public.outreach_batches set authorization_note = 'Changed' where id = $1",
          [batch],
        ),
      ),
      /only by authorizing/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.outreach_batches set name = 'Renamed' where id = $1", [batch]),
      ),
      /cannot be renamed/,
    );
    await rejects(
      as(member, () => all("select * from public.outreach_batches")).then((rows) => {
        if (rows.length) throw new Error("member saw batches");
        throw new Error("hidden");
      }),
      /hidden/,
    );
  });
});

describe("activation desk", () => {
  test("only the founder records progress, and done needs evidence", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.activation_status (item_id, status) values ('legal-entity', 'in_progress')",
        ),
      ),
      /row-level security/,
    );
    await rejects(
      as(admin, () =>
        db.query(
          "insert into public.activation_status (item_id, status) values ('legal-entity', 'done')",
        ),
      ),
      /check constraint/,
    );
    await as(admin, () =>
      db.query(
        "insert into public.activation_status (item_id, status, note) values ('legal-entity', 'in_progress', 'Filing drafted')",
      ),
    );
    await as(admin, () =>
      db.query(
        "update public.activation_status set status = 'done', evidence = 'Sunbiz document L27000000000' where item_id = 'legal-entity'",
      ),
    );
    const history = await as(staff, () =>
      all(
        "select from_status, to_status from public.activation_events where item_id = 'legal-entity' order by id",
      ),
    );
    assert.deepEqual(
      history.map((h) => [h.from_status, h.to_status]),
      [
        [null, "in_progress"],
        ["in_progress", "done"],
      ],
    );
    assert.equal((await as(member, () => all("select * from public.activation_status"))).length, 0);
  });
});

describe("one-time credential codes", () => {
  let code;

  test("only an active member issues a code; at most three wait at once", async () => {
    await db.query("update public.memberships set status = 'lapsed' where member_id = $1", [
      lapsed,
    ]);
    await rejects(
      as(lapsed, () => one("select * from public.member_issue_credential_code()")),
      /active membership/,
    );
    const issued = await as(member, () =>
      one("select * from public.member_issue_credential_code(null, true)"),
    );
    code = issued.code;
    assert.match(code, /^BXV-[0-9A-F]{5}-[0-9A-F]{5}$/);
    const ttl = (new Date(issued.expires_at) - Date.now()) / 60000;
    assert.ok(ttl > 9 && ttl <= 10.1, `ttl ${ttl}`);
    await as(member, () => one("select * from public.member_issue_credential_code()"));
    await as(member, () => one("select * from public.member_issue_credential_code()"));
    await rejects(
      as(member, () => one("select * from public.member_issue_credential_code()")),
      /three codes waiting/,
    );
    const stored = await one(
      "select code_hash from public.credential_codes where member_id = $1 limit 1",
      [member],
    );
    assert.notEqual(stored.code_hash, code);
    await rejects(
      as(member, () => all("select code_hash from public.credential_codes")),
      /permission denied/,
    );
  });

  test("a signed-in partner redeems a code once and learns only what is needed", async () => {
    await rejects(
      as(member, () => one("select * from public.partner_redeem_credential_code($1)", [code])),
      /signed-in partner/,
    );
    await rejects(
      as("anon", () => one("select * from public.partner_redeem_credential_code($1)", [code])),
      /permission denied/,
    );
    const first = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code($1)", [code.toLowerCase()]),
    );
    assert.equal(first.valid, true);
    assert.equal(first.designation, "Member");
    assert.match(first.member_name, /^Member [A-Z]?$|^\S+ ?\S?$/);
    assert.equal(first.benefit_title, null);
    const again = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code($1)", [code]),
    );
    assert.deepEqual([again.valid, again.outcome, again.designation], [false, "used", null]);
    const unknown = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code('BXV-00000-00000')"),
    );
    assert.equal(unknown.outcome, "not_found");
  });

  test("a code issued for one partner's benefit is refused elsewhere; expired and revoked codes fail", async () => {
    const raw = "BXV-AAAAA-BBBBB";
    const hash = (s) => createHash("sha256").update(s).digest("hex");
    await db.query(
      "insert into public.credential_codes (member_id, code_hash, provider_id, expires_at) values ($1, $2, $3, now() + interval '5 minutes')",
      [member, hash(raw), provider],
    );
    const wrong = await as(otherPartnerUser, () =>
      one("select * from public.partner_redeem_credential_code($1)", [raw]),
    );
    assert.equal(wrong.outcome, "wrong_partner");
    await db.query(
      "insert into public.credential_codes (member_id, code_hash, expires_at, created_at) values ($1, $2, now() - interval '1 minute', now() - interval '11 minutes')",
      [member, hash("BXV-CCCCC-DDDDD")],
    );
    const expired = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code('BXV-CCCCC-DDDDD')"),
    );
    assert.equal(expired.outcome, "expired");
    const { id: revocable } = await one(
      "insert into public.credential_codes (member_id, code_hash, expires_at) values ($1, $2, now() + interval '5 minutes') returning id",
      [member, hash("BXV-EEEEE-FFFFF")],
    );
    await as(member, () =>
      db.query("select public.member_revoke_credential_code($1)", [revocable]),
    );
    const revoked = await as(partnerUser, () =>
      one("select * from public.partner_redeem_credential_code('BXV-EEEEE-FFFFF')"),
    );
    assert.equal(revoked.outcome, "revoked");
    await rejects(
      db.query(
        "insert into public.credential_codes (member_id, code_hash, expires_at) values ($1, $2, now() + interval '1 hour')",
        [member, hash("BXV-LONG0-LIVED")],
      ),
      /check constraint/,
    );
  });

  test("every attempt is audited and a partner is limited to thirty an hour", async () => {
    for (let i = 0; i < 30; i++) {
      await db.query(
        "insert into public.credential_verifications (provider_id, actor_id, outcome) values ($1, $2, 'not_found')",
        [otherProvider, otherPartnerUser],
      );
    }
    const limited = await as(otherPartnerUser, () =>
      one("select * from public.partner_redeem_credential_code('BXV-12345-67890')"),
    );
    assert.equal(limited.outcome, "rate_limited");
    const mine = await as(partnerUser, () => all("select * from public.credential_verifications"));
    assert.ok(mine.length >= 4);
    assert.ok(mine.every((v) => v.provider_id === provider));
    const memberView = await as(member, () =>
      all("select outcome from public.credential_verifications"),
    );
    assert.ok(memberView.some((v) => v.outcome === "valid"));
  });
});

describe("payments", () => {
  let invoice;

  test("invoices are test mode until live payments are authorized", async () => {
    await rejects(
      as(member, () =>
        db.query(
          "insert into public.membership_invoices (member_id, kind, description, amount_minor) values ($1, 'initiation', 'Initiation', 500000)",
          [member],
        ),
      ),
      /row-level security|Biluxr team/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.membership_invoices (member_id, kind, description, amount_minor, processor_mode) values ($1, 'initiation', 'Initiation', 500000, 'live')",
          [member],
        ),
      ),
      /not authorized yet/,
    );
    invoice = (
      await as(staff, () =>
        one(
          "insert into public.membership_invoices (member_id, kind, description, amount_minor) values ($1, 'initiation', 'Founding initiation', 500000) returning id",
          [member],
        ),
      )
    ).id;
    assert.equal(
      (await as(member, () => all("select id from public.membership_invoices"))).length,
      0,
    );
    await as(staff, () =>
      db.query(
        "update public.membership_invoices set status = 'open', checkout_session_id = 'cs_test_1' where id = $1",
        [invoice],
      ),
    );
    assert.equal(
      (await as(member, () => all("select id from public.membership_invoices"))).length,
      1,
    );
  });

  test("a card payment is confirmed only by the processor, once, and only when it matches", async () => {
    await rejects(
      as(admin, () =>
        db.query(
          "update public.membership_invoices set status = 'paid', payment_reference = 'pi_fake' where id = $1",
          [invoice],
        ),
      ),
      /confirmed only by the processor/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "select public.apply_payment_event('stripe', 'evt_1', 'checkout.session.completed', 'test', $1, 500000, 'usd', 'pi_1')",
          [invoice],
        ),
      ),
      /permission denied/,
    );
    const mismatch = await asService(() =>
      one(
        "select public.apply_payment_event('stripe', 'evt_0', 'checkout.session.completed', 'test', $1, 400000, 'usd', 'pi_0') as r",
        [invoice],
      ),
    );
    assert.equal(mismatch.r, "mismatch");
    const applied = await asService(() =>
      one(
        "select public.apply_payment_event('stripe', 'evt_1', 'checkout.session.completed', 'test', $1, 500000, 'usd', 'pi_1') as r",
        [invoice],
      ),
    );
    assert.equal(applied.r, "applied");
    const dup = await asService(() =>
      one(
        "select public.apply_payment_event('stripe', 'evt_1', 'checkout.session.completed', 'test', $1, 500000, 'usd', 'pi_1') as r",
        [invoice],
      ),
    );
    assert.equal(dup.r, "duplicate");
    const paid = await one(
      "select status, payment_reference, paid_at from public.membership_invoices where id = $1",
      [invoice],
    );
    assert.equal(paid.status, "paid");
    assert.equal(paid.payment_reference, "pi_1");
    assert.ok(paid.paid_at);
  });

  test("refunds are an administrator's; amounts are fixed once issued", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.membership_invoices set status = 'refunded' where id = $1", [
          invoice,
        ]),
      ),
      /administrator or the processor/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.membership_invoices set amount_minor = 1 where id = $1", [invoice]),
      ),
      /amount is fixed/,
    );
    await as(admin, () =>
      db.query(
        "update public.membership_invoices set status = 'partially_refunded', refunded_minor = 100000 where id = $1",
        [invoice],
      ),
    );
    const rec = await as(admin, () =>
      all(
        "select * from public.payments_reconciliation() where source = 'membership_fee' and mode = 'test'",
      ),
    );
    assert.equal(Number(rec[0].collected_minor), 400000);
  });

  test("a bank transfer is recorded by an administrator with its reference; commissions need proof", async () => {
    const { id } = await as(staff, () =>
      one(
        "insert into public.membership_invoices (member_id, kind, description, amount_minor, processor, status) values ($1, 'annual', 'Annual membership', 1200000, 'bank_transfer', 'open') returning id",
        [member],
      ),
    );
    await rejects(
      as(admin, () =>
        db.query("update public.membership_invoices set status = 'paid' where id = $1", [id]),
      ),
      /payment reference/,
    );
    await as(admin, () =>
      db.query(
        "update public.membership_invoices set status = 'paid', payment_reference = 'WIRE-0001' where id = $1",
        [id],
      ),
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.supplier_commissions (payer, basis, expected_minor, status) values ('Host agency', '10% of room revenue', 50000, 'received')",
        ),
      ),
      /check constraint/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.membership_invoices (member_id, kind, description, amount_minor) values ($1, 'service_fee', 'Service fee', 25000)",
          [member],
        ),
      ),
      /check constraint/,
    );
  });
});

describe("quote expiry and benefit evidence", () => {
  test("an expired quote cannot go to the member", async () => {
    const { id: request } = await as(member, () =>
      one(
        "insert into public.requests (member_id, title, brief) values ($1, 'Weekend', 'Two nights in Palm Beach.') returning id",
        [member],
      ),
    );
    const { id: step } = await as(staff, () =>
      one(
        "insert into public.request_plan_steps (request_id, category, title, quote_expires_at) values ($1, 'hotel', 'Two nights', now() - interval '1 hour') returning id",
        [request],
      ),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.request_plan_steps set state = 'awaiting_member' where id = $1", [
          step,
        ]),
      ),
      /quote expired/,
    );
    await as(staff, () =>
      db.query(
        "update public.request_plan_steps set quote_expires_at = now() + interval '1 day', state = 'awaiting_member' where id = $1",
        [step],
      ),
    );
  });

  test("the AI ledger totals spend against the monthly cap", async () => {
    await asService(() =>
      db.query(
        "select public.record_ai_usage('concierge.triage', 'claude-sonnet-5-5', 1000, 500, 7000, 'ok')",
      ),
    );
    const status = await as(member, () => one("select * from public.ai_budget_status()"));
    assert.ok(Number(status.spent_micros) >= 7000);
    assert.equal(Number(status.cap_micros), 50_000_000);
    assert.equal((await as(member, () => all("select * from public.ai_usage"))).length, 0);
  });
});
