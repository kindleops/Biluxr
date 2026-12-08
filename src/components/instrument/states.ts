import type { RequestStatus } from "@/lib/domain/types";

/**
 * The Instrument's vocabulary. Each state is a different position of the same
 * object — a leaf on a hinge — so the meaning is carried by shape and light,
 * not by colour alone, and nothing moves unless something is genuinely
 * happening.
 */
export const INSTRUMENT_STATES = [
  "resting",
  "listening",
  "understanding",
  "coordinating",
  "preparing",
  "awaiting",
  "complete",
] as const;

export type InstrumentState = (typeof INSTRUMENT_STATES)[number];

export interface InstrumentTarget {
  /** Leaf opening, 0 (closed against the jamb) → 1 (open, vertical). */
  sweep: number;
  /** Light held in the swept quarter. */
  fill: number;
  /** Concentric arcs moving within the quarter. */
  orbit: number;
  /** The quarter divided into separate facets. */
  facets: number;
  /** Warmth of the light (complete). */
  warm: number;
  /** Glow at the leaf's tip while listening. */
  tip: number;
  /** Speed at which the light inside flows. 0 means perfectly still. */
  flow: number;
  /** Whether the tip breathes slowly (awaiting a member's input). */
  pulse: boolean;
}

export const INSTRUMENT: Record<
  InstrumentState,
  { label: string; meaning: string; target: InstrumentTarget }
> = {
  resting: {
    label: "Resting",
    meaning: "Nothing is in progress. The leaf lies closed against its jamb; nothing moves.",
    target: { sweep: 0, fill: 0, orbit: 0, facets: 0, warm: 0, tip: 0, flow: 0, pulse: false },
  },
  listening: {
    label: "Listening",
    meaning:
      "You are writing. The leaf lifts a little with each phrase and settles when you pause.",
    target: {
      sweep: 0.14,
      fill: 0.12,
      orbit: 0,
      facets: 0,
      warm: 0,
      tip: 0.6,
      flow: 0.25,
      pulse: false,
    },
  },
  understanding: {
    label: "Understanding",
    meaning: "A request is being read. Light gathers slowly in the opening.",
    target: { sweep: 0.5, fill: 0.75, orbit: 0, facets: 0, warm: 0, tip: 0, flow: 1, pulse: false },
  },
  coordinating: {
    label: "Coordinating",
    meaning: "People are arranging it. Fine arcs move within the quarter, each a separate part.",
    target: {
      sweep: 0.68,
      fill: 0.32,
      orbit: 1,
      facets: 0,
      warm: 0,
      tip: 0,
      flow: 0.8,
      pulse: false,
    },
  },
  preparing: {
    label: "Preparing options",
    meaning: "Choices are being prepared. The quarter divides into distinct facets.",
    target: {
      sweep: 0.86,
      fill: 0.65,
      orbit: 0,
      facets: 1,
      warm: 0,
      tip: 0,
      flow: 0.45,
      pulse: false,
    },
  },
  awaiting: {
    label: "Awaiting you",
    meaning: "An answer or a decision is yours to give. The tip of the leaf glows, slowly.",
    target: { sweep: 0.78, fill: 0.26, orbit: 0, facets: 0, warm: 0, tip: 0, flow: 0, pulse: true },
  },
  complete: {
    label: "Complete",
    meaning: "Done. The door stands open and the arc is closed in warm light. Still.",
    target: { sweep: 1, fill: 0.7, orbit: 0, facets: 0, warm: 1, tip: 0, flow: 0, pulse: false },
  },
};

/**
 * The state a request's own status supports. Only recorded facts drive it:
 * a request being sourced shows people coordinating; a question or open options
 * show that Biluxr is waiting on the member; nothing claims processing that the
 * data does not hold.
 */
export function instrumentStateForRequest(
  status: RequestStatus,
  hasOpenOptions = false,
): InstrumentState {
  switch (status) {
    case "clarifying":
      return "awaiting";
    case "sourcing":
      return "coordinating";
    case "options_ready":
      return hasOpenOptions ? "awaiting" : "preparing";
    case "confirmed":
    case "in_progress":
    case "completed":
      return "complete";
    case "received":
    case "cancelled":
    default:
      return "resting";
  }
}
