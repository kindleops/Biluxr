/**
 * Phase III: the relationship lifecycle, its evidence rules, outreach controls,
 * negotiation, authorized signature, the benefit registry and referral
 * attribution. Each stage is a claim; each claim needs its proof.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, createUser, db, one, rejects } from "./helpers.mjs";

let staff, second, admin, member, outsider;
let rel;

const move = (who, stage, extra = "") =>
  as(who, () =>
    db.query(`update public.partnership_prospects set stage = $2${extra} where id = $1`, [
      rel,
      stage,
    ]),
  );

const SCORES = JSON.stringify(
  Object.fromEntries(
    [
      "member_value",
      "commercial_accessibility",
      "brand_alignment",
      "coverage",
      "revenue_potential",
      "integration_feasibility",
      "operational_reliability",
    ].map((k) => [k, { value: 4, basis: "inference", note: "test" }]),
  ),
);

before(async () => {
  await db.connect();
  staff = await createStaff("bd@commercial.test");
  second = await createStaff("bd2@commercial.test");
  admin = await createStaff("founder@commercial.test", "admin");
  member = await createMember("member@commercial.test");
  outsider = await createUser("random@commercial.test", "Random");
  rel = (
    await as(staff, () =>
      one(
        "insert into public.partnership_prospects (organization, category_slug, kind) values ('Coral Bay Hotel', 'access', 'supplier') returning id",
      ),
    )
  ).id;
});

after(async () => {
  await db.end();
});

describe("research and qualification", () => {
  test("evidence must cite a source unless it is marked as inference", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.research_evidence (prospect_id, claim, basis) values ($1, 'Runs an advisor programme', 'stated')",
          [rel],
        ),
      ),
      /research_evidence_sourced/,
    );
    await as(staff, () =>
      db.query(
        "insert into public.research_evidence (prospect_id, claim, source_url, basis, retrieved_on) values ($1, 'Runs an advisor programme', 'https://example.com/advisors', 'stated', current_date)",
        [rel],
      ),
    );
    await move(staff, "researched");
  });

  test("scores must be well formed", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          `update public.partnership_prospects set scores = '{"member_value": {"value": 9, "basis": "evidence"}}' where id = $1`,
          [rel],
        ),
      ),
      /scores_valid/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          `update public.partnership_prospects set scores = '{"vibes": {"value": 3, "basis": "evidence"}}' where id = $1`,
          [rel],
        ),
      ),
      /scores_valid/,
    );
  });

  test("qualified needs tier, division, pathway and all seven scores", async () => {
    await rejects(move(staff, "qualified"), /tier, a division/);
    await as(staff, () =>
      db.query(
        "update public.partnership_prospects set tier = 'preferred', division = 'hospitality', recommended_pathway = 'Property leisure sales', scores = $2 where id = $1",
        [rel, SCORES],
      ),
    );
    await move(staff, "qualified");
  });
});

describe("outreach controls", () => {
  let sender, message;

  test("only an administrator approves a sender identity", async () => {
    sender = (
      await as(staff, () =>
        one(
          "insert into public.sender_identities (display_name, email) values ('Rhea Calder', 'rhea@biluxr.test') returning id",
        ),
      )
    ).id;
    await rejects(
      as(staff, () =>
        db.query("update public.sender_identities set status = 'approved' where id = $1", [sender]),
      ),
      /only an administrator/,
    );
    await as(admin, () =>
      db.query("update public.sender_identities set status = 'approved' where id = $1", [sender]),
    );
  });

  test("outreach prepared needs an approved message; the author cannot approve their own", async () => {
    await rejects(move(staff, "outreach_prepared"), /approved message/);
    message = (
      await as(staff, () =>
        one(
          "insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body) values ($1, 'introduction', $2, 'sales@coralbay.test', 'Introduction', 'A short, factual introduction to Biluxr.') returning id",
          [rel, sender],
        ),
      )
    ).id;
    await rejects(
      as(staff, () =>
        one(
          "insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body) values ($1, 'introduction', $2, 'other@coralbay.test', 'Again', 'A second open message to the same partner.') returning id",
          [rel, sender],
        ),
      ),
      /outreach_messages_one_open/,
    );
    await rejects(
      as(staff, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          message,
        ]),
      ),
      /second person/,
    );
  });

  test("a suppressed recipient cannot be approved", async () => {
    await as(staff, () =>
      db.query(
        "insert into public.outreach_suppressions (kind, value, reason) values ('domain', 'coralbay.test', 'do_not_contact')",
      ),
    );
    await rejects(
      as(second, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          message,
        ]),
      ),
      /suppressed \(do_not_contact\)/,
    );
    await as(staff, () =>
      db.query("delete from public.outreach_suppressions where value = 'coralbay.test'"),
    );
    await as(second, () =>
      db.query("update public.outreach_messages set status = 'approved' where id = $1", [message]),
    );
    await move(staff, "outreach_prepared");
  });

  test("an approved message cannot be edited", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          "update public.outreach_messages set body = 'Changed after approval.' where id = $1",
          [message],
        ),
      ),
      /cannot be edited/,
    );
  });

  test("nothing is recorded as sent until the founder authorizes outreach", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.outreach_messages set status = 'sent' where id = $1", [message]),
      ),
      /not been authorized/,
    );
    const attempt = await as(staff, () =>
      db.query("update public.app_settings set value = 'true' where key = 'outreach_authorized'"),
    );
    assert.equal(attempt.rowCount, 0, "a concierge cannot authorize outreach");
    await as(admin, () =>
      db.query("update public.app_settings set value = 'true' where key = 'outreach_authorized'"),
    );
    await as(staff, () =>
      db.query("update public.outreach_messages set status = 'sent' where id = $1", [message]),
    );
    const logged = await all(
      "select kind, summary from public.partnership_interactions where prospect_id = $1",
      [rel],
    );
    assert.deepEqual(
      logged.map((i) => i.kind),
      ["email_logged"],
    );
    await move(staff, "contacted");
  });

  test("a second introduction and an early follow-up are refused", async () => {
    const again = await as(staff, () =>
      one(
        "insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body) values ($1, 'introduction', $2, 'gm@coralbay.test', 'Hello', 'Another introduction message.') returning id",
        [rel, sender],
      ),
    );
    await rejects(
      as(second, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          again.id,
        ]),
      ),
      /one_introduction/,
    );
    await as(staff, () =>
      db.query(
        "update public.outreach_messages set status = 'cancelled', cancelled_reason = 'Duplicate' where id = $1",
        [again.id],
      ),
    );
    const follow = await as(staff, () =>
      one(
        "insert into public.outreach_messages (prospect_id, purpose, sender_id, recipient_email, subject, body) values ($1, 'follow_up', $2, 'sales@coralbay.test', 'Following up', 'A brief follow-up to our note.') returning id",
        [rel, sender],
      ),
    );
    await rejects(
      as(second, () =>
        db.query("update public.outreach_messages set status = 'approved' where id = $1", [
          follow.id,
        ]),
      ),
      /waits 5 days/,
    );
  });

  test("an opt-out suppresses the address and cancels what is waiting", async () => {
    await as(staff, () =>
      db.query(
        "select public.staff_record_opt_out($1, 'Sales@CoralBay.test', 'Replied: no thanks')",
        [rel],
      ),
    );
    const open = await all(
      "select status, cancelled_reason from public.outreach_messages where prospect_id = $1 and status in ('draft', 'approved')",
      [rel],
    );
    assert.equal(open.length, 0);
    const s = await one(
      "select reason from public.outreach_suppressions where value = 'sales@coralbay.test'",
    );
    assert.equal(s.reason, "opt_out");
  });
});

describe("negotiation, agreement and benefits", () => {
  let terms, agreement, benefit;

  test("discussion needs a conversation; negotiation needs proposed terms", async () => {
    await rejects(move(staff, "discussion"), /call, meeting or visit/);
    await as(staff, () =>
      db.query(
        "insert into public.partnership_interactions (prospect_id, kind, summary) values ($1, 'meeting', 'Met the director of leisure sales')",
        [rel],
      ),
    );
    await move(staff, "discussion");
    terms = (
      await as(staff, () =>
        one(
          "insert into public.partner_terms (prospect_id, origin, commission, member_benefits, member_value, member_value_note) values ($1, 'biluxr', '10% of room revenue', 'Breakfast daily; upgrade on arrival, subject to availability', 4, 'Daily breakfast is a real saving') returning id, version",
          [rel],
        ),
      )
    ).id;
    await rejects(move(staff, "negotiation"), /terms that have been proposed/);
    await as(staff, () =>
      db.query("update public.partner_terms set status = 'proposed' where id = $1", [terms]),
    );
    await move(staff, "negotiation");
  });

  test("a counter supersedes the open proposal; decided terms stay decided", async () => {
    const counter = await as(staff, () =>
      one(
        "insert into public.partner_terms (prospect_id, origin, status, commission, member_value, member_value_note) values ($1, 'partner', 'countered', '8% of room revenue', 4, 'Benefits unchanged') returning id, version",
        [rel],
      ),
    );
    assert.equal(counter.version, 2);
    const first = await one("select status from public.partner_terms where id = $1", [terms]);
    assert.equal(first.status, "superseded");
    await as(staff, () =>
      db.query("update public.partner_terms set status = 'accepted' where id = $1", [counter.id]),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.partner_terms set status = 'rejected' where id = $1", [counter.id]),
      ),
      /already been decided/,
    );
  });

  test("vetting needs the provider record", async () => {
    await rejects(move(staff, "vetting"), /provider record/);
    await as(staff, () => one("select public.staff_convert_prospect($1) as id", [rel]));
    await move(staff, "vetting");
  });

  test("signature needs legal review, the reference, and an administrator", async () => {
    agreement = (
      await as(staff, () =>
        one(
          "insert into public.partner_agreements (prospect_id, kind, title) values ($1, 'preferred_partner', 'Coral Bay preferred partner terms') returning id",
          [rel],
        ),
      )
    ).id;
    await rejects(move(staff, "agreement"), /signed, current agreement/);
    await as(staff, () =>
      db.query("update public.partner_agreements set status = 'legal_review' where id = $1", [
        agreement,
      ]),
    );
    await rejects(
      as(staff, () =>
        db.query(
          "update public.partner_agreements set status = 'ready_for_signature' where id = $1",
          [agreement],
        ),
      ),
      /legal review/,
    );
    await as(staff, () =>
      db.query(
        "update public.partner_agreements set status = 'ready_for_signature', legal_review_note = 'Reviewed by outside counsel; no changes.' where id = $1",
        [agreement],
      ),
    );
    await rejects(
      as(staff, () =>
        db.query(
          "update public.partner_agreements set status = 'signed', reference = 'AGR-1', signed_on = current_date, counterparty_signatory = 'Director of Sales' where id = $1",
          [agreement],
        ),
      ),
      /only an administrator/,
    );
    await rejects(
      as(admin, () =>
        db.query("update public.partner_agreements set status = 'signed' where id = $1", [
          agreement,
        ]),
      ),
      /reference, the signing date/,
    );
    await as(admin, () =>
      db.query(
        "update public.partner_agreements set status = 'signed', reference = 'AGR-1', signed_on = current_date, counterparty_signatory = 'Director of Sales' where id = $1",
        [agreement],
      ),
    );
    const a = await one("select authorized_by from public.partner_agreements where id = $1", [
      agreement,
    ]);
    assert.equal(a.authorized_by, admin);
    await rejects(
      as(admin, () =>
        db.query("update public.partner_agreements set reference = 'AGR-2' where id = $1", [
          agreement,
        ]),
      ),
      /cannot be rewritten/,
    );
    await move(staff, "agreement");
  });

  test("a benefit is active only under that partner's signed agreement", async () => {
    benefit = (
      await as(staff, () =>
        one(
          "insert into public.member_benefits (prospect_id, title, description) values ($1, 'Breakfast for two', 'Daily breakfast for two in the restaurant.') returning id",
          [rel],
        ),
      )
    ).id;
    await rejects(
      as(staff, () =>
        db.query("update public.member_benefits set status = 'active' where id = $1", [benefit]),
      ),
      /signed, current agreement/,
    );
    const before = await as(member, () => all("select * from public.my_benefits()"));
    assert.equal(before.length, 0);
    await as(staff, () =>
      db.query(
        "update public.member_benefits set status = 'active', agreement_id = $2, evidence_ref = 'Agreement §4.2', redemption_instructions = 'Mention Biluxr at check-in.' where id = $1",
        [benefit, agreement],
      ),
    );
    const mine = await as(member, () => all("select * from public.my_benefits()"));
    assert.equal(mine.length, 1);
    assert.equal(mine[0].partner, "Coral Bay Hotel");
    assert.equal(mine[0].availability_dependent, true);
    assert.equal(Object.hasOwn(mine[0], "commission"), false);
  });

  test("integration and active need the provider to be approved and tested", async () => {
    await move(staff, "integration");
    await rejects(move(staff, "active"), /approved provider with a passed test request/);
    const { provider_id } = await one(
      "select provider_id from public.partnership_prospects where id = $1",
      [rel],
    );
    await as(staff, () =>
      db.query(
        "update public.providers set status = 'approved', test_request_status = 'passed' where id = $1",
        [provider_id],
      ),
    );
    await move(staff, "active");
    const events = await all(
      "select to_stage from public.partnership_events where prospect_id = $1 order by id",
      [rel],
    );
    assert.deepEqual(
      events.map((e) => e.to_stage),
      [
        "discovered",
        "researched",
        "qualified",
        "outreach_prepared",
        "contacted",
        "discussion",
        "negotiation",
        "vetting",
        "agreement",
        "integration",
        "active",
      ],
    );
  });

  test("terminating needs a reason; a terminated agreement withdraws the benefit from members", async () => {
    await rejects(move(staff, "terminated"), /needs a reason/);
    await as(staff, () =>
      db.query(
        "update public.partner_agreements set status = 'terminated', terminated_reason = 'Property sold' where id = $1",
        [agreement],
      ),
    );
    const mine = await as(member, () => all("select * from public.my_benefits()"));
    assert.equal(mine.length, 0);
    await move(staff, "terminated", ", terminated_reason = 'Property sold'");
  });
});

describe("referral attribution", () => {
  test("introductions belong to referral relationships and pay only under a referral agreement", async () => {
    const referral = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, kind, division) values ('Bayfront Realty', 'referral', 'private') returning id",
        ),
      )
    ).id;
    await rejects(
      as(staff, () =>
        db.query("insert into public.referral_introductions (prospect_id) values ($1)", [rel]),
      ),
      /referral relationships/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.referral_introductions (prospect_id, compensation_due) values ($1, true)",
          [referral],
        ),
      ),
      /signed referral agreement/,
    );
    await as(staff, () =>
      db.query(
        "insert into public.referral_introductions (prospect_id, note) values ($1, 'Introduced a relocating client')",
        [referral],
      ),
    );
  });
});

describe("isolation", () => {
  test("members and outsiders see none of the commercial records", async () => {
    for (const who of [member, outsider]) {
      for (const table of [
        "research_evidence",
        "partner_programs",
        "partner_terms",
        "partner_agreements",
        "member_benefits",
        "sender_identities",
        "outreach_suppressions",
        "outreach_messages",
        "referral_introductions",
      ]) {
        const rows = await as(who, () => all(`select * from public.${table}`));
        assert.equal(rows.length, 0, `${table} visible`);
      }
    }
  });

  test("an outsider has no benefits", async () => {
    const rows = await as(outsider, () => all("select * from public.my_benefits()"));
    assert.equal(rows.length, 0);
  });
});
