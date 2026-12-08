import type { CSSProperties, ReactNode } from "react";
import { BiluxrWordmark } from "@/components/brand/logo";
import { CONCEPTS, ConceptGlyph, type SymbolConcept } from "@/components/brand/concepts";

export const metadata = { title: "Card and correspondence" };

type Finish = {
  key: string;
  name: string;
  material: string;
  surface: string;
  ink: string;
  highlight: string;
  note: string;
};

const FINISHES: Finish[] = [
  {
    key: "obsidian",
    name: "Obsidian",
    material: "Stainless steel core, black PVD, bead-blasted",
    surface:
      "radial-gradient(120% 90% at 20% 0%, rgb(255 255 255 / 0.08), transparent 55%), linear-gradient(135deg, #1e1e22 0%, #0b0b0d 45%, #141417 70%, #08080a 100%)",
    ink: "#3a3a40",
    highlight: "rgb(255 255 255 / 0.16)",
    note: "Engraving cuts through the PVD to bright steel: the symbol appears as a line of light.",
  },
  {
    key: "titanium",
    name: "Brushed titanium",
    material: "Grade 2 titanium, linear brush, clear anodised",
    surface:
      "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.04) 0 1px, transparent 1px 3px), linear-gradient(135deg, #8d8c88 0%, #cfcdc7 24%, #8f8d88 48%, #bdbbb5 70%, #7c7b77 100%)",
    ink: "#55544f",
    highlight: "rgb(255 255 255 / 0.55)",
    note: "Laser-etched, then hand-polished at the edge. Warmer and lighter than steel in the hand.",
  },
  {
    key: "ivory",
    name: "Ivory ceramic (Private)",
    material: "Zirconia ceramic over a titanium core",
    surface:
      "radial-gradient(120% 90% at 20% 0%, rgb(255 255 255 / 0.7), transparent 60%), linear-gradient(135deg, #f4efe6 0%, #e6dfd2 60%, #d9d1c2 100%)",
    ink: "#a39b8c",
    highlight: "rgb(255 255 255 / 0.9)",
    note: "Exploratory, for Biluxr Private. Engraving filled with a single warm grey; no colour.",
  },
];

