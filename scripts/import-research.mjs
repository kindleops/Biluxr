#!/usr/bin/env node
/**
 * Loads the research library (research/*.json) into partnership_prospects as
 * relationships at "discovered" / "researched", with their cited evidence and
 * published programme terms.
 *
 *   node scripts/import-research.mjs                 # dry run: prints the plan
 *   DATABASE_URL=... node scripts/import-research.mjs --apply
 *
 * Idempotent and non-destructive: rows are matched on research_ref; an
 * existing relationship keeps its stage, owner and edits — only evidence it
 * lacks is added and a missing programme record is filled. Nothing is ever
 * deleted, no relationship advances past "researched", and no outreach is
 * created. Refuses BILUXR_ENV=production unless --production is also passed.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { RESEARCH_FILES, normalizeFile } = await import(
  pathToFileURL(path.join(root, "src/lib/research/normalize.ts")).href
);

export function loadResearch(dir = path.join(root, "research")) {
  return Object.keys(RESEARCH_FILES).flatMap((file) => {
    const p = path.join(dir, file);
    if (!existsSync(p)) return [];
    return normalizeFile(file, JSON.parse(readFileSync(p, "utf8")));
  });
}

const PROGRAM_COLUMNS = {
  programName: "program_name",
  applicationUrl: "application_url",
  contactChannel: "contact_channel",
  eligibility: "eligibility",
  accreditation: "accreditation",
  minimumProduction: "minimum_production",
  setupCosts: "setup_costs",
  recurringCosts: "recurring_costs",
  commission: "commission",
  api: "api",
  sandbox: "sandbox",
  whiteLabel: "white_label",
  brandingRestrictions: "branding_restrictions",
  merchantOfRecord: "merchant_of_record",
  paymentModel: "payment_model",
  cancellationResponsibility: "cancellation_responsibility",
  customerOwnership: "customer_ownership",
  dataOwnership: "data_ownership",
  restrictions: "restrictions",
  integrationComplexity: "integration_complexity",
  integrationMethod: "integration_method",
  unresolvedQuestions: "unresolved_questions",
  verifiedOn: "verified_on",
};

/**
 * Applies the research to a connected pg client inside one transaction.
 * Returns counts; with apply=false the transaction is rolled back.
 */
export async function importResearch(client, relationships, { apply = false } = {}) {
  const counts = { created: 0, existing: 0, evidenceAdded: 0, programsAdded: 0, researched: 0 };
  await client.query("begin");
  try {
    const markets = new Map(
      (await client.query("select slug, id from public.markets")).rows.map((m) => [m.slug, m.id]),
    );
    for (const r of relationships) {
      const found = await client.query(
        "select id, stage from public.partnership_prospects where research_ref = $1",
        [r.ref],
      );
      let id = found.rows[0]?.id;
      if (id) {
        counts.existing++;
      } else {
        const ins = await client.query(
          `insert into public.partnership_prospects
             (organization, market_id, stage, priority, source, website, value_hypothesis,
              kind, tier, division, coverage, recommended_pathway, pursue_at, scores, research_ref)
           values ($1, $2, 'discovered', $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           returning id`,
          [
            r.organization,
            r.marketSlug ? (markets.get(r.marketSlug) ?? null) : null,
            r.priority,
            `Research library — ${r.file}`,
            r.website,
            r.valueHypothesis,
            r.kind,
            r.tier,
            r.division,
            r.coverage,
            r.recommendedPathway,
            r.pursueAt,
            JSON.stringify(r.scores),
            r.ref,
          ],
        );
        id = ins.rows[0].id;
        counts.created++;
      }

      for (const e of r.evidence) {
        const dup = await client.query(
          `select 1 from public.research_evidence
            where prospect_id = $1 and claim = $2 and source_url is not distinct from $3`,
          [id, e.claim, e.sourceUrl],
        );
        if (dup.rowCount) continue;
        await client.query(
          `insert into public.research_evidence (prospect_id, claim, source_url, basis, retrieved_on)
           values ($1, $2, $3, $4, $5)`,
          [id, e.claim, e.sourceUrl, e.basis, e.retrievedOn],
        );
        counts.evidenceAdded++;
      }

      if (r.program) {
        const cols = Object.values(PROGRAM_COLUMNS);
        const vals = Object.keys(PROGRAM_COLUMNS).map((k) => r.program[k] ?? null);
        const ins = await client.query(
          `insert into public.partner_programs (prospect_id, ${cols.join(", ")})
           values ($1, ${cols.map((_, i) => `$${i + 2}`).join(", ")})
           on conflict (prospect_id) do nothing`,
          [id, ...vals.map((v, i) => (cols[i] === "unresolved_questions" ? (v ?? []) : v))],
        );
        counts.programsAdded += ins.rowCount ?? 0;
      }

      if (r.evidence.length > 0) {
        const adv = await client.query(
          `update public.partnership_prospects set stage = 'researched'
            where id = $1 and stage = 'discovered'`,
          [id],
        );
        counts.researched += adv.rowCount ?? 0;
      }
    }
    await client.query(apply ? "commit" : "rollback");
  } catch (err) {
    await client.query("rollback");
    throw err;
  }
  return counts;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const relationships = loadResearch();
  const byKind = relationships.reduce((a, r) => ({ ...a, [r.kind]: (a[r.kind] ?? 0) + 1 }), {});
  console.log(`Research library: ${relationships.length} relationships`, byKind);
  console.log(
    `Evidence records: ${relationships.reduce((a, r) => a + r.evidence.length, 0)}; ` +
      `programme records: ${relationships.filter((r) => r.program).length}`,
  );

  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log(
      apply
        ? "DATABASE_URL is not set — nothing was written."
        : "Dry run (no database). Pass --apply with DATABASE_URL to write.",
    );
    process.exit(apply ? 1 : 0);
  }
  if (process.env.BILUXR_ENV === "production" && !args.has("--production")) {
    console.error("Refusing to import into production without --production.");
    process.exit(1);
  }
  const { default: pg } = await import("pg");
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const counts = await importResearch(client, relationships, { apply });
    console.log(apply ? "Applied:" : "Dry run against the database (rolled back):", counts);
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
