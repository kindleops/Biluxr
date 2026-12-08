import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PILLARS, PRIVATE_CAPABILITIES } from "@/content/services";
import { destinationImage } from "@/lib/design/destinations";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BANNED =
  /\b(elite|exclusive|billionaire|prestige|prestigious|luxury|luxurious|revolutionary|next-generation|ai-powered)\b/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx?|sql)$/.test(name) && !name.endsWith("database.types.ts") ? [p] : [];
  });
}

/** The single declared list of banned words (src/lib/brand/banned-words.ts) is allowed. */
function insideBannedList(lines: { line: string }[], i: number): boolean {
  for (let j = i - 1; j >= 0; j--) {
    if (lines[j]!.line.includes("copy-check: banned-list:end")) return false;
    if (lines[j]!.line.includes("copy-check: banned-list:start")) return true;
  }
  return false;
}

describe("copy system", () => {
  it("product copy never uses the banned words (docs/BRAND.md)", () => {
    const offenders = [...files(path.join(ROOT, "src")), path.join(ROOT, "supabase/seed.sql")]
      .flatMap((f) =>
        readFileSync(f, "utf8")
          .split("\n")
          .map((line, i) => ({ f, i, line }))
          .filter(({ line, i }, _, all) => BANNED.test(line) && !insideBannedList(all, i)),
      )
      .map(({ f, i, line }) => `${path.relative(ROOT, f)}:${i + 1} ${line.trim()}`);
    expect(offenders).toEqual([]);
  });
});

describe("public surfaces", () => {
  it("never name the fictional demo people", async () => {
    const { DEMO_PERSONAS } = await import("@/lib/demo/personas");
    const names = Object.values(DEMO_PERSONAS).flatMap((p) => p.name.split(" "));
    const dirs = ["src/components/home", "src/components/site", "src/app/(site)", "src/content"];
    const offenders = dirs
      .flatMap((d) => files(path.join(ROOT, d)))
      .filter((f) => {
        const text = readFileSync(f, "utf8");
        return names.some((n) => new RegExp(`\\b${n}\\b`).test(text));
      })
      .map((f) => path.relative(ROOT, f));
    expect(offenders).toEqual([]);
  });
});

describe("service availability", () => {
  it("never offers a regulated service from launch", () => {
    const caps = [...PILLARS.flatMap((p) => p.capabilities), ...PRIVATE_CAPABILITIES];
    const offenders = caps.filter((c) => c.regulated && c.availability === "launch");
    expect(offenders.map((c) => c.name)).toEqual([]);
  });

  it("says plainly that Biluxr does not operate aircraft or vessels", () => {
    for (const slug of ["aviation", "yachts"]) {
      expect(PILLARS.find((p) => p.slug === slug)?.note).toMatch(/does not (operate|own)/);
    }
  });
});

describe("destination imagery", () => {
  it("maps known markets to local photographs and nothing else", () => {
    expect(destinationImage("paris")?.src).toBe("/images/paris.jpg");
    expect(destinationImage("aspen")?.src).toBe("/images/chalet.jpg");
    expect(destinationImage("miami")).toBeNull();
    expect(destinationImage(null)).toBeNull();
  });
});
