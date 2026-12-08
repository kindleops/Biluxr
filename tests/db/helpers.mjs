import assert from "node:assert/strict";
import pg from "pg";

export const db = new pg.Client();

/** Run `fn` inside a transaction as the given Supabase identity. */
export async function as(identity, fn) {
  await db.query("begin");
  try {
    if (identity === "anon") {
      await db.query("set local role anon");
      await db.query(`select set_config('request.jwt.claims', '{"role":"anon"}', true)`);
    } else if (identity) {
      await db.query("set local role authenticated");
      await db.query(`select set_config('request.jwt.claims', $1, true)`, [
        JSON.stringify({ sub: identity, role: "authenticated" }),
      ]);
    }
    const result = await fn();
    await db.query("commit");
    return result;
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}

export async function rejects(promise, pattern) {
  await assert.rejects(promise, (err) => {
    if (pattern) assert.match(String(err.message), pattern);
    return true;
  });
}

export async function createUser(email, fullName = "") {
  const { rows } = await db.query(
    "insert into auth.users (email, raw_user_meta_data) values ($1, jsonb_build_object('full_name', $2::text)) returning id",
    [email, fullName],
  );
  return rows[0].id;
}

/** An approved applicant who signs in becomes a member; optionally activate. */
export async function createMember(email, { active = true } = {}) {
  await db.query(
    "insert into public.applications (full_name, email, city, status, decided_at) values ($1, $2, 'Miami', 'approved', now())",
    [`Member ${email.split("@")[0]}`, email],
  );
  const id = await createUser(email);
  if (active) {
    await db.query("update public.memberships set status = 'active' where member_id = $1", [id]);
  }
  return id;
}

export async function createStaff(email, role = "concierge") {
  const id = await createUser(email, `Staff ${email.split("@")[0]}`);
  await db.query("update public.profiles set role = $2 where id = $1", [id, role]);
  return id;
}

export const one = async (sql, params = []) => (await db.query(sql, params)).rows[0];
export const all = async (sql, params = []) => (await db.query(sql, params)).rows;
