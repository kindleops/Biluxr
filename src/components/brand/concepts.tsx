import { useId, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Biluxr symbol exploration — twelve concepts drawn on one 48-unit grid so they
 * can be compared fairly at every size. Every concept is a single colour
 * (`currentColor`), so each one can be engraved, embossed, printed in one ink
 * and reversed out of black.
 *
 * Scores are the studio's design assessment (1–5), not research data. They
 * exist to make the conversation concrete; the decision is a human one.
 * Nothing here has been searched against trademark registers — see
 * docs/BRAND-IDENTITY.md for the preliminary similarity notes.
 */

export const CRITERIA = [
  ["originality", "Originality"],
  ["recognizability", "Recognizability"],
  ["authority", "Visual authority"],
  ["silhouette", "Silhouette"],
  ["smallSize", "Small-size legibility"],
  ["monochrome", "One-colour reproduction"],
  ["engraving", "Engraving"],
  ["embossing", "Embossing"],
  ["appIcon", "App icon"],
  ["wordmark", "With the wordmark"],
  ["flexibility", "Long-term flexibility"],
] as const;

export type Criterion = (typeof CRITERIA)[number][0];
export type Score = 1 | 2 | 3 | 4 | 5;

export interface SymbolConcept {
  slug: string;
  number: string;
  name: string;
  territory: string;
  idea: string;
  strengths: string;
  risks: string;
  scores: Record<Criterion, Score>;
  finalist: boolean;
  /** Draws the symbol inside a 48 × 48 viewBox. */
  draw: (ids: { mask: string }) => ReactNode;
}

/* Geometry helpers ------------------------------------------------------- */

const r2 = (n: number) => Math.round(n * 100) / 100;
function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [r2(cx + r * Math.cos(a)), r2(cy - r * Math.sin(a))];
}
const pt = ([x, y]: [number, number]) => `${x} ${y}`;

function ringSegment(cx: number, cy: number, R: number, r: number, from: number, to: number) {
  // `from` > `to` in degrees, drawn clockwise along the outer edge.
  return [
    `M${pt(polar(cx, cy, R, from))}`,
    `A${R} ${R} 0 0 1 ${pt(polar(cx, cy, R, to))}`,
    `L${pt(polar(cx, cy, r, to))}`,
    `A${r} ${r} 0 0 0 ${pt(polar(cx, cy, r, from))}`,
    "Z",
  ].join(" ");
}

function keystonePath(cx: number, cy: number, R: number, r: number) {
  const [ilx, ily] = polar(cx, cy, r, 98.5);
  const [irx, iry] = polar(cx, cy, r, 81.5);
  // Radial sides extended to a level top just above the arch.
  const top = cy - R - 3.2;
  const sideX = (deg: number) =>
    r2(cx + (cy - top) * (Math.cos((deg * Math.PI) / 180) / Math.sin((deg * Math.PI) / 180)));
  return `M${ilx} ${ily} L${sideX(98.5)} ${r2(top)} L${sideX(81.5)} ${r2(top)} L${irx} ${iry} A${r} ${r} 0 0 0 ${ilx} ${ily} Z`;
}

/* The concepts ------------------------------------------------------------ */

