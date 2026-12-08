import { CinematicImage } from "@/components/motion/cinematic-image";
import { Reveal } from "@/components/motion/reveal";
import { SplitLines } from "@/components/motion/split-lines";
import { StatusPill } from "@/components/ui/status";
import { AVAILABILITY, type Availability, type Capability, type Pillar } from "@/content/services";
import { cn } from "@/lib/cn";

export function AvailabilityLabel({
  value,
  tone = "dark",
}: {
  value: Availability;
  tone?: "dark" | "paper";
}) {
  return (
    <StatusPill tone={AVAILABILITY[value].tone} surface={tone}>
      {AVAILABILITY[value].label}
    </StatusPill>
  );
}

/** The four availability levels, explained once per page. */
export function AvailabilityLegend({ tone = "dark" }: { tone?: "dark" | "paper" }) {
  return (
    <div
      className={cn(
        "flex flex-wrap gap-x-8 gap-y-3 border-t pt-6",
        tone === "paper" ? "border-(--line-paper-strong)" : "border-white/[0.08]",
      )}
    >
      {(Object.keys(AVAILABILITY) as Availability[]).map((a) => (
        <AvailabilityLabel key={a} value={a} tone={tone} />
      ))}
    </div>
  );
}

export function CapabilityList({
  capabilities,
  tone = "dark",
}: {
  capabilities: Capability[];
  tone?: "dark" | "paper";
}) {
  const paper = tone === "paper";
  return (
    <ul className={cn("border-t", paper ? "border-(--line-paper-strong)" : "border-white/[0.1]")}>
      {capabilities.map((c, i) => (
        <Reveal
          as="li"
          key={c.name}
          delay={i * 40}
          distance={14}
          className={cn(
            "grid gap-2 border-b py-6 sm:grid-cols-[1fr_auto] sm:items-baseline sm:gap-8",
            paper ? "border-(--line-paper)" : "border-white/[0.06]",
          )}
        >
          <div>
            <h4
              className={cn(
                "font-display text-[clamp(1.25rem,1.1rem+0.5vw,1.6rem)] leading-snug font-light",
                paper ? "text-ink-900" : "text-bone-50",
              )}
            >
              {c.name}
            </h4>
            <p
              className={cn(
                "mt-1 max-w-lg text-body-sm",
                paper ? "text-ink-700/80" : "text-bone-400",
              )}
            >
              {c.detail}
            </p>
          </div>
          <AvailabilityLabel value={c.availability} tone={tone} />
        </Reveal>
      ))}
    </ul>
  );
}

/**
 * One pillar as an editorial spread: the idea and (sometimes) a photograph on
 * the left, held while the capabilities scroll past on the right.
 */
export function PillarSection({
  pillar,
  index,
  tone = "dark",
}: {
  pillar: Pillar;
  index: number;
  tone?: "dark" | "paper";
}) {
  const paper = tone === "paper";
  return (
    <section
      id={pillar.slug}
      aria-labelledby={`pillar-${pillar.slug}`}
      data-surface={paper ? "paper" : undefined}
      className={cn("scroll-mt-(--nav-height)", paper ? "bg-paper-100 text-ink-900" : "bg-ink-950")}
    >
      <div className="page-gutter content-max grid gap-10 py-16 sm:gap-12 sm:py-36 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal bare>
            <p
              className={cn("font-mono text-caption", paper ? "text-ink-700/75" : "text-bone-500")}
            >
              {String(index + 1).padStart(2, "0")}
            </p>
            <h2
              id={`pillar-${pillar.slug}`}
              className={cn(
                "mt-5 font-display text-display font-light tracking-[var(--tracking-editorial)]",
                paper ? "text-ink-900" : "text-bone-50",
              )}
            >
              <SplitLines lines={[pillar.name]} />
            </h2>
            <p
              className={cn(
                "mt-4 font-display text-title font-light italic",
                paper ? "text-ink-700" : "text-bone-300",
              )}
            >
              {pillar.line}
            </p>
            <p
              className={cn("mt-6 max-w-md text-body", paper ? "text-ink-700/85" : "text-bone-400")}
            >
              {pillar.essay}
            </p>
          </Reveal>
          {pillar.image && (
            <CinematicImage
              src={pillar.image.src}
              alt={pillar.image.alt}
              position={pillar.image.position}
              sizes="(min-width: 1024px) 34vw, 100vw"
              className="mt-10 aspect-[4/3] rounded-[20px] lg:aspect-[5/4]"
              imageClassName="brightness-[0.8]"
            />
          )}
        </div>
        <div>
          <CapabilityList capabilities={pillar.capabilities} tone={tone} />
          {pillar.note && (
            <p
              className={cn(
                "mt-8 max-w-xl text-caption",
                paper ? "text-ink-700/80" : "text-bone-500",
              )}
            >
              {pillar.note}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
