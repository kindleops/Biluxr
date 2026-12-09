import { BiluxrMark, BiluxrWordmark } from "@/components/brand/logo";
import {
  CONCEPTS,
  CRITERIA,
  ConceptGlyph,
  averageScore,
  type SymbolConcept,
} from "@/components/brand/concepts";
import { APPLICATIONS, Plate, SizeLadder } from "@/components/studio/applications";
import { IMPLIED_B_VARIATIONS, VariationGlyph } from "@/components/brand/implied-b";
import { loadCandidates } from "@/lib/brand/candidates";
import { cn } from "@/lib/cn";

export const metadata = { title: "Identity exploration" };

function ScoreBar({ value }: { value: number }) {
  return (
    <span className="flex gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn("h-1 w-3 rounded-full", i <= value ? "bg-bone-200" : "bg-white/10")}
        />
      ))}
    </span>
  );
}

function ConceptPlate({ concept }: { concept: SymbolConcept }) {
  const avg = averageScore(concept);
  return (
    <article
      id={concept.slug}
      className={cn(
        "flex flex-col overflow-hidden rounded-[22px] bg-ink-900 shadow-[inset_0_0_0_1px_var(--line-subtle)]",
        concept.finalist && "shadow-[inset_0_0_0_1px_rgb(215_198_165/0.35)]",
      )}
    >
      <div className="relative flex aspect-[4/3] items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#1a1a1f,#060607_75%)]">
        <ConceptGlyph concept={concept} title={concept.name} className="size-[38%] text-bone-50" />
        <span className="absolute top-4 left-5 font-mono text-caption text-bone-500">
          {concept.number}
        </span>
        {concept.finalist && (
          <span className="absolute top-4 right-5 text-[0.625rem] tracking-[0.16em] text-sable-300 uppercase">
            Finalist
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-title font-light text-bone-50">{concept.name}</h3>
          <span className="font-mono text-caption text-bone-400 tabular-nums">
            {avg.toFixed(1)}
          </span>
        </div>
        <p className="mt-1 text-[0.625rem] tracking-[0.16em] text-bone-500 uppercase">
          {concept.territory}
        </p>
        <p className="mt-4 text-body-sm text-bone-300">{concept.idea}</p>
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-ink-950 p-4">
          <SizeLadder concept={concept} />
          <span className="flex items-end gap-3">
            <span className="block size-6 rounded-[6px] bg-paper-100 p-1">
              <ConceptGlyph concept={concept} className="size-full text-ink-950" />
            </span>
          </span>
        </div>
        <dl className="mt-6 grid gap-1.5">
          {CRITERIA.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-4 text-caption">
              <dt className="text-bone-500">{label}</dt>
              <dd className="flex items-center gap-2">
                <ScoreBar value={concept.scores[key]} />
                <span className="sr-only">{concept.scores[key]} of 5</span>
              </dd>
            </div>
          ))}
        </dl>
        <details className="disclosure group mt-6 border-t border-white/[0.06] pt-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="cursor-pointer list-none text-caption text-bone-400 hover:text-bone-100">
            Strengths and risks
          </summary>
          <div className="grid gap-3 pt-3 text-body-sm">
            <p className="text-bone-300">
              <span className="text-bone-500">Strengths. </span>
              {concept.strengths}
            </p>
            <p className="text-bone-300">
              <span className="text-bone-500">Risks. </span>
              {concept.risks}
            </p>
          </div>
        </details>
      </div>
    </article>
  );
}

