import type { Metadata } from "next";
import { Reveal } from "@/components/motion/reveal";
import { ClosingCTA } from "@/components/site/cinematic";
import { PageIntro } from "@/components/site/page-intro";
import { AvailabilityLegend, PillarSection } from "@/components/site/pillars";
import { pillarsBySlug } from "@/content/services";

export const metadata: Metadata = {
  title: "Experiences",
  description:
    "Private dining, culture, sport, celebrations and the details of a complicated life — arranged by one relationship.",
  alternates: { canonical: "/experiences" },
};

export default function ExperiencesPage() {
  const pillars = pillarsBySlug("experiences", "personal");
  return (
    <>
      <PageIntro
        image={{ src: "/images/paris.jpg", position: "58% 60%" }}
        eyebrow="Experiences"
        title={
          <>
            The evening itself, <em className="text-bone-400">not just the reservation.</em>
          </>
        }
        lede="Tables, previews, matches and celebrations — and the gifts, occasions and errands around them — sourced individually and remembered for next time."
      />
      <section className="bg-ink-950">
        <Reveal className="page-gutter content-max grid gap-8 py-16 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-24">
          <p className="text-label text-bone-500">What is available, honestly</p>
          <div>
            <p className="max-w-2xl text-lede text-bone-300">
              Most of what follows is coordinated by our team from the founding launch. Where a
              capability depends on something still being built, it says so.
            </p>
            <div className="mt-8">
              <AvailabilityLegend />
            </div>
          </div>
        </Reveal>
      </section>
      {pillars.map((p, i) => (
        <PillarSection key={p.slug} pillar={p} index={i} tone={i % 2 === 1 ? "paper" : "dark"} />
      ))}
      <ClosingCTA
        image="/images/table.jpg"
        position="50% 30%"
        lines={["Every name at the table,", <em key="a">spelled correctly.</em>]}
        lede="Membership is by application, and every application is read personally."
      />
    </>
  );
}
