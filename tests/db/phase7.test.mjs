/**
 * Phase VII: the founder-led route. It does nothing until the founder adopts
 * the policy; once adopted it covers only the founder's own introductions,
 * with a fresh sign-in, the exact version read, a note, the postal address,
 * an opt-out line and evidence of the send. Withdrawing it stops unsent ones.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { as, createStaff, db, one, rejects } from "./helpers.mjs";

let staff, admin, sender;
const ADDRESS = "200 Example Avenue, Suite 4, Miami, FL 33131";

/** As `identity`, signed in `minutesAgo` minutes ago (the token's amr claim). */
async function asFresh(identity, minutesAgo, fn) {
  await db.query("begin");
  try {
    await db.query("set local role authenticated");
    const ts = Math.floor(Date.now() / 1000) - minutesAgo * 60;
    await db.query(`select set_config('request.jwt.claims', $1, true)`, [
      JSON.stringify({
        sub: identity,
        role: "authenticated",
        amr: [{ method: "otp", timestamp: ts }],
      }),
    ]);
    const result = await fn();
    await db.query("commit");
    return result;
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}

const version = (subject, body) =>
  createHash("sha256").update(`${subject}\n\n${body}`, "utf8").digest("hex");

const BODY = (extra = "") =>
  `A specific note to your partnerships team.${extra}\n\nRowan Vale\nFounder, Biluxr\n${ADDRESS}\nIf you would rather not hear from us, reply and we will not write again.`;

let n = 0;
async function draft(author, { purpose = "introduction", body = BODY() } = {}) {
  n += 1;
  const prospect = (
    await as(author, () =>
      one(
        "insert into public.partnership_prospects (organization, kind, division) values ($1, 'supplier', 'hospitality') returning id",
        [`Founder Route ${n}`],
      ),
    )
  ).id;
  const subject = `An introduction from Biluxr ${n}`;
  const id = (
    await as(author, () =>
      one(
        `insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body)
         values ($1, $2, $3, $4, $5, $6) returning id`,
        [prospect, purpose, sender, `desk${n}@route.test`, subject, body],
      ),
    )
  ).id;
  return { id, prospect, subject, body, v: version(subject, body) };
}

const authorize = (id, v, note = "Send this introduction from my mailbox.") =>
  db.query("select public.founder_authorize_message($1, $2, $3)", [id, v, note]);

const decide = (decision, note = "Adopting the founder-led policy for introductions.") =>
  db.query("select public.decide_outreach_policy($1, $2)", [decision, note]);

before(async () => {
  await db.connect();
  staff = await createStaff("desk@phase7.test");
  admin = await createStaff("founder@phase7.test", "admin");
  sender = (
    await as(admin, () =>
      one(
        "insert into public.sender_identities (display_name, title, email, postal_address) values ('Rowan Vale', 'Founder', 'rowan@phase7.test', $1) returning id",
        [ADDRESS],
      ),
    )
  ).id;
  await as(admin, () =>
    db.query("update public.sender_identities set status = 'approved' where id = $1", [sender]),
  );
});

after(async () => {
  await db.query("delete from public.outreach_policy_decisions");
  await db.end();
});

describe("founder-led route (Phase VII)", () => {
  test("before adoption nothing changes: the founder still cannot approve their own draft", async () => {
    const m = await draft(admin);
    await rejects(
      asFresh(admin, 1, () => authorize(m.id, m.v)),
      /not been adopted/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [m.id]),
      ),
      /second person/,
    );
  });

  test("only the founder adopts it, after a fresh sign-in, with a note", async () => {
    await rejects(
      asFresh(staff, 1, () => decide("adopted")),
      /only the founder/,
    );
    await rejects(
      asFresh(admin, 30, () => decide("adopted")),
      /sign in again/,
    );
    await rejects(
      asFresh(admin, 1, () => decide("adopted", "ok")),
      /in a sentence/,
    );
    await asFresh(admin, 1, () => decide("adopted"));
    const row = await one(
      "select decision, decided_by from public.outreach_policy_decisions order by decided_at desc limit 1",
    );
    assert.equal(row.decision, "adopted");
    assert.equal(row.decided_by, admin);
    // Nobody writes decisions directly.
    await rejects(
      as(admin, () =>
        db.query(
          "insert into public.outreach_policy_decisions (policy, decision, note, decided_by) values ('founder_led_v1', 'withdrawn', 'direct write attempt', $1)",
          [admin],
        ),
      ),
      /row-level security|permission/,
    );
  });

  test("once adopted: exact version, note, fresh sign-in and own draft are all required", async () => {
    const m = await draft(admin);
    await rejects(
      asFresh(admin, 30, () => authorize(m.id, m.v)),
      /sign in again/,
    );
    await rejects(
      asFresh(admin, 1, () => authorize(m.id, version(m.subject, `${m.body} edited`))),
      /changed since you read it/,
    );
    await rejects(
      asFresh(admin, 1, () => authorize(m.id, m.v, "  ")),
      /what you authorize/,
    );
    // A staff member's draft keeps the second-person route.
    const other = await draft(staff);
    await rejects(
      asFresh(admin, 1, () => authorize(other.id, other.v)),
      /only messages the founder drafted/,
    );
    // A follow-up keeps its own route.
    const fu = await draft(admin, { purpose: "follow_up" });
    await rejects(
      asFresh(admin, 1, () => authorize(fu.id, fu.v)),
      /introductions and meeting/,
    );
    // A concierge cannot use the route even through a direct update.
    const own = await draft(staff);
    await rejects(
      asFresh(staff, 1, () =>
        db.query(
          "update public.outreach_messages set status = 'approved', approval_path = 'founder_led', founder_version = $2, founder_authorization_note = 'mine' where id = $1",
          [own.id, own.v],
        ),
      ),
      /only the founder/,
    );

    await asFresh(admin, 1, () => authorize(m.id, m.v));
    const row = await one(
      "select status, approval_path, approved_by, founder_version from public.outreach_messages where id = $1",
      [m.id],
    );
    assert.equal(row.status, "approved");
    assert.equal(row.approval_path, "founder_led");
    assert.equal(row.approved_by, admin);
    assert.equal(row.founder_version, m.v);
  });

  test("the postal address and opt-out line must be in the message", async () => {
    const noAddress = await draft(admin, {
      body: "A note.\n\nRowan Vale\nIf you would rather not hear from us, reply and we will not write again.",
    });
    await rejects(
      asFresh(admin, 1, () => authorize(noAddress.id, noAddress.v)),
      /postal address/,
    );
    const noOptOut = await draft(admin, { body: `A note.\n\nRowan Vale\n${ADDRESS}` });
    await rejects(
      asFresh(admin, 1, () => authorize(noOptOut.id, noOptOut.v)),
      /opt-out/,
    );
  });

  test("a suppressed recipient is refused", async () => {
    const m = await draft(admin);
    await as(admin, () =>
      db.query(
        "insert into public.outreach_suppressions (kind, value, reason) values ('email', $1, 'opt_out')",
        [`desk${n}@route.test`],
      ),
    );
    await rejects(
      asFresh(admin, 1, () => authorize(m.id, m.v)),
      /suppressed/,
    );
  });

  test("sending needs the founder and evidence; no batch authorization is involved", async () => {
    const m = await draft(admin);
    await asFresh(admin, 1, () => authorize(m.id, m.v));
    await rejects(
      as(staff, () =>
        db.query(
          "update public.outreach_messages set status = 'sent', sent_evidence = 'Gmail sent item' where id = $1",
          [m.id],
        ),
      ),
      /founder who authorized/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.outreach_messages set status = 'sent' where id = $1", [m.id]),
      ),
      /evidence of the send/,
    );
    // The founder's record cannot be rewritten after approval.
    await rejects(
      as(admin, () =>
        db.query(
          "update public.outreach_messages set founder_authorization_note = 'changed' where id = $1",
          [m.id],
        ),
      ),
      /only when a draft is approved/,
    );
    await as(admin, () =>
      db.query(
        "update public.outreach_messages set status = 'sent', sent_evidence = 'Sent from founder mailbox, Message-ID <a1@mail>' where id = $1",
        [m.id],
      ),
    );
    const row = await one(
      "select status, sent_by, sent_evidence from public.outreach_messages where id = $1",
      [m.id],
    );
    assert.equal(row.status, "sent");
    assert.equal(row.sent_by, admin);
    const logged = await one(
      "select count(*)::int as c from public.partnership_interactions where prospect_id = $1 and kind = 'email_logged'",
      [m.prospect],
    );
    assert.equal(logged.c, 1);
  });

  test("withdrawing the policy stops approved founder-led messages from being sent", async () => {
    const m = await draft(admin);
    await asFresh(admin, 1, () => authorize(m.id, m.v));
    await as(admin, () => decide("withdrawn", "Back to second-person review for everything."));
    await rejects(
      as(admin, () =>
        db.query(
          "update public.outreach_messages set status = 'sent', sent_evidence = 'Gmail sent item' where id = $1",
          [m.id],
        ),
      ),
      /withdrawn/,
    );
    // And the founder's own drafts need a second person again.
    const next = await draft(admin);
    await rejects(
      asFresh(admin, 1, () => authorize(next.id, next.v)),
      /not been adopted/,
    );
    // The second-person route still works as before.
    await as(staff, () =>
      db.query("update public.outreach_messages set status = 'approved' where id = $1", [next.id]),
    );
  });
});

describe("contact inquiries (Phase VII §13)", () => {
  test("the public can ask for a founder conversation or offer an introduction; staff close it", async () => {
    for (const topic of ["consultation", "introduction"]) {
      await as("anon", () =>
        db.query(
          "insert into public.contact_inquiries (name, email, topic, message) values ('A Visitor', 'v@visitor.test', $1, 'Hello there, a short note.')",
          [topic],
        ),
      );
    }
    await rejects(
      as("anon", () =>
        db.query(
          "insert into public.contact_inquiries (name, email, topic, message) values ('A Visitor', 'v@visitor.test', 'sales', 'Hello there.')",
        ),
      ),
      /contact_inquiries_topic_check/,
    );
    // The public cannot read inquiries or mark one handled on submission.
    await rejects(
      as("anon", () =>
        db.query(
          "insert into public.contact_inquiries (name, email, topic, message, handled) values ('A', 'a@a.test', 'consultation', 'Hello there.', true)",
        ),
      ),
    );
    const row = await as(staff, () =>
      one(
        "update public.contact_inquiries set handled = true where topic = 'consultation' and email = 'v@visitor.test' returning handled",
      ),
    );
    assert.equal(row.handled, true);
  });
});
