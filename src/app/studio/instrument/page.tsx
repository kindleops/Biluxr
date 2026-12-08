import { CONCEPTS, ConceptGlyph } from "@/components/brand/concepts";
import { InstrumentGlyph } from "@/components/instrument/glyph";
import { Instrument } from "@/components/instrument/instrument";
import { INSTRUMENT, INSTRUMENT_STATES } from "@/components/instrument/states";
import { InstrumentLab } from "@/components/studio/instrument-lab";

export const metadata = { title: "The Instrument" };

export default function InstrumentStudio() {
  const opening = CONCEPTS.find((c) => c.slug === "opening")!;
  return (
    <main id="main">
      <section className="page-gutter content-max py-20 sm:py-28">
        <p className="text-label text-bone-500">The Instrument</p>
        <h1 className="mt-6 max-w-[18ch] font-display text-display font-light tracking-[var(--tracking-editorial)] text-bone-50">
          A precise object with one moving part.
        </h1>
        <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <p className="max-w-2xl text-lede text-bone-400">
            An obsidian disc in a machined titanium bezel. Its leaf is the door of the Opening
            symbol: closed against its jamb at rest, open when the work is done. Between those two
            positions the light inside says what is happening — and only what is happening. No
            sphere, no particles, no violet.
          </p>
          <div className="flex items-center gap-6 rounded-[22px] bg-ink-900 p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
            <ConceptGlyph concept={opening} className="size-14 shrink-0 text-bone-100" />
            <span className="text-bone-500">→</span>
            <InstrumentGlyph state="complete" className="size-16 shrink-0" />
            <p className="text-body-sm text-bone-400">
              The symbol is the Instrument at rest in its final position: walls, an open leaf, the
              arc it swept.
            </p>
          </div>
        </div>
      </section>

      <section className="page-gutter content-max pb-24" aria-labelledby="bench">
        <h2 id="bench" className="text-label text-bone-500">
          Live bench
        </h2>
        <div className="mt-8">
          <InstrumentLab />
        </div>
      </section>

      <section
        className="page-gutter content-max py-20 [box-shadow:inset_0_1px_0_0_var(--line-subtle)]"
        aria-labelledby="states"
      >
        <h2 id="states" className="text-label text-bone-500">
          The seven states
        </h2>
        <ol className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {INSTRUMENT_STATES.map((s, i) => (
            <li key={s}>
              <Instrument state={s} className="w-full max-w-[16rem]" />
              <p className="mt-4 font-mono text-caption text-bone-500">0{i + 1}</p>
              <h3 className="mt-1 font-display text-title font-light text-bone-50">
                {INSTRUMENT[s].label}
              </h3>
              <p className="mt-2 max-w-xs text-body-sm text-bone-400">{INSTRUMENT[s].meaning}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-paper-100 text-ink-900" aria-labelledby="glyphs">
        <div className="page-gutter content-max py-20">
          <h2 id="glyphs" className="text-label text-ink-700/75">
            Lightweight glyph
          </h2>
          <p className="mt-4 max-w-xl text-body text-ink-700/80">
            The same object in SVG for lists, phones without WebGL, legends and the first paint.
            Transitions are CSS only and disappear under reduced motion.
          </p>
          <div className="mt-10 flex flex-wrap items-end gap-8">
            {INSTRUMENT_STATES.map((s) => (
              <span key={s} className="flex flex-col items-center gap-3">
                <InstrumentGlyph state={s} className="size-20" />
                <span className="text-caption text-ink-700">{INSTRUMENT[s].label}</span>
              </span>
            ))}
          </div>
          <div className="mt-10 flex items-end gap-6">
            {[64, 40, 24, 16].map((px) => (
              <span key={px} style={{ width: px, height: px }} className="block">
                <InstrumentGlyph state="understanding" className="size-full" />
              </span>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