export const CONCEPTS: SymbolConcept[] = [
  {
    slug: "opening",
    number: "01",
    name: "Opening",
    territory: "Abstract representation of access",
    idea: "The architect's notation for a door: two walls, a leaf, and the arc it sweeps. Biluxr's whole proposition — the door opens — written in the oldest drawing language there is.",
    strengths:
      "Unclaimed in the category, instantly legible once seen, and it gives The Instrument a native motion (the sweep). Reads as drawn, not decorated.",
    risks:
      "The swing arc is a hairline; below 20 px it needs the heavier small-size cut. Architects will recognise it first — a strength, but it must be owned through consistent use.",
    scores: {
      originality: 5,
      recognizability: 4,
      authority: 4,
      silhouette: 4,
      smallSize: 3,
      monochrome: 5,
      engraving: 5,
      embossing: 4,
      appIcon: 4,
      wordmark: 5,
      flexibility: 5,
    },
    finalist: true,
    draw: () => (
      <>
        <path d="M5 35H14 M34 35H43" stroke="currentColor" strokeWidth={4.2} fill="none" />
        <path d="M14 37.1V13" stroke="currentColor" strokeWidth={4.2} fill="none" />
        <path d="M14 13A22 22 0 0 1 36 35" stroke="currentColor" strokeWidth={1.7} fill="none" />
      </>
    ),
  },
  {
    slug: "keystone",
    number: "02",
    name: "Keystone",
    territory: "Architectural geometry",
    idea: "The stone at the crown of an arch that holds every other stone in place. One relationship that carries the whole structure of a life.",
    strengths:
      "Monumental, calm, deeply engraveable. The silhouette survives at favicon size and in blind emboss. Works as architectural signage without translation.",
    risks:
      "Arches are familiar in hospitality and real estate; the keystone detail must stay crisp to avoid reading as a generic arch.",
    scores: {
      originality: 4,
      recognizability: 4,
      authority: 5,
      silhouette: 5,
      smallSize: 4,
      monochrome: 5,
      engraving: 5,
      embossing: 5,
      appIcon: 4,
      wordmark: 4,
      flexibility: 4,
    },
    finalist: true,
    draw: () => (
      <g fill="currentColor">
        <path d={ringSegment(24, 37, 19.5, 10.5, 180, 101.5)} />
        <path d={ringSegment(24, 37, 19.5, 10.5, 78.5, 0)} />
        <path d={keystonePath(24, 37, 19.5, 10.5)} />
      </g>
    ),
  },
  {
    slug: "enfilade",
    number: "03",
    name: "Enfilade",
    territory: "Architectural geometry",
    idea: "A suite of doorways seen in a line, each opening onto the next — the way one arrangement leads quietly into another.",
    strengths: "Elegant on stationery and signage; a natural pattern for wayfinding.",
    risks:
      "Three nested outlines close up below 24 px, and nested arches are common in hospitality marks. Better as a secondary graphic than a primary symbol.",
    scores: {
      originality: 3,
      recognizability: 3,
      authority: 3,
      silhouette: 3,
      smallSize: 2,
      monochrome: 4,
      engraving: 4,
      embossing: 3,
      appIcon: 3,
      wordmark: 3,
      flexibility: 4,
    },
    finalist: false,
    draw: () => (
      <g fill="none" stroke="currentColor" strokeWidth={2.6}>
        <path d="M6 44V21A18 18 0 0 1 42 21V44" />
        <path d="M13 44V27A11 11 0 0 1 35 27V44" />
        <path d="M19.5 44V33A4.5 4.5 0 0 1 28.5 33V44" />
      </g>
    ),
  },
  {
    slug: "ajar",
    number: "04",
    name: "Ajar",
    territory: "Negative-space composition",
    idea: "A dark monolith with a sliver of light down one side: a door left ajar for you.",
    strengths:
      "Silent and confident. Exceptional on obsidian and in metal; light becomes the material.",
    risks:
      "Read as a door only with the slit's taper; at small sizes it can look like a split rectangle. Risks resembling a battery or document icon in UI contexts.",
    scores: {
      originality: 4,
      recognizability: 3,
      authority: 4,
      silhouette: 3,
      smallSize: 3,
      monochrome: 4,
      engraving: 4,
      embossing: 4,
      appIcon: 4,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M11 4H37A2 2 0 0 1 39 6V42A2 2 0 0 1 37 44H11A2 2 0 0 1 9 42V6A2 2 0 0 1 11 4Z M28.6 4H30.4L32.6 44H28.6Z"
      />
    ),
  },
  {
    slug: "implied-b",
    number: "05",
    name: "Implied B",
    territory: "Proprietary monogram · negative space",
    idea: "Two bowls of a B with no stem. The spine is the space between them — the part Biluxr carries so the member does not have to.",
    strengths:
      "A monogram that is not a letter in a circle. Tall, poised, unmistakably B once named; strong on the card and as an app icon.",
    risks:
      "Two stacked half-discs exist in other identities; proportions must stay exactly as drawn. Narrow silhouette needs generous clear space.",
    scores: {
      originality: 4,
      recognizability: 4,
      authority: 4,
      silhouette: 4,
      smallSize: 4,
      monochrome: 5,
      engraving: 5,
      embossing: 5,
      appIcon: 4,
      wordmark: 5,
      flexibility: 4,
    },
    finalist: true,
    draw: () => (
      <g fill="currentColor">
        <path d="M19 3.5A9.25 9.25 0 0 1 19 22Z" />
        <path d="M19 23.6A10.2 10.2 0 0 1 19 44Z" />
      </g>
    ),
  },
  {
    slug: "chamfer",
    number: "06",
    name: "Chamfer",
    territory: "Precision-machined geometry",
    idea: "A B cut from a single block, every curve replaced by a 45° chamfer — the way a machinist would make it.",
    strengths: "Engineered, durable, superb as luggage hardware and engraved metal.",
    risks:
      "Machined letterforms skew industrial or automotive; less warmth than the brand's voice. Close to tech and sportswear vocabularies.",
    scores: {
      originality: 3,
      recognizability: 4,
      authority: 4,
      silhouette: 4,
      smallSize: 5,
      monochrome: 5,
      engraving: 5,
      embossing: 4,
      appIcon: 4,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 4H28L33.5 9.5V17L29.5 21.5L35.5 27V38.5L30 44H12Z M18.5 10.5V17.5H26.5V10.5Z M18.5 27V37.5H28.5V27Z"
      />
    ),
  },
  {
    slug: "link",
    number: "07",
    name: "Link",
    territory: "Interlocking forms",
    idea: "Two squares that pass through one another — the member and Biluxr, bound without either losing its shape.",
    strengths: "Clear story of partnership; the over-under detail rewards close reading.",
    risks:
      "Interlocking shapes are a crowded territory (rings, chains, links). The over-under cuts disappear below 24 px.",
    scores: {
      originality: 2,
      recognizability: 3,
      authority: 3,
      silhouette: 3,
      smallSize: 2,
      monochrome: 4,
      engraving: 3,
      embossing: 3,
      appIcon: 3,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: ({ mask }) => (
      <>
        <defs>
          <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
            <rect width="48" height="48" fill="white" />
            <rect x="26.6" y="14.2" width="6.8" height="7.6" fill="black" />
          </mask>
          <mask id={`${mask}-b`} maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="48">
            <rect width="48" height="48" fill="white" />
            <rect x="14.2" y="26.6" width="7.6" height="6.8" fill="black" />
          </mask>
        </defs>
        <g fill="none" stroke="currentColor" strokeWidth={4.4}>
          <rect x="6.5" y="6.5" width="23" height="23" mask={`url(#${mask}-b)`} />
          <rect x="18.5" y="18.5" width="23" height="23" mask={`url(#${mask})`} />
        </g>
      </>
    ),
  },
  {
    slug: "tangent",
    number: "08",
    name: "Tangent",
    territory: "Convergence",
    idea: "A small world resting inside a larger one, touching at exactly one point: where your life meets ours.",
    strengths: "Poetic, instantly drawable, strong as a pattern of points across markets.",
    risks:
      "Circle-based — close to the generic circular marks the brief warns against, and to planetary iconography.",
    scores: {
      originality: 2,
      recognizability: 3,
      authority: 3,
      silhouette: 3,
      smallSize: 4,
      monochrome: 4,
      engraving: 4,
      embossing: 3,
      appIcon: 3,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <>
        <circle cx="24" cy="24" r="18.4" fill="none" stroke="currentColor" strokeWidth={3.2} />
        <circle cx="24" cy="33.1" r="7.6" fill="currentColor" />
      </>
    ),
  },
  {
    slug: "confluence",
    number: "09",
    name: "Confluence",
    territory: "Convergence",
    idea: "Two paths that bend toward each other and continue as one.",
    strengths: "Fluid and warm; the motion suits The Instrument.",
    risks:
      "Reads as a Y, a tulip or a tuning fork depending on the viewer. Too many prior associations to own.",
    scores: {
      originality: 2,
      recognizability: 2,
      authority: 2,
      silhouette: 3,
      smallSize: 3,
      monochrome: 4,
      engraving: 3,
      embossing: 3,
      appIcon: 2,
      wordmark: 2,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <g fill="none" stroke="currentColor" strokeWidth={4}>
        <path d="M10 4.5C10 21 24 19.5 24 31.5V44" />
        <path d="M38 4.5C38 21 24 19.5 24 31.5" />
      </g>
    ),
  },
  {
    slug: "offset",
    number: "10",
    name: "Offset",
    territory: "Original symbolic language",
    idea: "A whole split along the horizon, its upper half moved a measured step forward. The world, adjusted for you.",
    strengths: "Simple, ownable motion; works superbly as a large-scale architectural form.",
    risks:
      "Abstract — needs time and context to carry meaning. Split discs appear in energy and media marks.",
    scores: {
      originality: 3,
      recognizability: 3,
      authority: 3,
      silhouette: 4,
      smallSize: 4,
      monochrome: 5,
      engraving: 4,
      embossing: 4,
      appIcon: 3,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <g fill="currentColor">
        <path d="M11 22.5A15.5 15.5 0 0 1 42 22.5Z" />
        <path d="M6 25.5A15.5 15.5 0 0 0 37 25.5Z" />
      </g>
    ),
  },
  {
    slug: "fold",
    number: "11",
    name: "Fold",
    territory: "Original symbolic language",
    idea: "A sheet with one corner turned in, as you would mark a letter you meant to return to. Correspondence, attention, discretion.",
    strengths: "Ties directly to the invitation and correspondence experience; warm and human.",
    risks:
      "Close to the universal 'document' and 'note' icons in software. Hard to own at app-icon scale.",
    scores: {
      originality: 2,
      recognizability: 3,
      authority: 3,
      silhouette: 3,
      smallSize: 3,
      monochrome: 4,
      engraving: 4,
      embossing: 4,
      appIcon: 2,
      wordmark: 3,
      flexibility: 3,
    },
    finalist: false,
    draw: () => (
      <g fill="currentColor">
        <path d="M8 8H28.4V19.6H40V40H8Z" />
        <path d="M30 8L40 18H30Z" />
      </g>
    ),
  },
  {
    slug: "tessera",
    number: "12",
    name: "Tessera",
    territory: "Interlocking forms · modular",
    idea: "Four tiles of a mosaic, one of them shaped differently: everything is standard, except what is made for you.",
    strengths: "A system as much as a symbol — patterns, wayfinding, partner co-branding.",
    risks:
      "Grid marks are common in technology and finance; the quarter-circle is a widely used geometric motif.",
    scores: {
      originality: 2,
      recognizability: 3,
      authority: 3,
      silhouette: 4,
      smallSize: 4,
      monochrome: 5,
      engraving: 4,
      embossing: 4,
      appIcon: 3,
      wordmark: 3,
      flexibility: 4,
    },
    finalist: false,
    draw: () => (
      <g fill="currentColor">
        <rect x="4.5" y="4.5" width="18" height="18" />
        <path d="M25.5 22.5V4.5A18 18 0 0 1 43.5 22.5Z" />
        <rect x="4.5" y="25.5" width="18" height="18" />
        <rect x="25.5" y="25.5" width="18" height="18" />
      </g>
    ),
  },
];

export function conceptBySlug(slug: string): SymbolConcept | undefined {
  return CONCEPTS.find((c) => c.slug === slug);
}

export function averageScore(c: SymbolConcept): number {
  const values = Object.values(c.scores);
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/** Renders one concept. Decorative unless a title is given. */
export function ConceptGlyph({
  concept,
  className,
  title,
}: {
  concept: SymbolConcept;
  className?: string;
  title?: string;
}) {
  const mask = `m${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("block", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      {concept.draw({ mask })}
    </svg>
  );
}
