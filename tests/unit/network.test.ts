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
} from "@/lib/domain/network";
import {
  ENGAGEMENT_STATUSES,
  PARTNERSHIP_STAGES,
  PROVIDER_DOCUMENT_KINDS,
  PROVIDER_STATUSES,
} from "@/lib/domain/types";

const MIGRATION = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261209000100_phase2_network.sql"),
  "utf8",
);

function sqlGraph(fn: string): Record<string, string[]> {
  const start = MIGRATION.indexOf(`function public.${fn}(`);
  const body = MIGRATION.slice(start, MIGRATION.indexOf("$$;", start));
  const graph: Record<string, string[]> = {};
  for (const m of body.matchAll(/when '([a-z_]+)'\s+then p_to in \(([^)]*)\)/g)) {
    graph[m[1]!] = [...m[2]!.matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!).sort();
  }
  return graph;
}

function expectParity(ts: Record<string, readonly string[]>, all: readonly string[], fn: string) {
  const sql = sqlGraph(fn);
  expect(Object.keys(sql).length, `${fn} parsed`).toBeGreaterThan(2);
  for (const s of all) expect([...(ts[s] ?? [])].sort(), `${fn}: from ${s}`).toEqual(sql[s] ?? []);
}

function sqlEnum(name: string): string[] {
  const m = MIGRATION.match(new RegExp(`create type public\\.${name} as enum \\(([^)]*)\\)`));
  return [...(m?.[1] ?? "").matchAll(/'([a-z_]+)'/g)].map((x) => x[1]!);
}

describe("network lifecycles match the database", () => {
  it("provider", () =>
    expectParity(PROVIDER_TRANSITIONS, PROVIDER_STATUSES, "provider_transition_allowed"));
  it("partnership", () =>
    expectParity(PARTNERSHIP_TRANSITIONS, PARTNERSHIP_STAGES, "partnership_transition_allowed"));
  it("engagement", () =>
    expectParity(ENGAGEMENT_TRANSITIONS, ENGAGEMENT_STATUSES, "engagement_transition_allowed"));
  it("enums", () => {
    expect(sqlEnum("partnership_stage")).toEqual([...PARTNERSHIP_STAGES]);
    expect(sqlEnum("engagement_status")).toEqual([...ENGAGEMENT_STATUSES]);
    expect(sqlEnum("provider_document_kind")).toEqual([...PROVIDER_DOCUMENT_KINDS]);
  });
  it("evidence rules", () => {
    for (const [stage, kinds] of Object.entries(STAGE_EVIDENCE)) {
      const block = MIGRATION.slice(MIGRATION.indexOf(`when '${stage}' then\n`));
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
  const base = { interactions: [], agreementReference: null, providerId: null, provider: null };
  it("explains what each stage needs", () => {
    expect(stageBlocker("contacted", base)).toMatch(/Log/);
    expect(stageBlocker("contacted", { ...base, interactions: [{ kind: "note" }] })).toMatch(/Log/);
    expect(stageBlocker("contacted", { ...base, interactions: [{ kind: "call" }] })).toBeNull();
    expect(stageBlocker("signed", base)).toMatch(/agreement reference/);
    expect(stageBlocker("onboarding", base)).toMatch(/provider record/);
    expect(
      stageBlocker("activated", {
        ...base,
        providerId: "x",
        provider: { status: "approved", testRequestStatus: "scheduled" },
      }),
    ).toMatch(/passed test request/);
  });
});