function Card({
  finish,
  concept,
  side,
}: {
  finish: Finish;
  concept: SymbolConcept;
  side: "front" | "back";
}) {
  const engrave: CSSProperties = {
    color: finish.ink,
    filter: `drop-shadow(0 1px 0 ${finish.highlight})`,
  };
  return (
    <div
      className="relative aspect-[1.586] w-full overflow-hidden rounded-[6%/9.5%] p-[7%] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.95),inset_0_1px_0_rgb(255_255_255/0.18),inset_0_-1px_0_rgb(0_0_0/0.4)]"
      style={{ backgroundImage: finish.surface }}
    >
      {side === "front" ? (
        <>
          <span style={engrave} className="absolute top-[12%] right-[7%] block w-[17%]">
            <ConceptGlyph concept={concept} className="w-full" />
          </span>
          <span style={engrave} className="absolute bottom-[13%] left-[7%] block">
            <BiluxrWordmark weight="regular" className="h-3 w-auto" title="Biluxr" />
          </span>
          <span
            style={engrave}
            className="absolute right-[7%] bottom-[12%] font-mono text-[10px] tracking-[0.28em]"
          >
            № 0007
          </span>
        </>
      ) : (
        <>
          <span
            style={engrave}
            className="absolute top-[13%] left-[7%] font-display text-[15px] tracking-[0.02em]"
          >
            Your name
          </span>
          <span
            style={engrave}
            className="absolute top-[27%] left-[7%] text-[7px] tracking-[0.24em] uppercase"
          >
            Founding member · Since 2026
          </span>
          <span
            style={engrave}
            className="absolute bottom-[13%] left-[7%] max-w-[62%] text-[6.5px] leading-snug"
          >
            This card identifies a Biluxr member. It is not a payment card and carries no account
            number. If found, it is of no use to anyone else — please return it to Biluxr.
          </span>
          <span
            style={engrave}
            className="absolute right-[7%] bottom-[13%] flex size-[13%] items-center justify-center rounded-[4px] shadow-[inset_0_0_0_1px_currentColor]"
          >
            <span className="block size-[55%] rounded-[2px] bg-[repeating-linear-gradient(90deg,currentColor_0_1px,transparent_1px_3px)] opacity-70" />
          </span>
        </>
      )}
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section
      aria-labelledby={id}
      className="page-gutter content-max py-20 [box-shadow:inset_0_1px_0_0_var(--line-subtle)]"
    >
      <h2 id={id} className="text-label text-bone-500">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function CardStudio() {
  const concept = CONCEPTS.find((c) => c.slug === "opening")!;
  return (
    <main id="main">
      <section className="page-gutter content-max py-20 sm:py-28">
        <p className="text-label text-bone-500">The Biluxr card</p>
        <h1 className="mt-6 max-w-[16ch] font-display text-display font-light tracking-[var(--tracking-editorial)] text-bone-50">
          Numbered. Personal. <em className="text-bone-400">Yours.</em>
        </h1>
        <p className="mt-8 max-w-2xl text-lede text-bone-400">
          A membership credential in metal — never a payment card. Minimal identification: the
          symbol and number on the face, the name on the reverse, nothing a stranger could use.
          Shown here with the lead symbol concept; production remains on the provisional mark until
          the identity is decided.
        </p>
      </section>

      <Section id="finishes" title="Finishes">
        <div className="mt-10 grid gap-12 lg:grid-cols-3">
          {FINISHES.map((f) => (
            <article key={f.key}>
              <div className="grid gap-4">
                <Card finish={f} concept={concept} side="front" />
                <Card finish={f} concept={concept} side="back" />
              </div>
              <h3 className="mt-6 font-display text-title font-light text-bone-50">{f.name}</h3>
              <p className="mt-1 text-caption text-bone-500">{f.material}</p>
              <p className="mt-3 text-body-sm text-bone-400">{f.note}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section id="engraving" title="Engraving and edge">
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_40%_30%,#202024,#060607_75%)]">
            <span
              className="block w-[46%] text-[#2c2c31]"
              style={{
                filter:
                  "drop-shadow(0 1.5px 0 rgb(255 255 255 / 0.22)) drop-shadow(0 -1px 0 rgb(0 0 0 / 0.8))",
              }}
            >
              <ConceptGlyph concept={concept} className="w-full" />
            </span>
            <p className="absolute bottom-5 left-6 text-caption text-bone-500">
              Symbol at 8×. Engraving depth 0.08 mm, single pass, no fill.
            </p>
          </div>
          <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[22px] bg-ink-900">
            <div className="h-[18%] w-[80%] rounded-full bg-[linear-gradient(180deg,#d9d7d1,#7f7e79_45%,#3c3b38_55%,#a9a7a1)] shadow-[0_20px_40px_-20px_rgb(0_0_0/0.9)]" />
            <p className="absolute bottom-5 left-6 max-w-sm text-caption text-bone-500">
              Edge: 0.8 mm, radiused and hand-polished. The only bright surface on an obsidian card.
            </p>
          </div>
        </div>
      </Section>

      <Section id="presentation" title="Private presentation">
        <div className="mt-10 grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[#cfc7b8]">
            {/* Lid, set aside */}
            <div className="absolute top-[8%] right-[6%] h-[40%] w-[40%] rotate-[8deg] rounded-[6px] bg-[linear-gradient(160deg,#18181b,#0a0a0b)] shadow-[0_30px_40px_-20px_rgb(40_30_10/0.7)]">
              <span className="absolute inset-0 flex items-center justify-center text-[#232327] [filter:drop-shadow(0_1px_0_rgb(255_255_255/0.14))]">
                <ConceptGlyph concept={concept} className="w-[22%]" />
              </span>
            </div>
            {/* Base */}
            <div className="absolute bottom-[8%] left-[6%] h-[64%] w-[62%] rotate-[-3deg] rounded-[6px] bg-[#0d0d0f] p-[3.5%] shadow-[0_40px_50px_-24px_rgb(40_30_10/0.75)]">
              <div className="relative size-full rounded-[3px] bg-[repeating-linear-gradient(45deg,#ece6da_0_2px,#e5dfd2_2px_4px)]">
                {/* Letter */}
                <div className="absolute top-[7%] left-[6%] h-[86%] w-[44%] bg-[#f8f5ee] p-[6%] shadow-[0_6px_10px_-6px_rgb(40_30_10/0.5)]">
                  <p className="font-display text-[11px] text-ink-900 italic">Welcome.</p>
                  <div className="mt-3 grid gap-1.5">
                    {[92, 80, 88, 70, 84, 40].map((w) => (
                      <span
                        key={w}
                        className="block h-[2px] bg-ink-900/15"
                        style={{ width: `${w}%` }}
                      />
                    ))}
                  </div>
                  <p className="absolute bottom-[8%] left-[12%] font-display text-[9px] text-ink-700 italic">
                    — your relationship lead
                  </p>
                </div>
                {/* Card recess */}
                <div className="absolute top-[22%] right-[6%] w-[42%] rounded-[6%/9%] bg-[#d8d1c2] p-[2%] shadow-[inset_0_2px_6px_rgb(40_30_10/0.35)]">
                  <Card finish={FINISHES[0]!} concept={concept} side="front" />
                </div>
              </div>
            </div>
          </div>
          <ol className="grid gap-6">
            {[
              [
                "An uncoated sleeve",
                "No printing — the symbol blind-debossed, nothing else. It could be from anyone; it is from us.",
              ],
              [
                "The lid lifts slowly",
                "A close-tolerance rigid box: the lid settles off on its own cushion of air.",
              ],
              [
                "A letter first",
                "Handwritten by the member's relationship lead. The card waits beneath it.",
              ],
              [
                "The card, held in linen",
                "Activation is completed in the app, never with a code printed on the card or the letter.",
              ],
              [
                "Nothing to throw away",
                "No plastic, no inserts, no marketing. The box is made to be kept.",
              ],
            ].map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[2rem_1fr] gap-4">
                <span className="font-mono text-caption text-bone-500">0{i + 1}</span>
                <div>
                  <h3 className="font-display text-title font-light text-bone-50">{t}</h3>
                  <p className="mt-1 text-body-sm text-bone-400">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Section>
    </main>
  );
}
