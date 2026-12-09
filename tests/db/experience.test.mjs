/**
 * Phase III-G: request plans, member value, discovery and proactive
 * preferences, enforced in the database.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, db, one, rejects } from "./helpers.mjs";

let staff, admin, member, other, request, flight, transfer, dinner;

const step = (fields) =>
  as(staff, () =>
    one(
      `insert into public.request_plan_steps (request_id, category, title, starts_at, ends_at, depends_on, estimate_minor, currency)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id`,
      [
        request,
        fields.category,
        fields.title,
        fields.startsAt ?? null,
        fields.endsAt ?? null,
        fields.dependsOn ?? [],
        fields.estimate ?? null,
        fields.estimate ? "USD" : null,
      ],
    ),
  ).then((r) => r.id);
const move = (who, id, state, extra = "") =>
  as(who, () =>
    db.query(`update public.request_plan_steps set state = $2 ${extra} where id = $1`, [id, state]),
  );
const decide = (who, id, decision, note = null) =>
  as(who, () =>
    db.query("select public.member_decide_plan_step($1, $2, $3)", [id, decision, note]),
  );
const get = (id) => one("select * from public.request_plan_steps where id = $1", [id]);

before(async () => {
  await db.connect();
  staff = await createStaff("desk@experience.test");
  admin = await createStaff("founder@experience.test", "admin");
  member = await createMember("principal@experience.test");
  other = await createMember("other@experience.test");
  request = (
    await as(member, () =>
      one(
        "insert into public.requests (member_id, title, brief) values ($1, 'South of France', 'Friday to Nice, seven nights on the water.') returning id",
        [member],
      ),
    )
  ).id;
});

after(async () => {
  await db.end();
});

describe("request plans", () => {
  test("only staff draft, and a step starts as an unverified proposal", async () => {
    await rejects(
      as(member, () =>
        db.query(
          "insert into public.request_plan_steps (request_id, category, title) values ($1, 'hotel', 'Villa')",
          [request],
        ),
      ),
      /row-level security|concierge team/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.request_plan_steps (request_id, category, title, availability_class) values ($1, 'hotel', 'Villa', 'verified')",
          [request],
        ),
      ),
      /verified only by a supplier confirmation/,
    );
    flight = await step({
      category: "aviation",
      title: "Flight to Nice",
      startsAt: "2027-06-04T13:00:00Z",
      endsAt: "2027-06-04T22:00:00Z",
      estimate: 4_200_000,
    });
    transfer = await step({
      category: "mobility",
      title: "Driver from Nice airport",
      startsAt: "2027-06-04T22:30:00Z",
      dependsOn: [flight],
    });
    dinner = await step({
      category: "dining",
      title: "Dinner, first evening",
      dependsOn: [flight],
    });
    await rejects(
      as(staff, () =>
        db.query("update public.request_plan_steps set depends_on = $2 where id = $1", [
          flight,
          [flight],
        ]),
      ),
      /cannot depend on itself/,
    );
    // Biluxr does not fly aircraft: a flight names its operator before a member sees it.
    await rejects(
      as(staff, () =>
        db.query("update public.request_plan_steps set state = 'awaiting_member' where id = $1", [
          flight,
        ]),
      ),
      /verify the operating carrier/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "update public.request_plan_steps set operator_verified_at = now() where id = $1",
          [flight],
        ),
      ),
      /name the operator/,
    );
    await as(staff, () =>
      db.query(
        "update public.request_plan_steps set operator_name = 'Example Air Charter', operator_certificate = 'EXAC123X', operator_verified_at = now() where id = $1",
        [flight],
      ),
    );
  });

  test("members never see drafts, and see a step once it is shown", async () => {
    assert.equal(
      (await as(member, () => all("select id from public.request_plan_steps"))).length,
      0,
    );
    await move(staff, flight, "awaiting_member");
    await move(staff, transfer, "awaiting_member");
    const seen = await as(member, () => all("select id, shown_at from public.request_plan_steps"));
    assert.equal(seen.length, 2);
    assert.ok(seen.every((s) => s.shown_at));
    assert.equal(
      (await as(other, () => all("select id from public.request_plan_steps"))).length,
      0,
    );
  });

  test("only the member approves, and only through their decision", async () => {
    await rejects(move(staff, flight, "approved"), /only the member approves/);
    await move(member, flight, "approved");
    assert.equal(
      (await get(flight)).state,
      "awaiting_member",
      "members cannot update a step directly",
    );
    await rejects(decide(other, flight, "approve"), /step not found/);
    await decide(member, flight, "approve");
    const f = await get(flight);
    assert.equal(f.state, "approved");
    assert.equal(f.member_approved_by, member);
    await rejects(decide(member, flight, "approve"), /not waiting for you/);
  });

  test("asking for changes returns the step to the concierge", async () => {
    await decide(member, transfer, "revise", "A larger car, please — four suitcases.");
    const t = await get(transfer);
    assert.equal(t.state, "proposed");
    assert.equal(t.member_approved_at, null);
    const ev = await one(
      "select note from public.request_plan_events where step_id = $1 order by created_at desc limit 1",
      [transfer],
    );
    assert.match(ev.note, /four suitcases/);
  });

  test("what was approved cannot be changed silently", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.request_plan_steps set estimate_minor = 3900000 where id = $1", [
          flight,
        ]),
      ),
      /return the step to a proposal/,
    );
    await rejects(
      as(staff, () =>
        db.query("update public.request_plan_steps set member_approved_at = now() where id = $1", [
          transfer,
        ]),
      ),
      /recorded only by the member/,
    );
  });

  test("requested needs approval and confirmed dependencies; confirmed needs a reference", async () => {
    await move(staff, transfer, "awaiting_member");
    await decide(member, transfer, "approve");
    await rejects(move(staff, transfer, "requested"), /confirm Flight to Nice first/);
    await move(staff, flight, "requested");
    await rejects(move(staff, flight, "confirmed"), /supplier's reference/);
    await rejects(
      as(staff, () =>
        db.query(
          "update public.request_plan_steps set availability_class = 'verified' where id = $1",
          [flight],
        ),
      ),
      /verified only by a supplier confirmation/,
    );
    await move(staff, flight, "confirmed", ", confirmation_number = ' OP-88412 '");
    const f = await get(flight);
    assert.equal(f.confirmation_number, "OP-88412");
    assert.equal(f.availability_class, "verified");
    await move(staff, transfer, "requested");
    await rejects(move(staff, transfer, "proposed"), /cannot move from requested to proposed/);
  });

  test("cancelling a step flags every step that depends on it", async () => {
    await move(staff, flight, "cancelled");
    const t = await get(transfer);
    const d = await get(dinner);
    assert.equal(t.needs_review, true);
    assert.match(t.review_reason, /Flight to Nice was cancelled/);
    assert.equal(d.needs_review, true);
    await as(staff, () =>
      db.query("update public.request_plan_steps set needs_review = false where id = $1", [
        transfer,
      ]),
    );
    const trail = await all(
      "select to_state from public.request_plan_events where step_id = $1 order by created_at",
      [flight],
    );
    assert.deepEqual(
      trail.map((x) => x.to_state),
      ["proposed", "awaiting_member", "approved", "requested", "confirmed", "cancelled"],
    );
  });
});

describe("member value", () => {
  test("verified value needs a document and cannot depend on availability", async () => {
    await rejects(
      as(member, () =>
        db.query(
          "insert into public.member_value_entries (member_id, occurred_on, kind, description, amount_minor, currency, basis) values ($1, current_date, 'credit', 'Resort credit', 10000, 'USD', 'estimated')",
          [member],
        ),
      ),
      /row-level security/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.member_value_entries (member_id, occurred_on, kind, description, amount_minor, currency, basis) values ($1, current_date, 'credit', 'Resort credit', 10000, 'USD', 'verified')",
          [member],
        ),
      ),
      /check constraint/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.member_value_entries (member_id, occurred_on, kind, description, amount_minor, currency, basis, evidence_ref, availability_dependent) values ($1, current_date, 'upgrade', 'Suite upgrade', 60000, 'USD', 'verified', 'Folio 1182', true)",
          [member],
        ),
      ),
      /check constraint/,
    );
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.member_value_entries (member_id, occurred_on, kind, description, amount_minor, currency, basis, evidence_ref) values ($1, current_date, 'rate_saving', 'Rate below public', 30000, 'USD', 'verified', 'Folio 1182')",
          [member],
        ),
      ),
      /check constraint/,
    );
    await as(staff, () =>
      db.query(
        "insert into public.member_value_entries (member_id, occurred_on, kind, description, amount_minor, currency, basis, evidence_ref, comparison) values ($1, current_date, 'rate_saving', 'Preferred rate, three nights', 30000, 'USD', 'verified', 'Folio 1182', 'Same room, dates and cancellation terms on the hotel site')",
        [member],
      ),
    );
    assert.equal(
      (await as(member, () => all("select id from public.member_value_entries"))).length,
      1,
    );
    assert.equal(
      (await as(other, () => all("select id from public.member_value_entries"))).length,
      0,
    );
    await as(staff, () =>
      db.query("delete from public.member_value_entries where member_id = $1", [member]),
    );
    const left = await all("select id from public.member_value_entries where member_id = $1", [
      member,
    ]);
    assert.equal(left.length, 1, "only an administrator removes a value entry");
  });
});

describe("discovery", () => {
  const insert = (who, cls, extra = {}) =>
    as(who, () =>
      one(
        `insert into public.discovery_items (title, summary, division, availability_class, source_label, verified_at, expires_at, status, eligibility)
         values ($1, $2, 'aviation', $3, $4, $5, $6, $7, $8) returning id`,
        [
          extra.title ?? "Miami to Teterboro, Thursday",
          "A one-way repositioning flight the operator has offered; it can change or disappear.",
          cls,
          extra.source ?? null,
          extra.verifiedAt ?? null,
          extra.expiresAt ?? null,
          extra.status ?? "draft",
          extra.eligibility ?? [],
        ],
      ),
    ).then((r) => r.id);

  test("nothing is bookable, and verified availability needs its source and expiry", async () => {
    await rejects(insert(staff, "bookable"), /nothing is bookable/);
    await rejects(insert(staff, "verified"), /needs its source/);
    await rejects(insert(staff, "indicative"), /needs its source/);
    await rejects(insert(staff, "member_benefit"), /must name the benefit/);
    await rejects(insert(member, "editorial"), /row-level security/);
    await rejects(
      insert(staff, "verified", {
        source: "Operator email",
        verifiedAt: new Date(Date.now() - 7200_000),
        expiresAt: new Date(Date.now() - 3600_000),
        status: "published",
      }),
      /already expired/,
    );
  });

  test("members see published, current items for their tier only", async () => {
    await insert(staff, "editorial", { title: "Draft idea" });
    const live = await insert(staff, "verified", {
      title: "Live leg",
      source: "Operator email",
      verifiedAt: new Date(),
      expiresAt: new Date(Date.now() + 3600_000),
      status: "published",
    });
    await insert(staff, "editorial", {
      title: "Reserve only",
      status: "published",
      eligibility: ["no-such-tier"],
    });
    const mine = await as(member, () => all("select id, title from public.my_discovery()"));
    assert.deepEqual(
      mine.map((x) => x.title),
      ["Live leg"],
    );
    await as(staff, () =>
      db.query(
        "update public.discovery_items set verified_at = now() - interval '2 hours', expires_at = now() - interval '1 minute' where id = $1",
        [live],
      ),
    );
    assert.equal((await as(member, () => all("select id from public.my_discovery()"))).length, 0);
    assert.equal((await as(member, () => all("select id from public.discovery_items"))).length, 0);
  });
});

describe("proactive preferences", () => {
  test("off by default, owned by the member, and empty legs need proactive on", async () => {
    await rejects(
      as(member, () =>
        db.query(
          "insert into public.member_proactive_preferences (member_id, empty_legs_enabled) values ($1, true)",
          [member],
        ),
      ),
      /check constraint/,
    );
    await rejects(
      as(member, () =>
        db.query(
          "insert into public.member_proactive_preferences (member_id, proactive_enabled, home_airports) values ($1, true, '{miami}')",
          [member],
        ),
      ),
      /check constraint/,
    );
    await as(member, () =>
      db.query(
        "insert into public.member_proactive_preferences (member_id, proactive_enabled, empty_legs_enabled, home_airports, divisions) values ($1, true, true, '{MIA,OPF}', '{aviation,hospitality}')",
        [member],
      ),
    );
    await rejects(
      as(other, () =>
        db.query(
          "insert into public.member_proactive_preferences (member_id, proactive_enabled) values ($1, true)",
          [member],
        ),
      ),
      /row-level security/,
    );
    assert.equal(
      (await as(other, () => all("select * from public.member_proactive_preferences"))).length,
      0,
    );
    const seen = await as(staff, () => all("select * from public.member_proactive_preferences"));
    assert.equal(seen.length, 1);
    assert.deepEqual(seen[0].home_airports, ["MIA", "OPF"]);
    void admin;
  });
});
