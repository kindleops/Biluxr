/**
 * Phase V hardening: shared rate limits and an AI budget that simultaneous
 * calls cannot overrun. Concurrency is real here: each caller is a separate
 * database connection racing the others.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import pg from "pg";
import { as, createMember, createStaff, db, one, rejects } from "./helpers.mjs";

let member, other, staff, admin;

async function connections(n) {
  const clients = Array.from({ length: n }, () => new pg.Client());
  await Promise.all(clients.map((c) => c.connect()));
  return clients;
}

/** One transaction on its own connection, as a signed-in person or the service role. */
async function onConnection(client, identity, sql, params = []) {
  await client.query("begin");
  try {
    if (identity === "service") {
      await client.query("set local role service_role");
      await client.query(
        `select set_config('request.jwt.claims', '{"role":"service_role"}', true)`,
      );
    } else {
      await client.query("set local role authenticated");
      await client.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ sub: identity, role: "authenticated" }),
      ]);
    }
    const { rows } = await client.query(sql, params);
    await client.query("commit");
    return rows[0];
  } catch (error) {
    await client.query("rollback");
    throw error;
  }
}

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

async function setCapToFit(reservations, eachMicros) {
  const { spent_micros } = await one("select * from public.ai_budget_status()");
  const capUsd = (Number(spent_micros) + reservations * eachMicros) / 1_000_000;
  await db.query(
    `insert into public.app_settings (key, value) values ('ai_monthly_budget_usd', to_jsonb($1::numeric))
     on conflict (key) do update set value = excluded.value`,
    [capUsd],
  );
}

before(async () => {
  await db.connect();
  member = await createMember("racer@phase5.test");
  other = await createMember("other@phase5.test");
  staff = await createStaff("desk@phase5.test");
  admin = await createStaff("founder@phase5.test", "admin");
});

after(async () => {
  await db.query("delete from public.app_settings where key = 'ai_monthly_budget_usd'");
  await db.query(
    "update public.app_settings set value = 'false'::jsonb where key = 'agents_enabled'",
  );
  await db.end();
});

