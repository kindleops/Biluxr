/**
 * Turns the research files (research/*.json) into relationship records.
 * Used by the demo store and by scripts/import-research.mjs, so the database
 * and the demo hold the same research. Pure, with no runtime imports: Node can
 * load it directly with type stripping.
 *
 * Rules: an unknown term stays null (it renders as "Requires direct
 * discussion"); a score is kept only if well formed; evidence without a URL is
 * kept only as inference. Research creates prospects, never partners.
 */
import type {
  Division,
  OpportunityScores,
  PartnerProgram,
  PursueAt,
  RelationshipKind,
  RelationshipTier,
} from "@/lib/domain/types";

export interface ResearchEvidenceRecord {
  claim: string;
  sourceUrl: string | null;
  basis: "stated" | "inferred";
  retrievedOn: string | null;
}

export interface ResearchRelationship {
  ref: string;
  file: string;
  organization: string;
  website: string | null;
  kind: RelationshipKind;
  tier: RelationshipTier | null;
  division: Division | null;
  category: string | null;
  coverage: string | null;
  pursueAt: PursueAt | null;
  recommendedPathway: string | null;
  valueHypothesis: string | null;
  priority: 1 | 2 | 3;
  marketSlug: string | null;
  scores: OpportunityScores;
  program: Omit<PartnerProgram, "prospectId"> | null;
  evidence: ResearchEvidenceRecord[];
  verifiedOn: string | null;
}

type Raw = Record<string, unknown>;

const CRITERIA = [
  "member_value",
  "commercial_accessibility",
  "brand_alignment",
  "coverage",
  "revenue_potential",
  "integration_feasibility",
  "operational_reliability",
] as const;
const DIVISIONS = [
  "hospitality",
  "aviation",
  "residences",
  "yachts",
  "mobility",
  "experiences",
  "dining",
  "wellness",
  "private",
  "distribution",
];
const DIVISION_ALIASES: Record<string, string> = {
  clubs: "private",
  nightlife: "experiences",
  culture: "experiences",
};
const PURSUE = ["corporate", "regional", "property", "advisor_program", "consortium", "direct"];

const UNKNOWN = /^(requires direct discussion|unknown|n\/a|not (publicly )?(published|disclosed|available)|none published)\.?$/i;

export function text(v: unknown, max = 2000): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (!t || UNKNOWN.test(t)) return null;
  return t.slice(0, max);
}

const url = (v: unknown): string | null => {
  const t = text(v, 300);
  return t && /^https?:\/\//i.test(t) ? t : null;
};

const date = (v: unknown): string | null =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

const oneOf = <T extends string>(v: unknown, allowed: readonly string[]): T | null =>
  typeof v === "string" && allowed.includes(v) ? (v as T) : null;

export function slug(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function scores(raw: unknown): OpportunityScores {
  const out: OpportunityScores = {};
  if (!raw || typeof raw !== "object") return out;
  for (const c of CRITERIA) {
    const s = (raw as Raw)[c] as Raw | undefined;
    const value = typeof s?.value === "number" ? s.value : Number.NaN;
    if (!Number.isFinite(value) || value < 0 || value > 5) continue;
    const note = text(s?.note, 300);
    out[c] = {
      value,
      basis: s?.basis === "evidence" ? "evidence" : "inference",
      ...(note ? { note } : {}),
    };
  }
  return out;
}

function evidence(raw: unknown, verifiedOn: string | null): ResearchEvidenceRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((e: Raw) => {
      const claim = text(e?.claim, 1000);
      if (!claim || claim.length < 3) return null;
      const sourceUrl = url(e?.source_url);
      const basis: "stated" | "inferred" =
        e?.basis === "inferred" || !sourceUrl ? "inferred" : "stated";
      return { claim, sourceUrl, basis, retrievedOn: date(e?.retrieved_on) ?? verifiedOn };
    })
    .filter((e): e is ResearchEvidenceRecord => e !== null);
}

function program(r: Raw, contact: unknown): Omit<PartnerProgram, "prospectId"> {
  const questions = Array.isArray(r.unresolved_questions)
    ? r.unresolved_questions
        .map((q) => text(q, 300))
        .filter((q): q is string => Boolean(q))
        .slice(0, 20)
    : [];
  return {
    programName: text(r.program_name, 200),
    applicationUrl: url(r.application_url),
    contactChannel: text(contact, 400),
    eligibility: text(r.eligibility),
    accreditation: text(r.accreditation, 1000),
    minimumProduction: text(r.minimum_production, 1000),
    setupCosts: text(r.setup_costs, 1000),
    recurringCosts: text(r.recurring_costs, 1000),
    commission: text(r.commission, 1000),
    api: oneOf(r.api, ["yes", "no", "partner_only", "unknown"]),
    sandbox: oneOf(r.sandbox, ["yes", "no", "unknown"]),
    whiteLabel: text(r.white_label, 1000),
    brandingRestrictions: text(r.branding_restrictions, 1000),
    merchantOfRecord: text(r.merchant_of_record, 1000),
    paymentModel: text(r.payment_model, 1000),
    cancellationResponsibility: text(r.cancellation_responsibility, 1000),
    customerOwnership: text(r.customer_ownership, 1000),
    dataOwnership: text(r.data_ownership, 1000),
    restrictions: text(r.restrictions),
    integrationComplexity: oneOf(r.integration_complexity, ["low", "medium", "high", "unknown"]),
    integrationMethod: null,
    unresolvedQuestions: questions,
    verifiedOn: date(r.verified_on),
  };
}

