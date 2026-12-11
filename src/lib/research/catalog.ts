import "server-only";
import type { MarketCriterion, MarketScoreInput } from "@/lib/commercial/markets";
import { RESEARCH_FILES, normalizeFile, type ResearchRelationship } from "./normalize";

import hospitality from "../../../research/hospitality.json";
import aviationYachts from "../../../research/aviation-yachts.json";
import residences from "../../../research/residences-mobility-experiences-dining.json";
import southFloridaProviders from "../../../research/south-florida-providers.json";
import southFloridaReferrals from "../../../research/south-florida-referrals.json";
import markets from "../../../research/markets.json";
import regulatory from "../../../research/regulatory.json";
import competitors from "../../../research/competitors.json";

/**
 * The research library in research/*.json, bundled at build time with static
 * imports (no filesystem at request time, so it also works on Workers).
 */

const LIBRARY: Record<string, unknown> = {
  "hospitality.json": hospitality,
  "aviation-yachts.json": aviationYachts,
  "residences-mobility-experiences-dining.json": residences,
  "south-florida-providers.json": southFloridaProviders,
  "south-florida-referrals.json": southFloridaReferrals,
  "markets.json": markets,
  "regulatory.json": regulatory,
  "competitors.json": competitors,
};

function readJson(file: string): unknown {
  return LIBRARY[file] ?? [];
}

export function researchRelationships(): ResearchRelationship[] {
  return (Object.keys(RESEARCH_FILES) as (keyof typeof RESEARCH_FILES)[]).flatMap((f) =>
    normalizeFile(f, readJson(f)),
  );
}

export interface MarketResearch {
  slug: string;
  name: string;
  country: string;
  region: string;
  currency: string;
  languages: string[];
  timezone: string;
  demand: string;
  affluence: string;
  seasons: string;
  events: { name: string; months: string; note?: string }[];
  airports: { code: string; name: string; role: string }[];
  hotels: string;
  aviation: string;
  yachts: string;
  mobility: string;
  acquisition_channels: string;
  anchor_targets: string[];
  regulatory: string;
  complexity: string;
  readiness: string;
  scores: Partial<Record<MarketCriterion, MarketScoreInput & { note?: string }>>;
  evidence: { claim: string; source_url: string; basis: string }[];
  verified_on: string;
}

export function marketResearch(): MarketResearch[] {
  const rows = readJson("markets.json");
  return Array.isArray(rows) ? (rows as MarketResearch[]).filter((m) => m && m.slug) : [];
}

export interface RegulatoryItem {
  id: string;
  topic: string;
  jurisdiction: string;
  requirement: string;
  applies_when: string;
  likely_applies_initially: "yes" | "no" | "depends";
  authority: string;
  source_url: string;
  intermediary_effect: string;
  remaining_obligations: string;
  cost_or_bond: string;
  questions_for_counsel: string[];
  verified_on: string;
}

export function regulatoryResearch(): RegulatoryItem[] {
  const rows = readJson("regulatory.json");
  return Array.isArray(rows) ? (rows as RegulatoryItem[]) : [];
}

export interface CompetitorResearch {
  id: string;
  company: string;
  website: string;
  model: string;
  published_pricing: { tier: string; price: string; source_url: string }[];
  service_model: string;
  segments: string;
  public_financials: string | null;
  basis: "stated" | "estimated";
  verified_on: string;
}

export function competitorResearch(): CompetitorResearch[] {
  const rows = readJson("competitors.json");
  return Array.isArray(rows) ? (rows as CompetitorResearch[]) : [];
}
