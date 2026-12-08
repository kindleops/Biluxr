import type { Metadata } from "next";
import { Reveal } from "@/components/motion/reveal";
import { SplitLines } from "@/components/motion/split-lines";
import { ClosingCTA, Manifesto } from "@/components/site/cinematic";
import { PageIntro } from "@/components/site/page-intro";
import { AvailabilityLegend, CapabilityList } from "@/components/site/pillars";
import { PRIVATE_CAPABILITIES } from "@/content/services";

export const metadata: Metadata = {
  title: "Biluxr Private",
  description:
    "For households and lives that need a team: delegates, assistants, multiple residences and complex family travel, coordinated by one relationship.",
  alternates: { canonical: "/private" },
};

export default function PrivatePage() {
  return (
    <>
      <PageIntro
        image={{ src: "/images/chalet.jpg", position: "50% 60%" }}
        eyebrow="Biluxr Private"
        title={
          <>
            For lives that need <em className="text-bone-400">a team.</em>
          </>
        }
        lede="Some lives run across several homes, several people and several assistants. Biluxr Private is the same relationship, extended to the whole household — discussed privately, built carefully."
      />
      <Manifesto
        eyebrow="The idea"
        lines={["One relationship,", <em key="h">for everyone in it.</em>]}
        body="A principal, a partner, the children, an executive assistant, a house manager — each with the access that suits them, all working from one record, under limits the principal sets."
      />
      <section
        className="bg-paper-100 text-ink-900"
        data-surface="paper"
        aria-labelledby="private-scope"
      >
        <div className="page-gutter content-max grid gap-10 py-16 sm:gap-12 sm:py-36 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-24">
          <Reveal bare className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-label text-ink-700/75">What it is designed to hold</p>
            <h2
              id="private-scope"
              className="mt-7 font-display text-display font-light tracking-[var(--tracking-editorial)] text-ink-900"
            >
              <SplitLines lines={["Built now,", <em key="o">offered carefully.</em>]} />
            </h2>
            <p className="mt-6 max-w-md text-body text-ink-700/85">
              Household access and delegated authority are being built into the platform today.
              Biluxr Private is offered only by private conversation, and only when every part of it
              can be delivered.
            </p>
            <div className="mt-8">
              <AvailabilityLegend tone="paper" />
            </div>
          </Reveal>
          <CapabilityList capabilities={PRIVATE_CAPABILITIES} tone="paper" />
        </div>
      </section>
      <section className="bg-ink-950" aria-labelledby="discretion">
        <div className="page-gutter content-max grid gap-12 py-24 sm:py-32 lg:grid-cols-3">
          {[
            [
              "Access by person, not by password",
              "Each member of the household signs in as themselves. Delegates act within limits the principal sets — what they can request, what they can see, what they can approve.",
            ],
            [
              "Every action attributed",
              "Who asked, who approved and who arranged it is recorded, so a household can see exactly what was done in its name.",
            ],
            [
              "Only what is needed, held only as long as needed",
              "Documents and personal details are kept only when an arrangement requires them, and providers see only what their part demands.",
            ],
          ].map(([t, d], i) => (
            <Reveal key={t} delay={i * 100} className="border-t border-white/[0.1] pt-6">
              <h3
                id={i === 0 ? "discretion" : undefined}
                className="font-display text-title font-light text-bone-50"
              >
                {t}
              </h3>
              <p className="mt-3 text-body-sm text-bone-400">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>
      <ClosingCTA
        image="/images/suite.jpg"
        position="62% 50%"
        lines={["Begin with", <em key="c">a conversation.</em>]}
        lede="Biluxr Private is discussed personally, never quoted on a page."
        href="/contact?topic=membership"
        label="Write to us"
      />
    </>
  );
}