function priorityFromScores(s: OpportunityScores): 1 | 2 | 3 {
  const vals = CRITERIA.map((c) => s[c]?.value).filter((v): v is number => v !== undefined);
  if (vals.length < CRITERIA.length) return 2;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  return mean >= 3.75 ? 1 : mean >= 2.75 ? 2 : 3;
}

function division(v: unknown): Division | null {
  const d = typeof v === "string" ? (DIVISION_ALIASES[v] ?? v) : null;
  return d && DIVISIONS.includes(d) ? (d as Division) : null;
}

/** A supplier or distribution programme from a division research file. */
export function fromProgramRecord(file: string, r: Raw): ResearchRelationship | null {
  const organization = text(r.company, 200);
  if (!organization) return null;
  const div = division(r.division);
  const verifiedOn = date(r.verified_on);
  const s = scores(r.scores);
  return {
    ref: slug(`${file}-${String(r.id ?? organization)}`),
    file,
    organization,
    website: url(r.website),
    kind: div === "distribution" ? "distribution" : "supplier",
    tier: oneOf(r.tier_fit, ["distribution", "preferred", "strategic"]),
    division: div,
    category: text(r.category, 200),
    coverage: text(r.coverage, 300),
    pursueAt: oneOf(r.pursue_at, PURSUE),
    recommendedPathway: text(r.recommended_pathway, 1000),
    valueHypothesis: null,
    priority: priorityFromScores(s),
    marketSlug: null,
    scores: s,
    program: program(r, r.contact),
    evidence: evidence(r.evidence, verifiedOn),
    verifiedOn,
  };
}

/** A South Florida provider prospect. */
export function fromProviderProspect(file: string, r: Raw): ResearchRelationship | null {
  const organization = text(r.organization, 200);
  if (!organization) return null;
  const verifiedOn = date(r.verified_on);
  const p = Number(r.priority);
  return {
    ref: slug(`${file}-${String(r.id ?? organization)}`),
    file,
    organization,
    website: url(r.website),
    kind: "supplier",
    tier: "preferred",
    division: division(r.division),
    category: text(r.category, 200),
    coverage: text(r.area, 300),
    pursueAt: null,
    recommendedPathway: text(r.pathway, 1000),
    valueHypothesis: [text(r.why, 600), text(r.commercial_infrastructure, 600), text(r.notes, 400)]
      .filter(Boolean)
      .join(" ")
      .slice(0, 2000) || null,
    priority: p === 1 || p === 3 ? p : 2,
    marketSlug: "miami",
    scores: {},
    program: { ...program({}, r.contact_channel), verifiedOn },
    evidence: evidence(r.evidence, verifiedOn),
    verifiedOn,
  };
}

/** A South Florida referral opportunity: an organization, never a person. */
export function fromReferral(file: string, r: Raw): ResearchRelationship | null {
  const organization = text(r.organization, 200);
  if (!organization) return null;
  const verifiedOn = date(r.verified_on);
  const p = Number(r.priority);
  return {
    ref: slug(`${file}-${String(r.id ?? organization)}`),
    file,
    organization,
    website: url(r.website),
    kind: "referral",
    tier: null,
    division: "private",
    category: text(r.type, 200),
    coverage: text(r.area, 300),
    pursueAt: "direct",
    recommendedPathway: text(r.referral_opportunity, 1000),
    valueHypothesis: [text(r.audience_alignment, 800), text(r.notes, 400)]
      .filter(Boolean)
      .join(" ")
      .slice(0, 2000) || null,
    priority: p === 1 || p === 3 ? p : 2,
    marketSlug: "miami",
    scores: {},
    program: { ...program({}, r.contact_channel), verifiedOn },
    evidence: evidence(r.evidence, verifiedOn),
    verifiedOn,
  };
}

/** Which normalizer each research file uses. */
export const RESEARCH_FILES = {
  "hospitality.json": fromProgramRecord,
  "aviation-yachts.json": fromProgramRecord,
  "residences-mobility-experiences-dining.json": fromProgramRecord,
  "south-florida-providers.json": fromProviderProspect,
  "south-florida-referrals.json": fromReferral,
} as const;

export function normalizeFile(file: keyof typeof RESEARCH_FILES, rows: unknown): ResearchRelationship[] {
  if (!Array.isArray(rows)) return [];
  const fn = RESEARCH_FILES[file];
  const seen = new Set<string>();
  const out: ResearchRelationship[] = [];
  for (const r of rows) {
    const rel = fn(file.replace(/\.json$/, ""), r as Raw);
    if (rel && !seen.has(rel.ref)) {
      seen.add(rel.ref);
      out.push(rel);
    }
  }
  return out;
}
