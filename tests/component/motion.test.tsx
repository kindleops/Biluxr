// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { InstrumentShowcase } from "@/components/home/instrument";
import { InstrumentGlyph } from "@/components/instrument/glyph";
import { Instrument } from "@/components/instrument/instrument";
import {
  INSTRUMENT,
  INSTRUMENT_STATES,
  instrumentStateForRequest,
} from "@/components/instrument/states";
import { SplitLines } from "@/components/motion/split-lines";

beforeAll(() => {
  // jsdom has no WebGL, IntersectionObserver or matchMedia.
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null) as never;
  class IO {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
  vi.stubGlobal("IntersectionObserver", IO);
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(cleanup);

describe("SplitLines", () => {
  it("keeps the heading as ordinary, readable text", () => {
    render(
      <h2>
        <SplitLines lines={["Request anything.", <em key="b">Biluxr coordinates the rest.</em>]} />
      </h2>,
    );
    expect(screen.getByRole("heading").textContent).toBe(
      "Request anything.Biluxr coordinates the rest.",
    );
  });
});

describe("The Instrument", () => {
  it("is decorative and falls back to SVG without WebGL", () => {
    const { container } = render(<Instrument state="listening" activity={3} />);
    expect(container.firstElementChild!.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector('svg[data-state="listening"]')).not.toBeNull();
  });

  it("has seven states, each a distinct position of the leaf", () => {
    expect(INSTRUMENT_STATES).toHaveLength(7);
    const sweeps = INSTRUMENT_STATES.map((s) => INSTRUMENT[s].target.sweep);
    expect(new Set(sweeps).size).toBe(7);
  });

  it("is perfectly still at rest and when complete", () => {
    for (const s of ["resting", "complete"] as const) {
      expect(INSTRUMENT[s].target.flow).toBe(0);
      expect(INSTRUMENT[s].target.pulse).toBe(false);
    }
  });

  it("derives request states only from recorded status", () => {
    expect(instrumentStateForRequest("received")).toBe("resting");
    expect(instrumentStateForRequest("clarifying")).toBe("awaiting");
    expect(instrumentStateForRequest("sourcing")).toBe("coordinating");
    expect(instrumentStateForRequest("options_ready", true)).toBe("awaiting");
    expect(instrumentStateForRequest("completed")).toBe("complete");
    expect(instrumentStateForRequest("cancelled")).toBe("resting");
  });

  it("glyph renders the leaf for every state", () => {
    for (const s of INSTRUMENT_STATES) {
      const { container, unmount } = render(<InstrumentGlyph state={s} />);
      expect(container.querySelector(".instrument-leaf")).not.toBeNull();
      unmount();
    }
  });
});

describe("Instrument showcase", () => {
  it("describes its illustration to assistive tech and labels it illustrative", () => {
    render(<InstrumentShowcase />);
    expect(screen.getByRole("heading", { name: /Request anything/ })).toBeTruthy();
    expect(screen.getByText(/Example: a member writes/)).toBeTruthy();
    expect(screen.getByText(/Illustrative\./)).toBeTruthy();
  });
});
