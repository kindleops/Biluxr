import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AGENT_TOOLS } from "@/lib/agents/tools";

// The latest migration that defines agent_tool_level is the one in force.
const migrations = path.resolve(__dirname, "../../supabase/migrations");
const sql = readdirSync(migrations)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => readFileSync(path.join(migrations, f), "utf8"))
  .filter((text) => text.includes("function public.agent_tool_level"))
  .at(-1)!;

describe("agent tool registry", () => {
  it("matches public.agent_tool_level exactly", () => {
    const fn = sql.slice(sql.indexOf("function public.agent_tool_level"), sql.indexOf("end\n$$;"));
    const pairs = [...fn.matchAll(/when '([^']+)' then '([^']+)'/g)].map((m) => [m[1], m[2]]);
    expect(pairs.sort()).toEqual(AGENT_TOOLS.map((t) => [t.name, t.level]).sort());
  });

  it("offers no tool that touches members, contacts or money", () => {
    for (const t of AGENT_TOOLS) {
      expect(t.name).not.toMatch(/member|contact|payment|card|finance/i);
      expect(["read", "propose"]).toContain(t.level);
    }
  });
});
