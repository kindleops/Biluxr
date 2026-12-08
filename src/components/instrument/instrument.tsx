"use client";

import { useCallback, useEffect, useRef } from "react";
import { ShaderCanvas, type FrameInfo, type SetUniform } from "@/components/motion/shader-canvas";
import { INSTRUMENT_FRAGMENT } from "@/components/motion/shaders";
import { cn } from "@/lib/cn";
import { InstrumentGlyph } from "./glyph";
import { INSTRUMENT, type InstrumentState } from "./states";

const KEYS = ["sweep", "fill", "orbit", "facets", "warm", "tip"] as const;

/**
 * The Instrument — Biluxr's proprietary object for the relationship between
 * what a member asks and what Biluxr does about it. WebGL where available,
 * the SVG glyph otherwise (and until the first frame).
 *
 * It never implies work that is not happening: at rest it settles and the
 * render loop stops entirely; `listening` responds to real keystrokes
 * (`activity`); the other states are chosen by callers from recorded facts.
 * Always decorative (`aria-hidden`) — the surrounding text carries meaning.
 */
export function Instrument({
  state = "resting",
  activity = 0,
  className,
}: {
  state?: InstrumentState;
  /** Changes as the member types (e.g. text length). */
  activity?: number;
  className?: string;
}) {
  const sim = useRef({
    ...Object.fromEntries(KEYS.map((k) => [k, INSTRUMENT[state].target[k]])),
    kick: 0,
    flow: 0,
    clock: 0,
  } as Record<(typeof KEYS)[number] | "kick" | "flow" | "clock", number>);
  const target = useRef(state);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    target.current = state;
  }, [state]);

  const firstActivity = useRef(true);
  useEffect(() => {
    if (firstActivity.current) {
      firstActivity.current = false;
      return;
    }
    sim.current.kick = Math.min(sim.current.kick + 0.05, 0.16);
  }, [activity]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -((e.clientY / window.innerHeight) * 2 - 1),
      };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  const onFrame = useCallback((set: SetUniform, { dt, reducedMotion }: FrameInfo) => {
    const s = sim.current;
    const t = INSTRUMENT[target.current].target;
    const k = reducedMotion ? 1 : Math.min(dt * 2.6, 1);
    let moving = false;
    for (const key of KEYS) {
      const goal = key === "sweep" ? t.sweep + s.kick : t[key];
      const next = s[key] + (goal - s[key]) * k;
      if (Math.abs(goal - next) > 0.0015) moving = true;
      s[key] = Math.abs(goal - next) <= 0.0015 ? goal : next;
    }
    s.kick = reducedMotion ? 0 : s.kick * Math.exp(-dt * 1.8);
    if (s.kick > 0.002) moving = true;
    if (!reducedMotion) {
      s.flow += dt * t.flow;
      s.clock += dt;
    }
    const pulse = t.pulse
      ? reducedMotion
        ? 0.6
        : 0.5 + 0.5 * Math.sin((s.clock * Math.PI * 2) / 3.4)
      : 0;
    set("uSweep", s.sweep);
    set("uFill", s.fill);
    set("uOrbit", s.orbit);
    set("uFacets", s.facets);
    set("uWarm", s.warm);
    set("uTip", s.tip);
    set("uFlow", s.flow);
    set("uPulse", pulse);
    set("uPointer", pointer.current.x, pointer.current.y);
    // Keep drawing only while something is actually changing.
    return moving || (!reducedMotion && (t.flow > 0 || t.pulse));
  }, []);

  return (
    <div aria-hidden className={cn("relative aspect-square", className)}>
      <ShaderCanvas
        fragment={INSTRUMENT_FRAGMENT}
        onFrame={onFrame}
        wake={`${state}:${activity}`}
        maxDpr={2}
        fps={60}
        fallback={<InstrumentGlyph state={state} className="absolute inset-0 size-full" />}
      />
    </div>
  );
}
