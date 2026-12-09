/**
 * The research importer: dry run writes nothing, apply is idempotent and
 * never advances a relationship past "researched" or overwrites staff edits.
 */
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { db, one } from "./helpers.mjs";
import { importResearch, loadResearch } from "../../scripts/import-research.mjs";

before(async () => {
  await db.connect();
});
after(async () => {
  await db.end();
});

const count = async (sql, params = []) => Number((await one(sql, params)).n);

describe("research import", () => {
  const research = loadResearch();

  test("the research library is non-trivial and well formed", () => {
    assert.ok(research.length >= 300, `expected 300+ relationships, got ${research.length}`);
    for (const r of research) {
      assert.match(r.ref, /^[a-z0-9-]{2,120}$/);
      for (const e of r.evidence) assert.ok(e.basis === "inferred" || e.sourceUrl);
    }
    assert.ok(research.some((r) => r.kind === "referral"));
    assert.ok(research.some((r) => r.kind === "distribution"));
  });

  test("a dry run writes nothing", async () => {
    const before = await count("select count(*) n from public.partnership_prospects");
    const counts = await importResearch(db, research, { apply: false });
    assert.equal(counts.created, research.length);
    assert.equal(await count("select count(*) n from public.partnership_prospects"), before);
  });

  test("apply creates researched relationships with evidence and programmes", async () => {
    const counts = await importResearch(db, research, { apply: true });
    assert.equal(counts.created, research.length);
    assert.equal(
      await count(
        "select count(*) n from public.partnership_prospects where research_ref is not null and stage not in ('discovered','researched')",
      ),
      0,
    );
    assert.equal(
      await count(
        "select count(*) n from public.partnership_prospects p where research_ref is not null and stage = 'researched' and not exists (select 1 from public.research_evidence e where e.prospect_id = p.id)",
      ),
      0,
    );
    assert.equal(counts.programsAdded, research.filter((r) => r.program).length);
    assert.equal(
      await count(
        "select count(*) n from public.outreach_messages m join public.partnership_prospects p on p.id = m.prospect_id where p.research_ref is not null",
      ),
      0,
    );
  });

  test("re-running is idempotent and keeps staff edits", async () => {
    const ref = research[0].ref;
    await db.query(
      "update public.partnership_prospects set next_step = 'Call the regional office', priority = 1 where research_ref = $1",
      [ref],
    );
    const evidenceBefore = await count("select count(*) n from public.research_evidence");
    const counts = await importResearch(db, research, { apply: true });
    assert.equal(counts.created, 0);
    assert.equal(counts.existing, research.length);
    assert.equal(counts.evidenceAdded, 0);
    assert.equal(counts.programsAdded, 0);
    assert.equal(await count("select count(*) n from public.research_evidence"), evidenceBefore);
    const row = await one(
      "select next_step, priority from public.partnership_prospects where research_ref = $1",
      [ref],
    );
    assert.equal(row.next_step, "Call the regional office");
    assert.equal(row.priority, 1);
  });
});
