import "server-only";
import { researchRelationships } from "@/lib/research/catalog";
import type { DemoStore } from "./fixtures";

/**
 * Adds the real research library (research/*.json) to the demo store as
 * prospects at "discovered" or "researched" — never further. Research is
 * public, cited information about organizations; it is not a relationship.
 * Records already present (same research_ref) are left alone.
 */
export function hydrateResearch(s: DemoStore): void {
  const known = new Set(s.prospects.map((p) => p.researchRef).filter(Boolean));
  const miami = s.markets.find((m) => m.slug === "miami")?.id ?? null;
  const created = new Date(Date.now() - 1000 * 60 * 60 * 24 * 7).toISOString();
  for (const r of researchRelationships()) {
    if (known.has(r.ref)) continue;
    const id = crypto.randomUUID();
    const stage = r.evidence.length > 0 ? "researched" : "discovered";
    s.prospects.push({
      id,
      organization: r.organization,
      categorySlug: null,
      marketId: r.marketSlug === "miami" ? miami : null,
      stage,
      ownerId: null,
      priority: r.priority,
      source: `Research library — ${r.file}`,
      website: r.website,
      contactName: null,
      contactRole: null,
      contactEmail: null,
      contactPhone: null,
      valueHypothesis: r.valueHypothesis,
      nextStep: null,
      nextStepDue: null,
      providerId: null,
      agreementReference: null,
      signedAt: null,
      activatedAt: null,
      declinedReason: null,
      pausedReason: null,
      kind: r.kind,
      tier: r.tier,
      division: r.division,
      coverage: r.coverage,
      recommendedPathway: r.recommendedPathway,
      pursueAt: r.pursueAt,
      scores: r.scores,
      inactiveReason: null,
      terminatedReason: null,
      researchRef: r.ref,
      createdAt: created,
      updatedAt: created,
    });
    s.partnershipEvents.push({
      id: s.partnershipEvents.length + 1,
      prospectId: id,
      fromStage: null,
      toStage: stage,
      actorId: null,
      createdAt: created,
    });
    for (const e of r.evidence) {
      s.evidence.push({ id: crypto.randomUUID(), prospectId: id, ...e, createdAt: created });
    }
    if (r.program) s.programs.push({ prospectId: id, ...r.program });
  }
}