describe("AI budget reservations", () => {
  // Phase VI: the server reserves for a verified person with the service role.
  const reserve = (actor, feature, model, micros) =>
    asService(() =>
      one("select public.reserve_ai_budget($1, $2, $3, $4) as id", [actor, feature, model, micros]),
    );

  test("ten simultaneous calls cannot spend more than the cap allows", async () => {
    await setCapToFit(3, 1_000_000);
    const clients = await connections(10);
    try {
      const results = await Promise.all(
        clients.map((c, i) =>
          onConnection(
            c,
            "service",
            "select public.reserve_ai_budget($1, 'race.test', 'claude-opus-5-5', 1000000) as id",
            [i % 2 ? member : staff],
          ),
        ),
      );
      const granted = results.filter((r) => r.id !== null);
      assert.equal(granted.length, 3, "exactly the calls that fit were granted");
      const status = await one("select * from public.ai_budget_status()");
      assert.ok(Number(status.spent_micros) <= Number(status.cap_micros));
      const refused = await one(
        "select count(*)::int as n from public.ai_usage where feature = 'race.test' and outcome = 'refused_budget'",
      );
      assert.equal(refused.n, 7, "every refusal is recorded");
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });

  test("a reservation settles once, to the real cost, and only by the server", async () => {
    await setCapToFit(5, 1_000_000);
    const { id } = await reserve(member, "settle.test", "claude-opus-5-5", 900000);
    assert.ok(id);
    // The member cannot settle their own reservation at zero before the server does.
    await rejects(
      as(member, () =>
        db.query("select public.settle_ai_usage($1, 'claude-opus-5-5', 10, 10, 0, 'ok')", [id]),
      ),
      /permission denied/,
    );
    await asService(() =>
      db.query("select public.settle_ai_usage($1, 'claude-sonnet-5-5', 1200, 300, 5400, 'ok')", [
        id,
      ]),
    );
    const row = await one("select * from public.ai_usage where id = $1", [id]);
    assert.equal(row.outcome, "ok");
    assert.equal(Number(row.cost_micros), 5400);
    assert.equal(Number(row.reserved_micros), 900000);
    assert.equal(row.model, "claude-sonnet-5-5");
    await rejects(
      asService(() =>
        db.query("select public.settle_ai_usage($1, 'claude-opus-5-5', 1, 1, 1, 'ok')", [id]),
      ),
      /no open reservation/,
    );
  });

  test("one call cannot reserve more than $2, and the ledger cannot be written directly", async () => {
    const { id } = await reserve(member, "big.test", "claude-opus-5-5", 2000001);
    assert.equal(id, null);
    await rejects(
      as(member, () =>
        db.query(
          "select public.record_ai_usage('x.test', 'claude-opus-5-5', 1, 1, 999999999, 'ok')",
        ),
      ),
      /permission denied/,
    );
    for (const who of ["anon", member]) {
      await rejects(
        as(who, () =>
          db.query("select public.reserve_ai_budget($1, 'direct.test', 'claude-opus-5-5', 1000)", [
            member,
          ]),
        ),
        /permission denied/,
      );
    }
  });

  test("one person is limited to 60 reservations an hour", async () => {
    await setCapToFit(100, 1);
    await db.query(
      `insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
       select 'burst.test', 'claude-haiku-5-5', 0, 0, 0, 'error', $1 from generate_series(1, 60)`,
      [other],
    );
    const { id } = await reserve(other, "burst.test", "claude-haiku-5-5", 1);
    assert.equal(id, null);
    const last = await one(
      "select outcome from public.ai_usage where actor_id = $1 order by id desc limit 1",
      [other],
    );
    assert.equal(last.outcome, "refused_rate");
  });
});

describe("shared rate limits", () => {
  test("only the server's service role can take from a limit", async () => {
    await rejects(
      as(member, () => db.query("select public.rate_limit_take('signin:abc', 3, 60)")),
      /permission denied/,
    );
    await rejects(
      as("anon", () => db.query("select public.rate_limit_take('signin:abc', 3, 60)")),
      /permission denied/,
    );
    await rejects(
      as(member, () => db.query("select * from public.rate_limit_buckets")),
      /permission denied/,
    );
  });

  test("a limit counts every caller, across connections at the same moment", async () => {
    const key = `apply:${Date.now()}`;
    const clients = await connections(12);
    try {
      const results = await Promise.all(
        clients.map((c) =>
          onConnection(c, "service", "select public.rate_limit_take($1, 5, 600) as ok", [key]),
        ),
      );
      assert.equal(results.filter((r) => r.ok).length, 5);
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
    const again = await asService(() =>
      one("select public.rate_limit_take($1, 5, 600) as ok", [key]),
    );
    assert.equal(again.ok, false);
    const other = await asService(() =>
      one("select public.rate_limit_take($1, 5, 600) as ok", [`${key}:x`]),
    );
    assert.equal(other.ok, true, "keys are independent");
  });

  test("nonsense limits are refused", async () => {
    await rejects(
      asService(() => db.query("select public.rate_limit_take('k', 0, 60)")),
      /positive/,
    );
    await rejects(
      asService(() => db.query("select public.rate_limit_take('', 5, 60)")),
      /key required/,
    );
  });
});

describe("agent boundary for the commercial workforce", () => {
  async function agentWith(scopes, limit = 120) {
    const { id } = await as(admin, () =>
      one(
        `insert into public.agent_identities (name, purpose, permission_level, scopes, rate_limit_per_hour)
         values ($1, 'Phase V test agent', 'read', $2, $3) returning id`,
        [`Agent ${Math.random().toString(36).slice(2, 8)}`, scopes, limit],
      ),
    );
    const { t } = await as(admin, () =>
      one("select public.admin_issue_agent_token($1, 7) t", [id]),
    );
    return t;
  }
  const call = (client, token, tool) =>
    client
      .query("select public.agent_call($1, $2, '{}'::jsonb) r", [token, tool])
      .then((x) => x.rows[0].r);

  test("outreach.status reports outcomes without recipients or message bodies", async () => {
    await db.query(
      `insert into public.app_settings (key, value) values ('agents_enabled', 'true'::jsonb)
       on conflict (key) do update set value = excluded.value`,
    );
    const { id: prospect } = await one(
      "insert into public.partnership_prospects (organization, kind) values ('Bayside Villas', 'supplier') returning id",
    );
    await db.query(
      `insert into public.outreach_messages (prospect_id, purpose, recipient_email, subject, body)
       values ($1, 'introduction', 'owner@bayside.example', 'An introduction', 'A private note that must not leak to agents.')`,
      [prospect],
    );
    const token = await agentWith("{outreach.status}");
    const r = await call(db, token, "outreach.status");
    assert.equal(r.ok, true);
    const row = r.data.find((x) => x.prospect_id === prospect);
    assert.equal(row.organization, "Bayside Villas");
    assert.equal(row.drafts, 1);
    assert.equal(row.sent, 0);
    const text = JSON.stringify(r.data);
    assert.equal(text.includes("owner@bayside.example"), false);
    assert.equal(text.includes("must not leak"), false);
    const denied = await call(db, token, "opportunities.summary");
    assert.equal(denied.ok, false, "a tool outside the agent's scopes is refused");
  });

  test("simultaneous calls cannot overrun an agent's hourly limit", async () => {
    const token = await agentWith("{outreach.status}", 3);
    const clients = await connections(8);
    try {
      const results = await Promise.all(clients.map((c) => call(c, token, "outreach.status")));
      assert.equal(results.filter((r) => r.ok).length, 3);
      assert.ok(results.filter((r) => !r.ok).every((r) => /Rate limit/.test(r.error)));
    } finally {
      await Promise.all(clients.map((c) => c.end()));
    }
  });
});
