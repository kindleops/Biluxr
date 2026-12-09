import type { ReactNode } from "react";

/**
 * Variations on the Implied B finalist for side-by-side review. Each changes
 * one property of the drawing (bowl proportion, spine width, counter), so
 * the founder can judge what each contributes. None is approved.
 */
export interface Variation {
  slug: string;
  name: string;
  change: string;
  draw: () => ReactNode;
}

export const IMPLIED_B_VARIATIONS: Variation[] = [
  {
    slug: "as-drawn",
    name: "As drawn",
    change: "The finalist: a smaller upper bowl over a larger lower one, with a 1.6-unit spine.",
    draw: () => (
      <g fill="currentColor">
        <path d="M19 3.5A9.25 9.25 0 0 1 19 22Z" />
        <path d="M19 23.6A10.2 10.2 0 0 1 19 44Z" />
      </g>
    ),
  },
  {
    slug: "equal-bowls",
    name: "Equal bowls",
    change: "Both bowls the same size. Calmer and more symmetrical, though less like a written B.",
    draw: () => (
      <g fill="currentColor">
        <path d="M19 4A9.6 9.6 0 0 1 19 23.2Z" />
        <path d="M19 24.8A9.6 9.6 0 0 1 19 44Z" />
      </g>
    ),
  },
  {
    slug: "wide-spine",
    name: "Wider spine",
    change:
      "The gap between the bowls grows to 4.2 units. The implied spine reads at a distance, at the cost of looking like two marks.",
    draw: () => (
      <g fill="currentColor">
        <path d="M19 3A8.6 8.6 0 0 1 19 20.2Z" />
        <path d="M19 24.4A9.8 9.8 0 0 1 19 44Z" />
      </g>
    ),
  },
  {
    slug: "open-counters",
    name: "Open counters",
    change:
      "Each bowl becomes a three-unit band. It is lighter on the card and when engraved, but weaker at 16 pixels.",
    draw: () => (
      <g fill="currentColor">
        <path d="M19 3.5A9.25 9.25 0 0 1 19 22L19 19A6.25 6.25 0 0 0 19 6.5Z" />
        <path d="M19 23.6A10.2 10.2 0 0 1 19 44L19 41A7.2 7.2 0 0 0 19 26.6Z" />
      </g>
    ),
  },
];

export function VariationGlyph({
  variation,
  className,
}: {
  variation: Variation;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      {variation.draw()}
    </svg>
  );
}
