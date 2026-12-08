import type { Metadata } from "next";
import { Reveal } from "@/components/motion/reveal";
import { ClosingCTA } from "@/components/site/cinematic";
import { PageIntro } from "@/components/site/page-intro";
import { AvailabilityLegend, PillarSection } from "@/components/site/pillars";
import { pillarsBySlug } from "@/content/services";

export const metadata: Metadata = {
  title: "Travel",
  description:
    "Aviation, residences, yachts and ground transport, coordinated by one relationship — with honest availability for every service.",
  alternates: { canonical: "/travel" },
};

export default function TravelPage() {
  const pillars = pillarsBySlug("aviation", "residences", "yachts", "mobility");
  return (
    <>
      <PageIntro
        image={{ src: "/images/window.jpg", position: "50% 45%" }}
        eyebrow="Travel"
        title={
          <>
            Movement, <em className="text-bone-400">without the logistics.</em>
          </>
        }
        lede="Flights, houses, boats and cars — sourced from people whose standards we have checked, and held together as one journey in the time zone where each moment happens."
      />
      <section className="bg-ink-950">
        <Reveal className="page-gutter content-max grid gap-8 py-16 sm:py-20 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-24">
          <p className="text-label text-bone-500">What is available, honestly</p>
          <div>
            <p className="max-w-2xl text-lede text-bone-300">
              Biluxr is preparing its founding membership in Miami. Every service below carries its
              true status — some from launch, some only through licensed partners as each agreement
              is confirmed, some still in preparation.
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
        image="/images/terrace.jpg"
        position="70% 50%"
        lines={["Wherever you are going,", <em key="a">ask once.</em>]}
        lede="Membership is by application, and every application is read personally."
      />
    </>
  );
}
