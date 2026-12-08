import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BiluxrWordmark } from "@/components/brand/logo";
import { requireStaff } from "@/lib/auth/session";
import { appEnvironment, studioEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s · Biluxr Studio" },
  robots: { index: false, follow: false },
};

/**
 * Biluxr Studio — internal brand exploration. Never served in production
 * (404), and only to staff elsewhere. Nothing here is public brand guidance
 * until a decision is recorded in docs/BRAND-IDENTITY.md.
 */
export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  if (!studioEnabled()) notFound();
  await requireStaff("/studio");
  return (
    <div className="min-h-dvh bg-ink-950 text-bone-100">
      <header className="page-gutter z-nav sticky top-0 flex h-14 items-center justify-between gap-6 bg-ink-950/90 [box-shadow:inset_0_-1px_0_0_var(--line-subtle)] backdrop-blur-md">
        <Link href="/studio" className="flex items-center gap-3 text-bone-100">
          <BiluxrWordmark weight="light" className="h-3" />
          <span className="text-[0.625rem] tracking-[0.3em] text-bone-500 uppercase">Studio</span>
        </Link>
        <nav aria-label="Studio" className="flex items-center gap-5 text-body-sm text-bone-400">
          <Link href="/studio/identity" className="hover:text-bone-100">
            Identity
          </Link>
          <Link href="/studio/instrument" className="hover:text-bone-100">
            Instrument
          </Link>
          <Link href="/studio/card" className="hover:text-bone-100">
            Card
          </Link>
        </nav>
        <span className="hidden font-mono text-[0.625rem] tracking-[0.16em] text-status-amber uppercase sm:inline">
          Internal · {appEnvironment()}
        </span>
      </header>
      {children}
    </div>
  );
}
