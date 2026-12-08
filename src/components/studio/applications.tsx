import type { ReactNode } from "react";
import { BiluxrWordmark } from "@/components/brand/logo";
import { ConceptGlyph, type SymbolConcept } from "@/components/brand/concepts";
import { cn } from "@/lib/cn";

/**
 * Applications for the identity studio. Every surface is drawn in SVG and CSS
 * (no raster mockups), so what is reviewed is the actual vector symbol under
 * light, material and scale.
 */

export function Plate({
  label,
  children,
  className,
  tone = "dark",
}: {
  label: string;
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    <figure className={cn("flex flex-col", className)}>
      <div
        className={cn(
          "relative flex flex-1 items-center justify-center overflow-hidden rounded-[18px]",
          tone === "dark"
            ? "shadow-[inset_0_0_0_1px_var(--line-subtle)]"
            : "shadow-[inset_0_0_0_1px_rgb(20_18_14/0.08)]",
        )}
      >
        {children}
      </div>
      <figcaption className="mt-2.5 text-[0.625rem] tracking-[0.16em] text-bone-500 uppercase">
        {label}
      </figcaption>
    </figure>
  );
}

export function ObsidianField({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full items-center justify-center bg-[radial-gradient(circle_at_30%_20%,#1b1b20,#060607_70%)]">
      <ConceptGlyph concept={concept} className="size-[42%] text-bone-100" />
    </div>
  );
}

export function IvoryField({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full items-center justify-center bg-[radial-gradient(circle_at_70%_20%,#fbf9f4,#ece6da_80%)]">
      <ConceptGlyph concept={concept} className="size-[42%] text-ink-950" />
    </div>
  );
}

const TITANIUM =
  "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.035) 0 1px, transparent 1px 3px), linear-gradient(135deg, #8b8a86 0%, #c9c7c1 22%, #8e8c87 45%, #b9b7b1 68%, #7d7c78 100%)";

export function TitaniumCard({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full items-center justify-center bg-[#0b0b0d] p-[9%]">
      <div
        className="relative aspect-[1.586] w-full rounded-[7%/11%] p-[7%] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9),inset_0_1px_0_rgb(255_255_255/0.45),inset_0_-1px_0_rgb(0_0_0/0.35)]"
        style={{ backgroundImage: TITANIUM }}
      >
        <ConceptGlyph
          concept={concept}
          className="absolute top-[14%] right-[8%] size-[24%] text-[#5d5c58] [filter:drop-shadow(0_1px_0_rgb(255_255_255/0.55))]"
        />
        <div className="absolute bottom-[12%] left-[8%] flex items-end gap-[6%] text-[#4f4e4a] [filter:drop-shadow(0_1px_0_rgb(255_255_255/0.5))]">
          <BiluxrWordmark weight="regular" className="h-[9px] w-auto" title="Biluxr" />
        </div>
        <p className="absolute right-[8%] bottom-[11%] font-mono text-[8px] tracking-[0.24em] text-[#4f4e4a] [filter:drop-shadow(0_1px_0_rgb(255_255_255/0.5))]">
          № 0007
        </p>
      </div>
    </div>
  );
}

export function AppIcon({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full items-center justify-center gap-[8%] bg-[linear-gradient(180deg,#2a2a30,#121215)]">
      <div className="flex aspect-square w-[34%] items-center justify-center rounded-[23%] bg-[radial-gradient(circle_at_35%_25%,#1d1d22,#050506_75%)] shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_12px_24px_-10px_rgb(0_0_0/0.8)]">
        <ConceptGlyph concept={concept} className="size-[54%] text-bone-50" />
      </div>
      <div className="flex aspect-square w-[34%] items-center justify-center rounded-[23%] bg-[linear-gradient(160deg,#fbf9f4,#e6dfd2)] shadow-[inset_0_1px_0_rgb(255_255_255/0.8),0_12px_24px_-10px_rgb(0_0_0/0.8)]">
        <ConceptGlyph concept={concept} className="size-[54%] text-ink-950" />
      </div>
    </div>
  );
}

export function Navigation({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full flex-col justify-center gap-[10%] bg-ink-900 px-[7%]">
      <div className="flex items-center justify-between rounded-lg bg-ink-900 px-3 py-2.5 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
        <span className="flex items-center gap-2 text-bone-100">
          <ConceptGlyph concept={concept} className="size-5" />
          <BiluxrWordmark weight="light" className="h-[9px]" title="Biluxr" />
        </span>
        <span className="flex gap-2 text-[7px] text-bone-500">
          <span>Membership</span>
          <span>Concierge</span>
        </span>
      </div>
      <div className="flex items-center justify-between rounded-lg bg-paper-100 px-3 py-2.5">
        <span className="flex items-center gap-2 text-ink-900">
          <ConceptGlyph concept={concept} className="size-5" />
          <BiluxrWordmark weight="light" className="h-[9px]" title="Biluxr" />
        </span>
        <span className="rounded-[4px] bg-ink-950 px-2 py-1 text-[7px] text-bone-50">Apply</span>
      </div>
    </div>
  );
}

export function Stationery({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="relative flex aspect-square w-full items-center justify-center bg-[#d9d2c4]">
      <div className="absolute top-[12%] left-[16%] aspect-[1/1.414] w-[46%] rotate-[-4deg] bg-[#f8f5ee] p-[5%] shadow-[0_18px_30px_-16px_rgb(40_30_10/0.55)]">
        <ConceptGlyph
          concept={concept}
          className="size-[16%] text-[#f8f5ee] [filter:drop-shadow(-0.5px_-0.5px_0_rgb(255_255_255/0.9))_drop-shadow(0.6px_0.6px_0_rgb(120_110_90/0.45))]"
        />
        <div className="mt-[18%] grid gap-[6%]">
          {[90, 70, 84, 60].map((w) => (
            <span key={w} className="block h-[2px] bg-ink-900/10" style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
      <div className="absolute right-[10%] bottom-[14%] aspect-[1.5] w-[48%] rotate-[3deg] bg-[#efe9dc] shadow-[0_18px_30px_-16px_rgb(40_30_10/0.55)]">
        <svg viewBox="0 0 150 100" className="absolute inset-0 size-full" aria-hidden>
          <path
            d="M0 0L75 52L150 0"
            fill="none"
            stroke="rgb(120 110 90 / 0.25)"
            strokeWidth="0.8"
          />
        </svg>
        <div className="absolute top-[40%] left-1/2 flex size-[26%] -translate-x-1/2 items-center justify-center rounded-full bg-ink-950 shadow-[0_2px_4px_rgb(0_0_0/0.3)]">
          <ConceptGlyph concept={concept} className="size-[55%] text-bone-100" />
        </div>
      </div>
    </div>
  );
}

export function LuggageHardware({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#3a2f25,#1a140f_75%)]">
      <div className="relative h-[62%] w-[40%] rounded-[14px] bg-[linear-gradient(160deg,#5b4636,#2f241b)] p-[9%] shadow-[0_20px_30px_-14px_rgb(0_0_0/0.8),inset_0_0_0_1px_rgb(255_255_255/0.06)]">
        <span className="absolute top-[6%] left-1/2 h-[8%] w-[26%] -translate-x-1/2 rounded-full bg-[#120d09] shadow-[inset_0_1px_2px_rgb(0_0_0/0.8)]" />
        <div
          className="mt-[30%] flex aspect-square w-full items-center justify-center rounded-[10px] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_4px_8px_rgb(0_0_0/0.45)]"
          style={{ backgroundImage: TITANIUM }}
        >
          <ConceptGlyph
            concept={concept}
            className="size-[58%] text-[#57564f] [filter:drop-shadow(0_1px_0_rgb(255_255_255/0.6))]"
          />
        </div>
      </div>
    </div>
  );
}

export function Signage({ concept }: { concept: SymbolConcept }) {
  return (
    <div
      className="flex aspect-square w-full flex-col items-center justify-center gap-[7%]"
      style={{
        backgroundImage:
          "radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.08), transparent 60%), repeating-linear-gradient(0deg, rgb(0 0 0 / 0.03) 0 2px, transparent 2px 9px), linear-gradient(180deg, #b7b1a6, #9d978c)",
      }}
    >
      <ConceptGlyph
        concept={concept}
        className="size-[34%] text-[#3b2e1f] [filter:drop-shadow(2px_4px_3px_rgb(0_0_0/0.35))]"
      />
      <BiluxrWordmark
        weight="hairline"
        className="h-[7%] w-auto text-[#3b2e1f] [filter:drop-shadow(1px_2px_1.5px_rgb(0_0_0/0.3))]"
        title="Biluxr"
      />
    </div>
  );
}

export function Favicon({ concept }: { concept: SymbolConcept }) {
  return (
    <div className="flex aspect-square w-full flex-col justify-center gap-[8%] bg-[#e8e6e1] px-[8%]">
      <div className="flex items-center gap-2 rounded-t-lg bg-white px-3 py-2 shadow-[0_1px_0_rgb(0_0_0/0.06)]">
        <ConceptGlyph concept={concept} className="size-4 text-ink-950" />
        <span className="truncate text-[10px] text-ink-700">Biluxr — One relationship</span>
      </div>
      <div className="flex items-center gap-2 rounded-t-lg bg-[#202124] px-3 py-2">
        <ConceptGlyph concept={concept} className="size-4 text-bone-50" />
        <span className="truncate text-[10px] text-bone-300">Biluxr — One relationship</span>
      </div>
      <div className="flex items-end justify-center gap-4 pt-2">
        {[16, 24, 32].map((s) => (
          <span key={s} className="flex flex-col items-center gap-1">
            <span style={{ width: s, height: s }} className="block">
              <ConceptGlyph concept={concept} className="size-full text-ink-950" />
            </span>
            <span className="font-mono text-[8px] text-ink-700">{s}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Actual pixel sizes, for the honest small-size test. */
export function SizeLadder({
  concept,
  tone = "dark",
}: {
  concept: SymbolConcept;
  tone?: "dark" | "light";
}) {
  return (
    <div className="flex items-end gap-4">
      {[48, 32, 24, 16].map((s) => (
        <span key={s} className="flex flex-col items-center gap-1.5">
          <span style={{ width: s, height: s }} className="block">
            <ConceptGlyph
              concept={concept}
              className={cn("size-full", tone === "dark" ? "text-bone-100" : "text-ink-950")}
            />
          </span>
          <span className="font-mono text-[0.5625rem] text-bone-500">{s}</span>
        </span>
      ))}
    </div>
  );
}

export const APPLICATIONS = [
  ["Obsidian", ObsidianField, "dark"],
  ["Warm ivory", IvoryField, "light"],
  ["Titanium card", TitaniumCard, "dark"],
  ["App icon", AppIcon, "dark"],
  ["Navigation", Navigation, "dark"],
  ["Stationery", Stationery, "light"],
  ["Luggage hardware", LuggageHardware, "dark"],
  ["Architectural signage", Signage, "light"],
  ["Favicon", Favicon, "light"],
] as const;
