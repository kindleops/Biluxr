/**
 * Phase II: membership architecture, founding programme, household access,
 * invitations, application workflow and card credentials.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, createUser, db, one, rejects } from "./helpers.mjs";

let staff, admin, principal, other, delegateUser;

before(async () => {
  await db.connect();
  staff = await createStaff("ops@p2.test");
  admin = await createStaff("admin@p2.test", "admin");
  principal = await createMember("principal@p2.test");
  other = await createMember("other@p2.test");
  delegateUser = await createUser("assistant@p2.test", "Assistant P2");
});

after(async () => {
  await db.end();
});

describe("tiers", () => {
  test("pricing hypotheses are never visible outside staff", async () => {
    const anon = await as("anon", () => all("select slug from public.membership_tiers"));
    const member = await as(principal, () => all("select slug from public.membership_tiers"));
    const ops = await as(staff, () =>
      all("select slug from public.membership_tiers where is_hypothesis"),
    );
    assert.deepEqual(
      anon.map((r) => r.slug),
      ["membership"],
    );
    assert.deepEqual(
      member.map((r) => r.slug),
      ["membership"],
    );
    assert.deepEqual(ops.map((r) => r.slug).sort(), ["black", "private", "reserve", "select"]);
  });

  test("a hypothesis can never be made public", async () => {
    await rejects(
      as(admin, () =>
        db.query("update public.membership_tiers set is_public = true where slug = 'black'"),
      ),
      /tier_hypothesis_never_public/,
    );
  });

  test("approved applicants receive the public tier, never a hypothesis", async () => {
    const row = await one(
      "select t.slug from public.memberships m join public.membership_tiers t on t.id = m.tier_id where m.member_id = $1",
      [principal],
    );
    assert.equal(row.slug, "membership");
  });
});

describe("membership lifecycle", () => {
  test("transitions follow the lifecycle and are recorded", async () => {
    const m = await one("select id from public.memberships where member_id = $1", [principal]);
    await rejects(
      as(staff, () =>
        db.query("update public.memberships set status = 'pending_activation' where id = $1", [
          m.id,
        ]),
      ),
      /invalid membership transition/,
    );
    await as(staff, () =>
      db.query(
        "update public.memberships set status = 'paused', suspension_reason = 'Travelling' where id = $1",
        [m.id],
      ),
    );
    await as(staff, () =>
      db.query("update public.memberships set status = 'active' where id = $1", [m.id]),
    );
    const kinds = await all(
      "select kind from public.membership_events where membership_id = $1 order by created_at",
      [m.id],
    );
    assert.deepEqual(
      kinds.map((k) => k.kind),
      ["created", "activated", "suspended", "reinstated"],
    );
  });

  test("negotiated pricing is recorded with its note", async () => {
    const m = await one("select id from public.memberships where member_id = $1", [principal]);
    await as(staff, () =>
      db.query(
        "update public.memberships set annual_fee_minor = 4000000, pricing_note = 'Founding terms, agreed in conversation' where id = $1",
        [m.id],
      ),
    );
    const ev = await one(
      "select note, detail from public.membership_events where membership_id = $1 and kind = 'pricing_changed'",
      [m.id],
    );
    assert.equal(ev.note, "Founding terms, agreed in conversation");
    assert.equal(ev.detail.annual_to, 4000000);
  });

  test("members cannot change their own membership", async () => {
    const res = await as(principal, () =>
      db.query("update public.memberships set annual_fee_minor = 1 where member_id = $1", [
        principal,
      ]),
    );
    assert.equal(res.rowCount, 0);
  });
});

describe("founding programme", () => {
  test("founding numbers stop at the configured capacity and are permanent", async () => {
    await db.query(
      "update public.app_settings set value = jsonb_set(value, '{members}', '2') where key = 'founding_cohort_target'",
    );
    const extra = await createMember("third@p2.test");
    const ids = await all(
      "select id from public.memberships where member_id = any($1) order by created_at",
      [[principal, other, extra]],
    );
    const n1 = await as(staff, () =>
      one("select public.staff_designate_founding($1) as n", [ids[0].id]),
    );
    const n2 = await as(staff, () =>
      one("select public.staff_designate_founding($1) as n", [ids[1].id]),
    );
    assert.deepEqual([n1.n, n2.n], [1, 2]);
    await rejects(
      as(staff, () => db.query("select public.staff_designate_founding($1)", [ids[2].id])),
      /founding membership is complete/,
    );
    await rejects(
      as(staff, () =>
        db.query("update public.memberships set founding_number = 9 where id = $1", [ids[0].id]),
      ),
      /permanent/,
    );
    const programme = await as("anon", () =>
      one("select * from public.public_founding_programme()"),
    );
    assert.equal(programme.capacity, 2);
    assert.equal(programme.market_name, "Miami & South Florida");
    await db.query(
      "update public.app_settings set value = jsonb_set(value, '{members}', '25') where key = 'founding_cohort_target'",
    );
  });

  test("members cannot designate themselves founding", async () => {
    const m = await one("select id from public.memberships where member_id = $1", [other]);
    await rejects(
      as(other, () => db.query("select public.staff_designate_founding($1)", [m.id])),
      /staff only/,
    );
  });
});

describe("household and delegates", () => {
  let membershipId, delegateRow;

  before(async () => {
    membershipId = (
      await one("select id from public.memberships where member_id = $1", [principal])
    ).id;
  });

  test("the principal adds people within the tier's limits", async () => {
    await as(principal, () =>
      db.query(
        "insert into public.membership_people (membership_id, full_name, role) values ($1, 'Partner', 'household')",
        [membershipId],
      ),
    );
    await rejects(
      as(principal, () =>
        db.query(
          "insert into public.membership_people (membership_id, full_name, role) values ($1, 'Second', 'household')",
          [membershipId],
        ),
      ),
      /includes 1 household member/,
    );
    delegateRow = await as(principal, () =>
      one(
        "insert into public.membership_people (membership_id, profile_id, full_name, role, status, can_view_requests) values ($1, $2, 'Assistant', 'assistant', 'active', true) returning id",
        [membershipId, delegateUser],
      ),
    );
  });

  test("another member cannot add people to someone else's membership", async () => {
    await rejects(
      as(other, () =>
        db.query(
          "insert into public.membership_people (membership_id, full_name, role) values ($1, 'Intruder', 'household')",
          [membershipId],
        ),
      ),
      /^not permitted$/,
    );
  });

  test("a delegate sees only what was granted, and nothing once revoked", async () => {
    await db.query(
      "insert into public.requests (member_id, title, brief) values ($1, 'Dinner', 'Dinner for four')",
      [principal],
    );
    const seen = await as(delegateUser, () =>
      all("select title from public.requests where member_id = $1", [principal]),
    );
    assert.equal(seen.length, 1);
    const journeys = await as(delegateUser, () =>
      all("select id from public.journeys where member_id = $1", [principal]),
    );
    assert.equal(journeys.length, 0);
    await as(principal, () =>
      db.query("update public.membership_people set status = 'revoked' where id = $1", [
        delegateRow.id,
      ]),
    );
    const after = await as(delegateUser, () =>
      all("select title from public.requests where member_id = $1", [principal]),
    );
    assert.equal(after.length, 0);
  });

  test("approval limits are zero unless approval is granted", async () => {
    const row = await as(principal, () =>
      one(
        "insert into public.membership_people (membership_id, full_name, role, can_approve, approval_limit_minor) values ($1, 'House manager', 'delegate', false, 500000) returning approval_limit_minor",
        [membershipId],
      ).catch((e) => ({ error: e.message })),
    );
    // The tier allows one delegate; the assistant above was revoked, so this fits.
    assert.equal(row.approval_limit_minor, "0");
  });
});

describe("invitations", () => {
  let code;

  test("staff issue a founding invitation with a personal note", async () => {
    const row = await as(staff, () =>
      one(
        "select * from public.staff_issue_invitation('guest@p2.test', 'Guest', 'We would be glad to have you.', 'founder', 14)",
      ),
    );
    code = row.code;
    assert.equal(code.length, 24);
    const stored = await one("select code_hash, kind from public.invitations where id = $1", [
      row.invitation_id,
    ]);
    assert.notEqual(stored.code_hash, code);
    assert.equal(stored.kind, "founder");
  });

  test("members cannot issue staff invitations", async () => {
    await rejects(
      as(principal, () =>
        db.query(
          "select * from public.staff_issue_invitation('x@y.test', 'X', null, 'founder', 7)",
        ),
      ),
      /staff only/,
    );
  });

  test("the invitation page sees only what the sender wrote, and opening is recorded", async () => {
    const preview = await as("anon", () =>
      one("select * from public.invitation_preview($1)", [code]),
    );
    assert.equal(preview.valid, true);
    assert.equal(preview.personal_message, "We would be glad to have you.");
    assert.equal(preview.invitee_name, "Guest");
    const bogus = await as("anon", () =>
      one("select * from public.invitation_preview('NOT-A-REAL-CODE')"),
    );
    assert.equal(bogus.valid, false);
    assert.equal(bogus.personal_message, null);
    const opened = await one(
      "select opened_at from public.invitations where code_hash = public.hash_invitation_code($1)",
      [code],
    );
    assert.ok(opened.opened_at);
  });

  test("applying with the invitation accepts it and marks a founding candidate", async () => {
    await as("anon", () =>
      db.query(
        "insert into public.applications (full_name, email, city, invitation_code) values ('Guest Applicant', 'guest@p2.test', 'Miami', $1)",
        [code],
      ),
    );
    const app = await one(
      "select id, founding_candidate from public.applications where email = 'guest@p2.test'",
    );
    assert.equal(app.founding_candidate, true);
    const inv = await one(
      "select status, application_id from public.invitations where code_hash = public.hash_invitation_code($1)",
      [code],
    );
    assert.equal(inv.status, "accepted");
    assert.equal(inv.application_id, app.id);
    const again = await as("anon", () =>
      one("select * from public.invitation_preview($1)", [code]),
    );
    assert.equal(again.valid, false);
  });
});

describe("application workflow", () => {
  let appId;

  before(async () => {
    await as("anon", () =>
      db.query(
        "insert into public.applications (full_name, email, city, destinations, interests, membership_intent, preferred_contact) values ('Workflow Applicant', 'flow@p2.test', 'Miami', '{Paris,Aspen}', '{dining}', 'household', 'phone')",
      ),
    );
    appId = (await one("select id from public.applications where email = 'flow@p2.test'")).id;
  });

  test("the public cannot pre-assign an owner or a founding place", async () => {
    await rejects(
      as("anon", () =>
        db.query(
          "insert into public.applications (full_name, email, city, founding_candidate) values ('Sneaky', 'sneaky@p2.test', 'Miami', true)",
        ),
      ),
      /row-level security/,
    );
  });

  test("status moves only along the workflow, with what each step needs", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.applications set status = 'approved' where id = $1", [appId]),
      ),
      /invalid application transition/,
    );
    await as(staff, () =>
      db.query("update public.applications set status = 'in_review', owner_id = $2 where id = $1", [
        appId,
        staff,
      ]),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.applications set status = 'info_requested' where id = $1", [appId]),
      ),
      /say what information is needed/,
    );
    await as(staff, () =>
      db.query(
        "update public.applications set status = 'introduction_scheduled', introduction_at = now() + interval '2 days' where id = $1",
        [appId],
      ),
    );
    await as(staff, () =>
      db.query("update public.applications set status = 'approved' where id = $1", [appId]),
    );
    const events = await all(
      "select kind from public.application_events where application_id = $1 order by created_at",
      [appId],
    );
    assert.deepEqual(
      events.map((e) => e.kind),
      ["submitted", "status_changed", "owner_assigned", "introduction_scheduled", "status_changed"],
    );
    const decided = await one("select decided_at from public.applications where id = $1", [appId]);
    assert.ok(decided.decided_at);
  });

  test("private notes are staff-only", async () => {
    await as(staff, () =>
      db.query(
        "insert into public.application_notes (application_id, author_id, body) values ($1, $2, 'Referred by a broker we trust')",
        [appId, staff],
      ),
    );
    const member = await as(principal, () => all("select * from public.application_notes"));
    assert.equal(member.length, 0);
  });
});

describe("card credentials", () => {
  let cardId, serial;

  test("staff issue a card only to an active membership", async () => {
    const pending = await createMember("pending@p2.test", { active: false });
    await rejects(
      as(staff, () => db.query("select public.staff_issue_card($1, 'titanium')", [pending])),
      /only to active memberships/,
    );
    cardId = (
      await as(staff, () => one("select public.staff_issue_card($1, 'titanium') as id", [other]))
    ).id;
    serial = (await one("select serial from public.member_cards where id = $1", [cardId])).serial;
    assert.match(serial, /^BX-\d{4}-[A-Z0-9]{4}$/);
  });

  test("activation needs the serial from the card in hand, once shipped", async () => {
    await rejects(
      as(other, () => db.query("select public.member_activate_card($1)", [serial])),
      /cannot be activated in its current state/,
    );
    await as(staff, () =>
      db.query(
        "update public.member_cards set status = 'shipped', shipping_carrier = 'Courier', tracking_reference = 'X1' where id = $1",
        [cardId],
      ),
    );
    await rejects(
      as(principal, () => db.query("select public.member_activate_card($1)", [serial])),
      /does not match a card issued to you/,
    );
    await as(other, () => db.query("select public.member_activate_card($1)", [serial]));
    const verified = await as("anon", () =>
      one("select * from public.verify_credential($1)", [serial]),
    );
    assert.equal(verified.valid, true);
    assert.equal(verified.designation, "Founding member");
  });

  test("members cannot alter their card directly; revocation ends verification", async () => {
    const res = await as(other, () =>
      db.query("update public.member_cards set status = 'active' where id = $1", [cardId]),
    );
    assert.equal(res.rowCount, 0);
    await as(staff, () =>
      db.query(
        "update public.member_cards set status = 'revoked', revocation_reason = 'Reported lost' where id = $1",
        [cardId],
      ),
    );
    const verified = await as("anon", () =>
      one("select * from public.verify_credential($1)", [serial]),
    );
    assert.equal(verified.valid, false);
    const events = await all(
      "select to_status from public.card_events where card_id = $1 order by created_at",
      [cardId],
    );
    assert.deepEqual(
      events.map((e) => e.to_status),
      ["in_production", "shipped", "active", "revoked"],
    );
  });

  test("ending a membership revokes its live credentials", async () => {
    const newCard = (
      await as(staff, () => one("select public.staff_issue_card($1) as id", [principal]))
    ).id;
    const m = await one("select id from public.memberships where member_id = $1", [principal]);
    await as(staff, () =>
      db.query(
        "update public.memberships set status = 'cancelled', termination_reason = 'At member request' where id = $1",
        [m.id],
      ),
    );
    const card = await one("select status from public.member_cards where id = $1", [newCard]);
    assert.equal(card.status, "revoked");
  });
});
