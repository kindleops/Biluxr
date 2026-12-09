import "server-only";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

/**
 * External symbol candidates (for example, ones drawn with Claude Fable or by
 * an outside designer), dropped into `design/candidates/` with an entry in
 * its manifest.json. The studio shows them beside the finalists for
 * comparison only. A candidate is never approved here; a decision is recorded
 * in docs/BRAND-IDENTITY.md.
 *
 * Files are shown through <img> (an SVG loaded that way cannot run script),
 * must be SVG, and are size-limited.
 */

export const CANDIDATE_DIR = path.join(process.cwd(), "design", "candidates");
const MAX_BYTES = 200_000;

const entrySchema = z.object({
  file: z.string().regex(/^[a-z0-9][a-z0-9-]*\.svg$/),
  name: z.string().min(1).max(80),
  source: z.string().min(1).max(120),
  submittedBy: z.string().min(1).max(80),
  submittedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rationale: z.string().max(600).optional(),
  basedOn: z.enum(["opening", "keystone", "implied-b", "new"]).optional(),
});
const manifestSchema = z.object({ candidates: z.array(entrySchema) });

export type Candidate = z.infer<typeof entrySchema> & { dataUrl: string };
export type CandidateProblem = { file: string; problem: string };

export function loadCandidates(dir = CANDIDATE_DIR): {
  candidates: Candidate[];
  problems: CandidateProblem[];
} {
  const manifestPath = path.join(dir, "manifest.json");
  if (!existsSync(manifestPath)) return { candidates: [], problems: [] };
  let parsed: z.infer<typeof manifestSchema>;
  try {
    parsed = manifestSchema.parse(JSON.parse(readFileSync(manifestPath, "utf8")));
  } catch (error) {
    return {
      candidates: [],
      problems: [
        {
          file: "manifest.json",
          problem: error instanceof Error ? error.message.slice(0, 200) : "unreadable",
        },
      ],
    };
  }
  const candidates: Candidate[] = [];
  const problems: CandidateProblem[] = [];
  for (const entry of parsed.candidates) {
    const file = path.join(dir, entry.file);
    if (!existsSync(file)) {
      problems.push({ file: entry.file, problem: "listed in the manifest but missing" });
      continue;
    }
    if (statSync(file).size > MAX_BYTES) {
      problems.push({ file: entry.file, problem: "larger than 200 KB" });
      continue;
    }
    const svg = readFileSync(file, "utf8");
    if (!/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(svg)) {
      problems.push({ file: entry.file, problem: "not an SVG document" });
      continue;
    }
    candidates.push({
      ...entry,
      dataUrl: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`,
    });
  }
  return { candidates, problems };
}
