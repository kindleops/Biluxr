#!/usr/bin/env node
/**
 * Assembles commercial authorization batch one (Phase V §14) from prepared
 * research. Nothing here sends anything; the output is three JSON files the
 * outreach screen imports as drafts.
 *
 *   research/phase5/batch-one-suppliers.json  11 information requests
 *   research/phase5/batch-one-providers.json  10 direct preferred-provider proposals
 *   research/phase5/batch-one-referrals.json  10 referral introductions
 *
 * Every record is an informational message (`track: "informational"`).
 * Actions that accept terms, pay fees or file regulated applications are not
 * messages: they are Activation Desk items with their own authorization.
 *
 *   node scripts/build-batch-one.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const read = (p) => JSON.parse(readFileSync(path.join(root, p), "utf8"));
const write = (p, v) => writeFileSync(path.join(root, p), `${JSON.stringify(v, null, 2)}\n`);

const INFO = "None — information request";
const INTRO =
  "None — an introductory conversation. Any rate, commission or benefit is agreed later in writing, and the founder signs it separately.";
const REFERRAL =
  "None — an introduction. No referral fee is offered or paid until counsel has reviewed it and the founder signs a written agreement.";

/** Pick drafts by organization (exact match) from a prepared file, in the given order. */
function pick(file, organizations) {
  const all = read(file);
  return organizations.map((org) => {
    const found = all.find((d) => d.organization === org);
    if (!found) throw new Error(`${file}: no draft for ${org}`);
    return found;
  });
}

// Phase VI final review: reviewed bodies replace the prepared drafts, with the changes recorded.
const REVIEW = new Map(
  read("research/phase6/batch-one-review.json").records.map((r) => [r.source_id, r]),
);

function finalize(records, queue, commitment) {
  return records.map((r, i) => {
    const review = REVIEW.get(r.source_id);
    if (!review) throw new Error(`no Phase VI review for ${r.organization}`);
    return {
      ...r,
      body: review.body,
      queue: r.queue ?? queue,
      rank: i + 1,
      track: "informational",
      financial_commitment: r.financial_commitment ?? commitment,
      review: { reviewed_on: review.reviewed_on, changes: review.changes },
    };
  });
}

// ── Suppliers: 3 hospitality, 1 Blacklane, 3 aviation, 2 residences, 2 experiences ──
const hospitality = read("research/phase5/hospitality-inquiries.json");
const blacklane = read("research/phase5/blacklane-inquiry.json");
const others = read("research/phase5/supplier-inquiries.json").sort((a, b) => a.rank - b.rank);
const suppliers = [...hospitality, ...blacklane, ...others];
if (suppliers.length !== 11)
  throw new Error(`expected 11 supplier inquiries, got ${suppliers.length}`);
write("research/phase5/batch-one-suppliers.json", finalize(suppliers, "distribution", INFO));

// ── Ten direct preferred providers (from the 25 Phase IV proposals) ──
const providers = pick("research/phase4/provider-drafts.json", [
  "The Setai, Miami Beach",
  "Acqualina Resort & Residences",
  "The Boca Raton",
  "Faena Hotel Miami Beach",
  "Pier Sixty-Six Hotel & Marina",
  "The Breakers Palm Beach",
  "Villazzo",
  "Groot Hospitality",
  "L'Atelier de Joël Robuchon Miami (The Bastion Collection, incl. Le Jardinier)",
  "Tropic Ocean Airways",
]);
write("research/phase5/batch-one-providers.json", finalize(providers, "provider", INTRO));

// ── Ten referral introductions (from the 30 Phase IV proposals) ──
const referrals = pick("research/phase4/referral-drafts.json", [
  "Related Group",
  "Cipriani Residences Miami",
  "Four Seasons Private Residences Coconut Grove (2699 Coconut Grove)",
  "ONE Sotheby's International Realty",
  "Bessemer Trust (Miami and Palm Beach)",
  "Northrop & Johnson",
  "Jet Linx (Boca Raton and Miami bases)",
  "Chief of Staff Network",
  "The Collection",
  "The Bath Club",
]);
write("research/phase5/batch-one-referrals.json", finalize(referrals, "referral", REFERRAL));

console.log("batch one: 11 supplier inquiries, 10 providers, 10 referrals");
