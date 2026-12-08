import { useId } from "react";
import { cn } from "@/lib/cn";
import { INSTRUMENT, type InstrumentState } from "./states";

const C = 50;
const RHO = 33;

function point(deg: number, r = RHO): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [C + r * Math.cos(a), C - r * Math.sin(a)];
}

function sector(deg: number, r = RHO) {
  if (deg <= 0.5) return "";
  const [x, y] = point(deg, r);
  return `M${C} ${C} L${C + r} ${C} A${r} ${r} 0 0 0 ${x.toFixed(2)} ${y.toFixed(2)} Z`;
}

function wedge(from: number, to: number, r = RHO) {
  const [x1, y1] = point(from, r);
  const [x2, y2] = point(to, r);
  return `M${C} ${C} L${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 0 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

/**
 * The Instrument in SVG: the same object and the same states, without WebGL.
 * Used for small sizes, lists and legends, as the fallback, and wherever a
 * live canvas would be wasteful. Transitions are CSS only and vanish under
 * reduced motion. Decorative.
 */
export function InstrumentGlyph({
  state = "resting",
  className,
}: {
  state?: InstrumentState;
  className?: string;
}) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const t = INSTRUMENT[state].target;
  const deg = t.sweep * 90;
  const light = t.warm > 0.5 ? "#efcf98" : "#ece9e2";
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden
      data-state={state}
      className={cn("instrument-glyph block", className)}
    >
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9d6cf" />
          <stop offset="0.45" stopColor="#5d5c59" />
          <stop offset="0.7" stopColor="#a9a69f" />
          <stop offset="1" stopColor="#2c2c2e" />
        </linearGradient>
        <radialGradient id={`d${id}`} cx="0.38" cy="0.32" r="0.8">
          <stop offset="0" stopColor="#1d1d22" />
          <stop offset="1" stopColor="#030304" />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r={42} fill={`url(#b${id})`} />
      <circle cx={C} cy={C} r={38.4} fill={`url(#d${id})`} />
      <circle
        cx={C}
        cy={C}
        r={38.4}
        fill="none"
        stroke="rgb(255 255 255 / 0.18)"
        strokeWidth={0.5}
      />
      {/* Jamb */}
      <line
        x1={C + RHO + 1.8}
        y1={C}
        x2={C + 36}
        y2={C}
        stroke={light}
        strokeOpacity={0.35}
        strokeWidth={0.7}
      />
      {/* Swept quarter */}
      {t.facets > 0 ? (
        [0, 1, 2].map((i) => (
          <path
            key={i}
            d={wedge((deg / 3) * i + 1.4, (deg / 3) * (i + 1) - 1.4)}
            fill={light}
            fillOpacity={0.12 + 0.1 * i}
          />
        ))
      ) : (
        <path d={sector(deg)} fill={light} fillOpacity={t.fill * 0.32} />
      )}
      {t.orbit > 0 &&
        [0.42, 0.62, 0.82].map((f, i) => (
          <path
            key={f}
            d={(() => {
              const r = RHO * f;
              const from = 10 + i * 18;
              const to = Math.min(deg - 4, from + 28);
              const [x1, y1] = point(from, r);
              const [x2, y2] = point(to, r);
              return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 0 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
            })()}
            fill="none"
            stroke={light}
            strokeOpacity={0.55}
            strokeWidth={0.7}
          />
        ))}
      {/* Swing arc */}
      {deg > 0.5 && (
        <path
          d={(() => {
            const [x, y] = point(deg);
            return `M${C + RHO} ${C} A${RHO} ${RHO} 0 0 0 ${x.toFixed(2)} ${y.toFixed(2)}`;
          })()}
          fill="none"
          stroke={light}
          strokeOpacity={0.85}
          strokeWidth={0.8}
        />
      )}
      {/* Leaf */}
      <g
        className="instrument-leaf"
        style={{ transform: `rotate(${-deg}deg)`, transformOrigin: "50px 50px" }}
      >
        <line
          x1={C}
          y1={C}
          x2={C + RHO}
          y2={C}
          stroke={light}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
        {(t.pulse || t.tip > 0) && (
          <circle
            cx={C + RHO}
            cy={C}
            r={t.pulse ? 2.4 : 1.6}
            fill={light}
            className={t.pulse ? "instrument-pulse" : undefined}
          />
        )}
      </g>
      <circle cx={C} cy={C} r={1.8} fill={light} />
    </svg>
  );
}
