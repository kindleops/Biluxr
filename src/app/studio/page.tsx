import Link from "next/link";
import { CONCEPTS, ConceptGlyph } from "@/components/brand/concepts";

export const metadata = { title: "Studio" };

const ROOMS = [
  {
    href: "/studio/identity",
    title: "Identity",
    body: "Twelve symbol concepts, scored and shown on every surface the mark must survive.",
  },
  {
    href: "/studio/instrument",
    title: "The Instrument",
    body: "The proprietary object behind the composer, in each of its seven states.",
  },
  {
    href: "/studio/card",
    title: "Card and correspondence",
    body: "Obsidian and titanium finishes, engraving, and the private presentation box.",
  },
];

export default function StudioIndex() {
  const lead = CONCEPTS.find((c) => c.slug === "opening")!;
  return (
    <main id="main" className="page-gutter content-max py-20 sm:py-28">
      <p className="text-label text-bone-500">Biluxr Studio · internal</p>
      <h1 className="mt-6 max-w-[16ch] font-display text-display font-light tracking-[var(--tracking-editorial)] text-bone-50">
        Where the identity is decided, before it is public.
      </h1>
      <p className="mt-8 max-w-xl text-lede text-bone-400">
        Nothing in the studio replaces the production mark until a decision is recorded. The
        provisional circle-B stays live in the meantime.
      </p>
      <div className="mt-16 grid gap-4 md:grid-cols-3">
        {ROOMS.map((r) => (
          <Link
            key={r.href}
            href={r.href}
            className="group liquid-glass rounded-[22px] p-7 transition-transform duration-500 ease-settle hover:-translate-y-1"
          >
            <ConceptGlyph concept={lead} className="size-8 text-bone-300" />
            <h2 className="mt-10 font-display text-headline font-light text-bone-50">{r.title}</h2>
            <p className="mt-3 text-body-sm text-bone-400">{r.body}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