export default function IdentityStudio() {
  const ranked = [...CONCEPTS].sort((a, b) => averageScore(b) - averageScore(a));
  const finalists = CONCEPTS.filter((c) => c.finalist);
  const { candidates, problems } = loadCandidates();
  return (
    <main id="main">
      <section className="page-gutter content-max py-20 sm:py-28">
        <p className="text-label text-bone-500">Identity exploration · twelve concepts</p>
        <h1 className="mt-6 max-w-[18ch] font-display text-display font-light tracking-[var(--tracking-editorial)] text-bone-50">
          A symbol that can stand without its name.
        </h1>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          <p className="max-w-2xl text-lede text-bone-400">
            Nine territories, twelve concepts, one grid. Each is drawn in a single colour so it can
            be engraved, embossed and reversed. Scores are the studio&apos;s design assessment, not
            research; similarity notes are preliminary and are not trademark clearance.
          </p>
          <div className="liquid-glass rounded-[22px] p-6">
            <p className="text-label text-sable-300">Three finalists · no decision recorded</p>
            <div className="mt-4 flex items-center gap-4">
              <span className="flex shrink-0 gap-2">
                {finalists.map((c) => (
                  <ConceptGlyph key={c.slug} concept={c} className="size-10 text-bone-50" />
                ))}
              </span>
              <p className="text-body text-bone-200">
                {finalists.map((c) => c.name).join(", ")} stay open. None is approved until the
                founder records a decision; Opening is not the default.
              </p>
            </div>
            <p className="mt-4 text-body-sm text-bone-400">
              Production continues to use the provisional mark{" "}
              <BiluxrMark decorative className="inline size-4 align-[-3px] text-bone-300" /> until a
              decision is recorded.
            </p>
          </div>
        </div>
      </section>

      <section className="page-gutter content-max pb-24" aria-labelledby="concepts">
        <h2 id="concepts" className="text-label text-bone-500">
          The concepts
        </h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CONCEPTS.map((c) => (
            <ConceptPlate key={c.slug} concept={c} />
          ))}
        </div>
      </section>

      <section
        className="page-gutter content-max pb-24"
        aria-labelledby="implied-b-variations"
        data-testid="implied-b-variations"
      >
        <h2 id="implied-b-variations" className="text-label text-bone-500">
          Implied B · variations
        </h2>
        <p className="mt-4 max-w-2xl text-body-sm text-bone-400">
          Each variation changes one property, so its effect can be judged alone. Shown large, at
          favicon size, and reversed.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {IMPLIED_B_VARIATIONS.map((v) => (
            <article
              key={v.slug}
              className="rounded-[22px] bg-ink-900 p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
            >
              <div className="flex items-end justify-between gap-4">
                <VariationGlyph variation={v} className="size-24 text-bone-50" />
                <span className="flex items-end gap-3">
                  <VariationGlyph variation={v} className="size-4 text-bone-200" />
                  <span className="block size-8 rounded-[8px] bg-paper-100 p-1">
                    <VariationGlyph variation={v} className="size-full text-ink-950" />
                  </span>
                </span>
              </div>
              <h3 className="mt-5 font-display text-title font-light text-bone-50">{v.name}</h3>
              <p className="mt-2 text-body-sm text-bone-400">{v.change}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="candidates"
        className="page-gutter content-max pb-24"
        aria-labelledby="candidates-title"
        data-testid="external-candidates"
      >
        <h2 id="candidates-title" className="text-label text-bone-500">
          External candidates
        </h2>
        {candidates.length === 0 ? (
          <p className="mt-4 max-w-2xl text-body-sm text-bone-400">
            No external candidates yet. To compare one (for example, a symbol drawn with Claude
            Fable), add its SVG to <code className="font-mono">design/candidates/</code> with an
            entry in <code className="font-mono">manifest.json</code>.
          </p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {candidates.map((c) => (
              <article
                key={c.file}
                className="rounded-[22px] bg-ink-900 p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div className="flex items-end justify-between gap-4">
                  {/* An SVG shown through <img> cannot run script. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.dataUrl}
                    alt={c.name}
                    className="size-24 rounded-lg bg-paper-100 p-2"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.dataUrl} alt="" className="size-4 bg-paper-100" />
                </div>
                <h3 className="mt-5 font-display text-title font-light text-bone-50">{c.name}</h3>
                <p className="mt-1 text-caption text-bone-500">
                  {c.source} · {c.submittedBy} · {c.submittedOn}
                  {c.basedOn && ` · based on ${c.basedOn}`}
                </p>
                {c.rationale && <p className="mt-2 text-body-sm text-bone-400">{c.rationale}</p>}
                <p className="mt-3 text-caption text-status-amber">For comparison · not approved</p>
              </article>
            ))}
          </div>
        )}
        {problems.length > 0 && (
          <ul className="mt-4 grid gap-1 text-caption text-status-clay">
            {problems.map((p) => (
              <li key={p.file}>
                {p.file}: {p.problem}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-paper-100 text-ink-900" aria-labelledby="small">
        <div className="page-gutter content-max py-20">
          <h2 id="small" className="text-label text-ink-700/75">
            The 16-pixel test
          </h2>
          <p className="mt-4 max-w-xl text-body text-ink-700/80">
            Every concept at true favicon size, in a browser-tab context. The symbol has to survive
            here before it earns anything else.
          </p>
          <div className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.map((c) => (
              <div
                key={c.slug}
                className="flex items-center gap-2.5 rounded-t-lg bg-white px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]"
              >
                <span className="block size-4 shrink-0">
                  <ConceptGlyph concept={c} className="size-full text-ink-950" />
                </span>
                <span className="truncate text-[11px] text-ink-700">
                  {c.number} {c.name} — Biluxr
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {finalists.map((c) => (
        <section
          key={c.slug}
          className="page-gutter content-max py-20 [box-shadow:inset_0_1px_0_0_var(--line-subtle)]"
          aria-labelledby={`finalist-${c.slug}`}
        >
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-label text-sable-300">Finalist · {c.number}</p>
              <h2
                id={`finalist-${c.slug}`}
                className="mt-4 font-display text-headline font-light text-bone-50"
              >
                {c.name}
              </h2>
            </div>
            <div className="flex items-center gap-8 text-bone-100">
              <span className="flex items-center gap-3">
                <ConceptGlyph concept={c} className="size-7" />
                <BiluxrWordmark weight="light" className="h-3.5" />
              </span>
              <span className="flex flex-col items-center gap-2">
                <ConceptGlyph concept={c} className="size-9" />
                <BiluxrWordmark weight="hairline" className="h-2.5" />
              </span>
            </div>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {APPLICATIONS.map(([label, Comp, tone]) => (
              <Plate key={label} label={label} tone={tone}>
                <Comp concept={c} />
              </Plate>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
