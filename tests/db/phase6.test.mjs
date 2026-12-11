/**
 * Phase VI security corrections: AI reservations are server-only and expire;
 * a budget change takes effect on the next reservation; nobody approves their
 * own outreach, the founder included; a follow-up needs its own authorization.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { as, createMember, createStaff, db, one, rejects } from "./helpers.mjs";

let member, staff, admin;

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

const reserve = (actor, feature, micros) =>
  asService(() =>
    one("select public.reserve_ai_budget($1, $2, 'claude-opus-5-5', $3) as id", [
      actor,
      feature,
      micros,
    ]),
  ).then((r) => r.id);

async function setCapUsd(usd) {
  await db.query(
    `insert into public.app_settings (key, value) values ('ai_monthly_budget_usd', to_jsonb($1::numeric))
     on conflict (key) do update set value = excluded.value`,
    [usd],
  );
}

async function spentUsd() {
  const { spent_micros } = await one("select * from public.ai_budget_status()");
  return Number(spent_micros) / 1_000_000;
}

before(async () => {
  await db.connect();
  member = await createMember("member@phase6.test");
  staff = await createStaff("desk@phase6.test");
  admin = await createStaff("founder@phase6.test", "admin");
});

after(async () => {
  await db.query("delete from public.app_settings where key = 'ai_monthly_budget_usd'");
  await db.query(
    "update public.app_settings set value = 'false' where key = 'outreach_authorized'",
  );
  await db.end();
});

describe("AI reservations after Phase VI", () => {
  test("an abandoned reservation expires and keeps counting at its worst case", async () => {
    await setCapUsd((await spentUsd()) + 5);
    const id = await reserve(member, "abandon.test", 1_500_000);
    assert.ok(id);
    // The server stopped mid-call twenty minutes ago and never settled.
    await db.query("update public.ai_usage set at = now() - interval '20 minutes' where id = $1", [
      id,
    ]);
    const before = await spentUsd();
    assert.ok(await reserve(member, "next.test", 1));
    const row = await one(
      "select outcome, cost_micros, settled_at from public.ai_usage where id = $1",
      [id],
    );
    assert.equal(row.outcome, "expired");
    assert.equal(Number(row.cost_micros), 1_500_000, "the provider may have billed it");
    assert.ok(row.settled_at);
    assert.ok((await spentUsd()) >= before, "expiry never lowers what was spent");
    // A late settlement cannot rewrite an expired reservation.
    await rejects(
      asService(() =>
        db.query("select public.settle_ai_usage($1, 'claude-opus-5-5', 1, 1, 1, 'ok')", [id]),
      ),
      /no open reservation/,
    );
  });

  test("lowering the budget refuses the next call; raising it allows calls again", async () => {
    await setCapUsd(await spentUsd());
    assert.equal(await reserve(member, "cap-down.test", 1000), null);
    const refused = await one(
      "select outcome from public.ai_usage where feature = 'cap-down.test' order by id desc limit 1",
    );
    assert.equal(refused.outcome, "refused_budget");
    await setCapUsd((await spentUsd()) + 1);
    assert.ok(await reserve(member, "cap-up.test", 1000));
  });

  test("a reservation needs a known person and a positive worst case", async () => {
    await setCapUsd((await spentUsd()) + 5);
    await rejects(
      reserve("00000000-0000-0000-0000-000000000001", "ghost.test", 10),
      /known person/,
    );
    await rejects(reserve(member, "zero.test", 0), /worst-case cost/);
  });

  test("members cannot read or call the reservation functions", async () => {
    await rejects(
      as(member, () =>
        db.query("select public.reserve_ai_budget($1, 'self.test', 'claude-opus-5-5', 10)", [
          member,
        ]),
      ),
      /permission denied/,
    );
  });
});

describe("outreach approvals after Phase VI", () => {
  let sender, prospect;

  before(async () => {
    sender = (
      await as(admin, () =>
        one(
          "insert into public.sender_identities (display_name, title, email) values ('Rhea Calder', 'Founder', 'rhea@phase6.test') returning id",
        ),
      )
    ).id;
    await as(admin, () =>
      db.query("update public.sender_identities set status = 'approved' where id = $1", [sender]),
    );
    prospect = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, kind, division) values ('Coral House', 'supplier', 'hospitality') returning id",
        ),
      )
    ).id;
  });

  const draft = (who, purpose) =>
    as(who, () =>
      one(
        `insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body)
         values ($1, $2, $3, 'sales@coral.test', 'A note from Biluxr', 'A specific note. If you would rather not hear from us, reply and we will not write again.')
         returning id`,
        [prospect, purpose, sender],
      ),
    ).then((r) => r.id);

  const setStatus = (who, id, status) =>
    as(who, () =>
      db.query("update public.outreach_messages set status = $2 where id = $1", [id, status]),
    );

  test("the founder cannot approve a message the founder drafted", async () => {
    const id = await draft(admin, "introduction");
    await rejects(setStatus(admin, id, "approved"), /second person/);
    await setStatus(staff, id, "approved");
    await db.query(
      "update public.app_settings set value = 'true' where key = 'outreach_authorized'",
    );
    await setStatus(staff, id, "sent");
    const row = await one(
      "select status, approved_by from public.outreach_messages where id = $1",
      [id],
    );
    assert.equal(row.status, "sent");
    assert.equal(row.approved_by, staff);
  });

  test("a follow-up is approved by a second person and authorized by the founder, separately", async () => {
    // Pretend the introduction went out long enough ago for a follow-up.
    // (A sent message is closed to edits, so the test bypasses triggers to backdate it.)
    await db.query("set session_replication_role = replica");
    try {
      await db.query(
        "update public.outreach_messages set sent_at = now() - interval '10 days' where prospect_id = $1 and status = 'sent'",
        [prospect],
      );
    } finally {
      await db.query("set session_replication_role = origin");
    }
    const id = await draft(staff, "follow_up");
    await setStatus(admin, id, "approved");
    // Global outreach authorization does not cover a follow-up.
    await rejects(setStatus(staff, id, "sent"), /not authorized this follow-up/);
    // Nobody can write the authorization columns directly.
    await rejects(
      as(admin, () =>
        db.query(
          "update public.outreach_messages set follow_up_authorized_at = now(), follow_up_authorized_by = $2 where id = $1",
          [id, admin],
        ),
      ),
      /only through authorize_follow_up/,
    );
    await rejects(
      as(staff, () => db.query("select public.authorize_follow_up($1, 'Go ahead')", [id])),
      /only the founder/,
    );
    await rejects(
      as(admin, () => db.query("select public.authorize_follow_up($1, '  ')", [id])),
      /needs a note/,
    );
    await as(admin, () =>
      db.query("select public.authorize_follow_up($1, 'One reminder, day 7, as drafted')", [id]),
    );
    await rejects(
      as(admin, () => db.query("select public.authorize_follow_up($1, 'Again')", [id])),
      /already authorized/,
    );
    await setStatus(staff, id, "sent");
    const row = await one(
      "select status, follow_up_authorized_by, follow_up_authorization_note from public.outreach_messages where id = $1",
      [id],
    );
    assert.equal(row.status, "sent");
    assert.equal(row.follow_up_authorized_by, admin);
    assert.match(row.follow_up_authorization_note, /day 7/);
  });

  test("an introduction cannot be authorized as a follow-up", async () => {
    const other = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, kind, division) values ('Palm Court', 'supplier', 'hospitality') returning id",
        ),
      )
    ).id;
    const { id } = await as(staff, () =>
      one(
        `insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body)
         values ($1, 'introduction', $2, 'gm@palm.test', 'Hello', 'Body. If you would rather not hear from us, reply.') returning id`,
        [other, sender],
      ),
    );
    await rejects(
      as(admin, () => db.query("select public.authorize_follow_up($1, 'No')", [id])),
      /only a follow-up/,
    );
  });
});

describe("sender postal address (Phase VI)", () => {
  test("assigning a sender fills the address; without one the message cannot be approved", async () => {
    const prospect = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, kind, division) values ('Address House', 'supplier', 'hospitality') returning id",
        ),
      )
    ).id;
    const batch = (
      await as(staff, () =>
        one(
          "insert into public.outreach_batches (name, purpose) values ('Phase VI address check', 'Postal address') returning id",
        ),
      )
    ).id;
    const message = (
      await as(staff, () =>
        one(
          `insert into public.outreach_messages (prospect_id, purpose, recipient_email, subject, body, batch_id, queue, objective, rank)
           values ($1, 'introduction', 'desk@address.test', 'A note from {{sender_name}}',
                   'A specific note.\n{{sender_name}}\n{{sender_title}}, Biluxr\n{{sender_postal_address}}\nIf you would rather not hear from us, reply and we will not write again.',
                   $2, 'provider', 'An introductory conversation', 1) returning id`,
          [prospect, batch],
        ),
      )
    ).id;
    const noAddress = (
      await as(admin, () =>
        one(
          "insert into public.sender_identities (display_name, title, email) values ('Ira Vale', 'Partnerships', 'ira@phase6.test') returning id",
        ),
      )
    ).id;
    await as(admin, () =>
      db.query("update public.sender_identities set status = 'approved' where id = $1", [
        noAddress,
      ]),
    );
    await as(staff, () =>
      db.query("select public.staff_assign_batch_sender($1, $2)", [batch, noAddress]),
    );
    let row = await one("select body from public.outreach_messages where id = $1", [message]);
    assert.match(row.body, /Ira Vale/);
    assert.match(row.body, /\{\{sender_postal_address\}\}/);
    await rejects(
      as(admin, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          message,
        ]),
      ),
      /placeholders/,
    );

    // A sender with a postal address resolves it (assigned to a fresh draft).
    await rejects(
      as(admin, () =>
        db.query("update public.sender_identities set postal_address = 'x' where id = $1", [
          noAddress,
        ]),
      ),
      /check/,
    );
    await as(admin, () =>
      db.query(
        "update public.sender_identities set postal_address = '100 Example Way, Suite 1, Miami, FL 33131' where id = $1",
        [noAddress],
      ),
    );
    await as(staff, () =>
      db.query("select public.staff_assign_batch_sender($1, $2)", [batch, noAddress]),
    );
    row = await one("select body from public.outreach_messages where id = $1", [message]);
    assert.match(row.body, /100 Example Way, Suite 1, Miami, FL 33131/);
    assert.doesNotMatch(row.body, /\{\{/);
    await as(admin, () =>
      db.query("update public.outreach_messages set status = 'approved' where id = $1", [message]),
    );
  });
});
