/**
 * Phase II: provider vetting, partnership evidence rules, drafts that never
 * send, and partner portal isolation.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { all, as, createMember, createStaff, createUser, db, one, rejects } from "./helpers.mjs";

let staff, member, partnerUser, otherPartnerUser, outsider;
let jet, villa;

const addProvider = (name, category) =>
  as(staff, () =>
    one(
      "insert into public.providers (name, category_slug, status) values ($1, $2, 'vetting') returning id",
      [name, category],
    ),
  ).then((r) => r.id);

const verifyDoc = (provider, kind, expires = "2099-01-01") =>
  as(staff, () =>
    db.query(
      "insert into public.provider_documents (provider_id, kind, title, status, expires_on) values ($1, $2, $3, 'verified', $4)",
      [provider, kind, `${kind} doc`, expires],
    ),
  );

before(async () => {
  await db.connect();
  staff = await createStaff("ops@net.test");
  member = await createMember("member@net.test");
  partnerUser = await createUser("ops@jetco.test", "Jet Co Ops");
  otherPartnerUser = await createUser("ops@villas.test", "Villa Ops");
  outsider = await createUser("random@net.test", "Random");
  jet = await addProvider("Jet Co", "aviation");
  villa = await addProvider("Villa Co", "residences");
});

after(async () => {
  await db.end();
});

describe("provider vetting", () => {
  test("a provider cannot be approved while required evidence is missing", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.providers set status = 'approved' where id = $1", [jet]),
      ),
      /vetting incomplete: insurance, operating_certificate, safety_audit/,
    );
  });

  test("expired or unverified evidence does not count", async () => {
    await verifyDoc(jet, "operating_certificate");
    await verifyDoc(jet, "insurance", "2020-01-01");
    await as(staff, () =>
      db.query(
        "insert into public.provider_documents (provider_id, kind, title) values ($1, 'safety_audit', 'audit')",
        [jet],
      ),
    );
    const gaps = await as(staff, () =>
      one("select public.provider_vetting_gaps($1) as gaps", [jet]),
    );
    assert.deepEqual(gaps.gaps, "{insurance,safety_audit}");
  });

  test("with every requirement verified and current, approval succeeds and records who vetted", async () => {
    await verifyDoc(jet, "insurance");
    await verifyDoc(jet, "safety_audit");
    await as(staff, () =>
      db.query("update public.providers set status = 'approved' where id = $1", [jet]),
    );
    const p = await one("select status, vetted_by from public.providers where id = $1", [jet]);
    assert.equal(p.status, "approved");
    assert.equal(p.vetted_by, staff);
  });

  test("preferred needs a passed test request; pausing needs a reason", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.providers set status = 'preferred' where id = $1", [jet]),
      ),
      /passed test request/,
    );
    await rejects(
      as(staff, () =>
        db.query("update public.providers set status = 'paused' where id = $1", [jet]),
      ),
      /needs a reason/,
    );
  });

  test("contracting needs an agreement reference", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.providers set contracted = true where id = $1", [villa]),
      ),
      /agreement reference/,
    );
  });

  test("members cannot see provider documents or vetting rules", async () => {
    const docs = await as(member, () => all("select id from public.provider_documents"));
    const rules = await as(member, () => all("select * from public.category_requirements"));
    assert.equal(docs.length, 0);
    assert.equal(rules.length, 0);
  });
});

describe("partnership pipeline", () => {
  let prospect;

  test("a prospect starts at identified and cannot claim contact without a logged interaction", async () => {
    prospect = (
      await as(staff, () =>
        one(
          "insert into public.partnership_prospects (organization, category_slug) values ('Harbour Yachts', 'access') returning id",
        ),
      )
    ).id;
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'contacted' where id = $1", [
          prospect,
        ]),
      ),
      /logged call, meeting, email or visit/,
    );
  });

  test("a note is not evidence of contact; a logged email is", async () => {
    await as(staff, () =>
      db.query(
        "insert into public.partnership_interactions (prospect_id, kind, summary) values ($1, 'note', 'Looks promising')",
        [prospect],
      ),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'contacted' where id = $1", [
          prospect,
        ]),
      ),
      /logged call/,
    );
    await as(staff, () =>
      db.query(
        "insert into public.partnership_interactions (prospect_id, kind, summary) values ($1, 'email_logged', 'Introduction sent by Rhea from her own mailbox')",
        [prospect],
      ),
    );
    await as(staff, () =>
      db.query("update public.partnership_prospects set stage = 'contacted' where id = $1", [
        prospect,
      ]),
    );
  });

  test("stages cannot be skipped", async () => {
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'signed' where id = $1", [
          prospect,
        ]),
      ),
      /cannot move from contacted to signed/,
    );
  });

  test("signed needs an agreement reference; activated needs an approved, tested provider", async () => {
    for (const [kind, stage] of [
      ["meeting", "in_conversation"],
      ["proposal_shared", "proposal"],
      [null, "negotiating"],
      ["agreement_shared", "agreement_sent"],
    ]) {
      if (kind)
        await as(staff, () =>
          db.query(
            "insert into public.partnership_interactions (prospect_id, kind, summary) values ($1, $2, 'logged')",
            [prospect, kind],
          ),
        );
      await as(staff, () =>
        db.query("update public.partnership_prospects set stage = $2 where id = $1", [
          prospect,
          stage,
        ]),
      );
    }
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'signed' where id = $1", [
          prospect,
        ]),
      ),
      /agreement reference/,
    );
    await as(staff, () =>
      db.query(
        "update public.partnership_prospects set stage = 'signed', agreement_reference = 'AGR-2026-014' where id = $1",
        [prospect],
      ),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'onboarding' where id = $1", [
          prospect,
        ]),
      ),
      /provider record/,
    );
    const providerId = (
      await as(staff, () => one("select public.staff_convert_prospect($1) as id", [prospect]))
    ).id;
    await as(staff, () =>
      db.query("update public.partnership_prospects set stage = 'onboarding' where id = $1", [
        prospect,
      ]),
    );
    await rejects(
      as(staff, () =>
        db.query("update public.partnership_prospects set stage = 'activated' where id = $1", [
          prospect,
        ]),
      ),
      /approved provider with a passed test request/,
    );
    const p = await one("select status, agreement_reference from public.providers where id = $1", [
      providerId,
    ]);
    assert.equal(p.status, "vetting");
    assert.equal(p.agreement_reference, "AGR-2026-014");
    const events = await all(
      "select to_stage from public.partnership_events where prospect_id = $1 order by id",
      [prospect],
    );
    assert.deepEqual(
      events.map((e) => e.to_stage),
      [
        "identified",
        "contacted",
        "in_conversation",
        "proposal",
        "negotiating",
        "agreement_sent",
        "signed",
        "onboarding",
      ],
    );
  });

  test("an approved draft must name who approved it", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.partnership_drafts (prospect_id, kind, body, generator, status) values ($1, 'follow_up', 'Hello', 'template', 'approved')",
          [prospect],
        ),
      ),
      /partnership_drafts_approval/,
    );
  });

  test("members and outsiders see nothing of the pipeline", async () => {
    for (const who of [member, outsider, "anon"]) {
      const rows = await as(who, () => all("select id from public.partnership_prospects")).catch(
        () => [],
      );
      assert.equal(rows.length, 0);
    }
  });
});

describe("partner portal isolation", () => {
  let engagement, villaEngagement, request;

  before(async () => {
    await as(staff, () =>
      db.query("select public.staff_grant_provider_access($1, $2, 'owner')", [jet, partnerUser]),
    );
    await as(staff, () =>
      db.query("select public.staff_grant_provider_access($1, $2)", [villa, otherPartnerUser]),
    );
    request = (
      await as(member, () =>
        one(
          "insert into public.requests (member_id, title, brief) values ($1, 'Flight to Aspen', 'Four of us, Friday, the usual.') returning id",
          [member],
        ),
      )
    ).id;
    engagement = (
      await as(staff, () =>
        one(
          "insert into public.provider_engagements (provider_id, request_id, brief, service_date, party_size) values ($1, $2, 'Light jet MIA→ASE, 4 pax, Friday 10:00', current_date + 3, 4) returning id",
          [jet, request],
        ),
      )
    ).id;
    villaEngagement = (
      await as(staff, () =>
        one(
          "insert into public.provider_engagements (provider_id, brief) values ($1, 'Villa, 3 nights') returning id",
          [villa],
        ),
      )
    ).id;
  });

  test("granting portal access never converts a member", async () => {
    await rejects(
      as(staff, () => db.query("select public.staff_grant_provider_access($1, $2)", [jet, member])),
      /another role/,
    );
  });

  test("partners have no direct table access to providers, requests, members or engagements", async () => {
    const profiles = await as(partnerUser, () => all("select id from public.profiles"));
    assert.deepEqual(
      profiles.map((r) => r.id),
      [partnerUser],
      "a partner sees only their own profile",
    );
    for (const table of [
      "providers",
      "requests",
      "member_profiles",
      "provider_engagements",
      "provider_documents",
      "memberships",
      "provider_users",
    ]) {
      const rows = await as(partnerUser, () => all(`select * from public.${table}`)).catch(
        () => [],
      );
      assert.equal(rows.length, 0, `${table} leaked ${rows.length} rows`);
    }
  });

  test("a partner sees only their own engagements, with no request or member identifiers", async () => {
    const rows = await as(partnerUser, () => all("select * from public.partner_engagements()"));
    assert.equal(rows.length, 1);
    assert.equal(rows[0].id, engagement);
    assert.equal(rows[0].guest_display, "A Biluxr member");
    assert.ok(!("request_id" in rows[0]));
    assert.ok(!("created_by" in rows[0]));
    const other = await as(otherPartnerUser, () =>
      all("select id from public.partner_engagements()"),
    );
    assert.deepEqual(
      other.map((r) => r.id),
      [villaEngagement],
    );
  });

  test("a partner can respond to their engagement, but not to another's, and cannot cancel", async () => {
    await rejects(
      as(partnerUser, () => db.query("select public.partner_respond($1, 'quoted')", [engagement])),
      /quote needs an amount/,
    );
    await as(partnerUser, () =>
      db.query("select public.partner_respond($1, 'quoted', 1850000, 'Citation CJ4, two crew')", [
        engagement,
      ]),
    );
    await rejects(
      as(partnerUser, () =>
        db.query("select public.partner_respond($1, 'accepted')", [villaEngagement]),
      ),
      /not found/,
    );
    await rejects(
      as(partnerUser, () =>
        db.query("select public.partner_respond($1, 'cancelled')", [engagement]),
      ),
      /not permitted/,
    );
    await rejects(
      as(partnerUser, () =>
        db.query("select public.partner_respond($1, 'confirmed')", [engagement]),
      ),
      /partner's reference/,
    );
    await as(partnerUser, () =>
      db.query("select public.partner_respond($1, 'confirmed', null, null, 'JC-88213')", [
        engagement,
      ]),
    );
    const e = await one(
      "select status, quote_minor, confirmation_reference from public.provider_engagements where id = $1",
      [engagement],
    );
    assert.equal(e.status, "confirmed");
    assert.equal(Number(e.quote_minor), 1850000);
    assert.equal(e.confirmation_reference, "JC-88213");
  });

  test("partner documents arrive as pending; only staff verify", async () => {
    const id = (
      await as(partnerUser, () =>
        one(
          "select public.partner_submit_document('insurance', 'Hull and liability 2027', 'Lloyd''s', null, '2027-12-31') as id",
        ),
      )
    ).id;
    const d = await one(
      "select status, provider_id, uploaded_by from public.provider_documents where id = $1",
      [id],
    );
    assert.equal(d.status, "pending");
    assert.equal(d.provider_id, jet);
    assert.equal(d.uploaded_by, partnerUser);
    const mine = await as(partnerUser, () => all("select title from public.partner_documents()"));
    assert.ok(mine.some((r) => r.title === "Hull and liability 2027"));
    const theirs = await as(otherPartnerUser, () =>
      all("select title from public.partner_documents()"),
    );
    assert.ok(!theirs.some((r) => r.title === "Hull and liability 2027"));
  });

  test("a partner profile exposes no internal notes, terms or scores", async () => {
    const p = await as(partnerUser, () => one("select * from public.partner_profile()"));
    assert.equal(p.name, "Jet Co");
    for (const key of ["notes", "terms_summary", "performance_score", "contact_email"])
      assert.ok(!(key in p));
  });

  test("members and outsiders get nothing from partner functions", async () => {
    for (const who of [member, outsider]) {
      const rows = await as(who, () => all("select * from public.partner_engagements()"));
      assert.equal(rows.length, 0);
      await rejects(
        as(who, () => db.query("select public.partner_respond($1, 'accepted')", [engagement])),
        /not permitted/,
      );
    }
  });

  test("revoked access closes the door", async () => {
    await as(staff, () =>
      db.query("update public.provider_users set revoked_at = now() where user_id = $1", [
        otherPartnerUser,
      ]),
    );
    const rows = await as(otherPartnerUser, () =>
      all("select id from public.partner_engagements()"),
    );
    assert.equal(rows.length, 0);
  });
});
