import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ENGAGEMENT_TRANSITIONS,
  PARTNERSHIP_TRANSITIONS,
  PROVIDER_TRANSITIONS,
  STAGE_EVIDENCE,
  documentExpiry,
  stageBlocker,
  vettingGaps,
  type StageContext,
} from "@/lib/domain/network";
import {
  ENGAGEMENT_STATUSES,
  PARTNERSHIP_STAGES,
  PROVIDER_DOCUMENT_KINDS,
  PROVIDER_STATUSES,
} from "@/lib/domain/types";

const read = (f: string) =>
  readFileSync(path.join(process.cwd(), "supabase/migrations", f), "utf8");
const NETWORK = read("20261209000100_phase2_network.sql");
const COMMERCIAL = read("20261210000100_phase3_commercial.sql");
const MIGRATION = NETWORK;

function sqlGraph(fn: string, source = MIGRATION): Record<string, string[]> {
  const start = source.indexOf(`function public.${fn}(`);
  const body = source.slice(start, source.indexOf("$$;", start));
  const graph: Record<string, string[]> = {};
  for (const m of body.matchAll(/when '([a-z_]+)'\s+then p_to in \(([^)]*)\)/g)) {
    graph[m[1]!] = [...m[2]!.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!).sort();
  }
  return graph;
}

function expectParity(
  ts: Record<string, readonly string[]>,
  all: readonly string[],
  fn: string,
  source = MIGRATION,
) {
  const sql = sqlGraph(fn, source);
  expect(Object.keys(sql).length, `${fn} parsed`).toBeGreaterThan(2);
  for (const s of all) expect([...(ts[s] ?? [])].sort(), `${fn}: from ${s}`).toEqual(sql[s] ?? []);
}

function sqlEnum(name: string, source = MIGRATION): string[] {
  const m = source.match(new RegExp(`create type public\\.${name} as enum \\(([^)]*)\\)`));
  return [...(m?.[1] ?? "").matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!);
}

describe("network lifecycles match the database", () => {
  it("provider", () =>
    expectParity(PROVIDER_TRANSITIONS, PROVIDER_STATUSES, "provider_transition_allowed"));
  it("partnership", () =>
    expectParity(
      PARTNERSHIP_TRANSITIONS,
      PARTNERSHIP_STAGES,
      "relationship_transition_allowed",
      COMMERCIAL,
    ));
  it("engagement", () =>
    expectParity(ENGAGEMENT_TRANSITIONS, ENGAGEMENT_STATUSES, "engagement_transition_allowed"));
  it("enums", () => {
    expect(sqlEnum("relationship_stage", COMMERCIAL)).toEqual([...PARTNERSHIP_STAGES]);
    expect(sqlEnum("engagement_status")).toEqual([...ENGAGEMENT_STATUSES]);
    expect(sqlEnum("provider_document_kind")).toEqual([...PROVIDER_DOCUMENT_KINDS]);
  });
  it("evidence rules", () => {
    for (const [stage, kinds] of Object.entries(STAGE_EVIDENCE)) {
      const trigger = COMMERCIAL.slice(
        COMMERCIAL.indexOf("function public.partnership_prospects_before_update()"),
      );
      const block = trigger.slice(trigger.indexOf(`when '${stage}' then\n`));
      const arr = block.match(/array\[([^\]]*)\]/)?.[1] ?? "";
      expect([...arr.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]).sort(), stage).toEqual(
        [...kinds!].sort(),
      );
    }
  });
});

describe("vetting", () => {
  const req = [
    { categorySlug: "aviation", documentKind: "insurance" as const, note: null },
    { categorySlug: "aviation", documentKind: "operating_certificate" as const, note: null },
    { categorySlug: "ground", documentKind: "license" as const, note: null },
  ];
  it("counts only verified, unexpired documents for the provider's category", () => {
    expect(
      vettingGaps(
        "aviation",
        req,
        [
          { kind: "insurance", status: "verified", expiresOn: "2020-01-01" },
          { kind: "operating_certificate", status: "pending", expiresOn: null },
        ],
        "2026-12-08",
      ),
    ).toEqual(["insurance", "operating_certificate"]);
    expect(
      vettingGaps(
        "aviation",
        req,
        [
          { kind: "insurance", status: "verified", expiresOn: "2027-01-01" },
          { kind: "operating_certificate", status: "verified", expiresOn: null },
        ],
        "2026-12-08",
      ),
    ).toEqual([]);
  });
  it("flags expiry within sixty days", () => {
    const today = new Date("2026-12-08T00:00:00Z");
    expect(documentExpiry({ expiresOn: "2026-12-01", status: "verified" }, today)).toBe("expired");
    expect(documentExpiry({ expiresOn: "2027-01-15", status: "verified" }, today)).toBe("expiring");
    expect(documentExpiry({ expiresOn: "2028-01-01", status: "verified" }, today)).toBe("current");
  });
});

describe("evidence before claims", () => {
  const base: StageContext = {
    kind: "supplier",
    tier: null,
    division: null,
    recommendedPathway: null,
    scoreCount: 0,
    evidenceCount: 0,
    interactions: [],
    hasApprovedMessage: false,
    hasProposedTerms: false,
    hasSignedAgreement: false,
    providerId: null,
    provider: null,
  };
  it("explains what each stage needs", () => {
    expect(stageBlocker("researched", base)).toMatch(/evidence/);
    expect(stageBlocker("researched", { ...base, evidenceCount: 1 })).toBeNull();
    expect(
      stageBlocker("qualified", { ...base, tier: "preferred", division: "hospitality" }),
    ).toMatch(/seven scores/);
    expect(stageBlocker("outreach_prepared", base)).toMatch(/Approve an outreach message/);
    expect(stageBlocker("contacted", base)).toMatch(/Log/);
    expect(stageBlocker("contacted", { ...base, interactions: [{ kind: "note" }] })).toMatch(/Log/);
    expect(stageBlocker("contacted", { ...base, interactions: [{ kind: "call" }] })).toBeNull();
    expect(stageBlocker("negotiation", base)).toMatch(/proposed terms/);
    expect(stageBlocker("vetting", base)).toMatch(/provider record/);
    expect(stageBlocker("agreement", base)).toMatch(/signed, current agreement/);
    expect(
      stageBlocker("active", {
        ...base,
        hasSignedAgreement: true,
        providerId: "x",
        provider: { status: "approved", testRequestStatus: "scheduled" },
      }),
    ).toMatch(/passed test request/);
    expect(
      stageBlocker("active", { ...base, kind: "referral", hasSignedAgreement: true }),
    ).toBeNull();
  });
});
