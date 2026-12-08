"use client";

import { useState } from "react";
import { InstrumentGlyph } from "@/components/instrument/glyph";
import { Instrument } from "@/components/instrument/instrument";
import {
  INSTRUMENT,
  INSTRUMENT_STATES,
  type InstrumentState,
} from "@/components/instrument/states";
import { cn } from "@/lib/cn";

/** Live bench: switch states, or type to drive `listening` with real keystrokes. */
export function InstrumentLab() {
  const [state, setState] = useState<InstrumentState>("resting");
  const [text, setText] = useState("");
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
      <div className="mx-auto w-full max-w-[30rem]">
        <Instrument state={state} activity={text.length} className="w-full" />
      </div>
      <div>
        <div role="radiogroup" aria-label="Instrument state" className="flex flex-wrap gap-2">
          {INSTRUMENT_STATES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={state === s}
              onClick={() => setState(s)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3.5 py-2 text-body-sm transition-colors",
                state === s
                  ? "bg-bone-100 text-ink-950"
                  : "text-bone-300 shadow-[inset_0_0_0_1px_var(--line)] hover:text-bone-50",
              )}
            >
              <InstrumentGlyph state={s} className="size-5" />
              {INSTRUMENT[s].label}
            </button>
          ))}
        </div>
        <p className="mt-6 max-w-md text-lede text-bone-300">{INSTRUMENT[state].meaning}</p>
        <label className="mt-8 block">
          <span className="text-label text-bone-500">Type to test listening</span>
          <input
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setState("listening");
            }}
            className="mt-3 block w-full rounded-xl bg-ink-900 px-4 py-3 text-body text-bone-50 shadow-[inset_0_0_0_1px_var(--line)] outline-none focus:shadow-[inset_0_0_0_1px_var(--line-strong)]"
            placeholder="Dinner for four on Thursday…"
          />
        </label>
      </div>
    </div>
  );
}
