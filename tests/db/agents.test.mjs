/**
 * Phase III-F: agents reach Biluxr only through agent_call, with a scoped,
 * expiring, hashed token; reads carry no personal data; proposals change
 * nothing until a person approves; everything is audited, rate-limited and
 * can be switched off.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { as, createStaff, db, one, rejects } from "./helpers.mjs";

let staff, admin, agent, reader, rel, token, readerToken;

const call = (tok, tool, args = {}) =>
  as("anon", () =>
    one("select public.agent_call($1, $2, $3::jsonb) r", [tok, tool, JSON.stringify(args)]),
  ).then((x) => x.r);
const setEnabled = (on) =>
  db.query("update public.app_settings set value = $1::jsonb where key = 'agents_enabled'", [
    on ? "true" : "false",
  ]);

before(async () => {
  await db.connect();
  staff = await createStaff("ops@agents.test");
  admin = await createStaff("founder@agents.test", "admin");
  rel = (
    await as(staff, () =>
      one(
        "insert into public.partnership_prospects (organization, contact_email, kind) values ('Harbor Club', 'gm@harbor.example', 'supplier') returning id",
      ),
    )
  ).id;
  agent = (
    await as(admin, () =>
      one(
        `insert into public.agent_identities (name, purpose, permission_level, scopes, rate_limit_per_hour)
         values ('Research assistant', 'Summarize the pipeline and suggest next steps', 'propose',
                 '{opportunities.summary,relationship.propose_next_step}', 10) returning id`,
      ),
    )
  ).id;
  reader = (
    await as(admin, () =>
      one(
        `insert into public.agent_identities (name, purpose, permission_level, scopes)
         values ('Reader', 'Read the pipeline only', 'read', '{opportunities.summary,relationship.propose_next_step}') returning id`,
      ),
    )
  ).id;
  token = (await as(admin, () => one("select public.admin_issue_agent_token($1, 30) t", [agent])))
    .t;
  readerToken = (
    await as(admin, () => one("select public.admin_issue_agent_token($1, 7) t", [reader]))
  ).t;
});

after(async () => {
  await setEnabled(false);
  await db.end();
});

describe("agent boundary", () => {
  test("tokens are issued by an administrator only and stored hashed", async () => {
    await rejects(
      as(staff, () => one("select public.admin_issue_agent_token($1, 30) t", [agent])),
      /administrator/,
    );
    await rejects(
      as(admin, () => one("select public.admin_issue_agent_token($1, 365) t", [agent])),
      /1 and 90/,
    );
    assert.match(token, /^bxa_[0-9a-f]{64}$/);
    const stored = await one(
      "select token_hash, prefix from public.agent_tokens where agent_id = $1",
      [agent],
    );
    assert.notEqual(stored.token_hash, token);
    assert.equal(stored.prefix, token.slice(0, 10));
  });

  test("everything is refused while agents are disabled", async () => {
    const r = await call(token, "opportunities.summary");
    assert.equal(r.ok, false);
    assert.match(r.error, /disabled/);
  });

  test("a read returns portfolio facts and no contact details", async () => {
    await setEnabled(true);
    const r = await call(token, "opportunities.summary");
    assert.equal(r.ok, true);
    const row = r.data.find((x) => x.id === rel);
    assert.equal(row.organization, "Harbor Club");
    assert.equal(JSON.stringify(r.data).includes("gm@harbor.example"), false);
  });

  test("bad tokens, unknown tools and out-of-level tools are refused", async () => {
    assert.match((await call("bxa_nope", "opportunities.summary")).error, /Invalid/);
    assert.match((await call(token, "members.list")).error, /may not/);
    const r = await call(readerToken, "relationship.propose_next_step", {
      prospect_id: rel,
      next_step: "Call them",
    });
    assert.match(r.error, /may not/);
  });

  test("a proposal changes nothing until a person approves it", async () => {
    const r = await call(token, "relationship.propose_next_step", {
      prospect_id: rel,
      next_step: "Ask for the member-rate sheet",
    });
    assert.equal(r.ok, true);
    assert.equal(r.data.status, "pending");
    let p = await one("select next_step from public.partnership_prospects where id = $1", [rel]);
    assert.equal(p.next_step, null);
    await as(staff, () =>
      db.query("select public.staff_decide_agent_action($1, 'approved', 'Good idea')", [
        r.data.action_id,
      ]),
    );
    p = await one("select next_step from public.partnership_prospects where id = $1", [rel]);
    assert.equal(p.next_step, "Ask for the member-rate sheet");
    await rejects(
      as(staff, () =>
        db.query("select public.staff_decide_agent_action($1, 'rejected')", [r.data.action_id]),
      ),
      /already been decided/,
    );
  });

  test("every call is audited and rate-limited", async () => {
    const before = Number(
      (await one("select count(*) n from public.agent_audit where agent_id = $1", [agent])).n,
    );
    assert.ok(before >= 3);
    let last;
    for (let i = 0; i < 12; i++) last = await call(token, "opportunities.summary");
    assert.match(last.error, /Rate limit/);
  });

  test("revoking an agent revokes its tokens, and cannot be undone", async () => {
    await rejects(
      as(admin, () =>
        db.query("update public.agent_identities set status = 'revoked' where id = $1", [agent]),
      ),
      /reason/,
    );
    await as(admin, () =>
      db.query(
        "update public.agent_identities set status = 'revoked', revoked_reason = 'Test complete' where id = $1",
        [agent],
      ),
    );
    const t = await one("select revoked_at from public.agent_tokens where agent_id = $1", [agent]);
    assert.ok(t.revoked_at);
    assert.match((await call(token, "opportunities.summary")).error, /Invalid/);
    await rejects(
      as(admin, () =>
        db.query("update public.agent_identities set status = 'active' where id = $1", [agent]),
      ),
      /cannot be reinstated/,
    );
  });

  test("staff cannot manage identities or read tokens; members and anon see nothing", async () => {
    await rejects(
      as(staff, () =>
        db.query(
          "insert into public.agent_identities (name, purpose) values ('Rogue', 'Should not exist')",
        ),
      ),
    );
    const tokens = await as(staff, () => db.query("select * from public.agent_tokens"));
    assert.equal(tokens.rowCount, 0);
    await rejects(as("anon", () => db.query("select * from public.agent_audit")));
  });
});
