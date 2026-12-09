import type { Metadata } from "next";
import Link from "next/link";
import { BiluxrMark, BiluxrWordmark } from "@/components/brand/logo";
import { requirePartner } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: { default: "Partner portal", template: "%s · Biluxr partners" },
  robots: { index: false, follow: false },
};

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  await requirePartner();
  return (
    <div className="min-h-dvh bg-ink-950">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-8">
          <Link href="/partner" className="flex items-center gap-3 text-bone-100">
            <BiluxrMark decorative className="size-6" />
            <BiluxrWordmark weight="light" className="h-2.5" />
            <span className="text-label ml-1 text-bone-500">Partners</span>
          </Link>
          <div className="flex items-center gap-5">
            <Link href="/partner/verify" className="text-body-sm text-bone-300 hover:text-bone-50">
              Check a member code
            </Link>
            <form action="/auth/signout" method="post">
              <button type="submit" className="text-body-sm text-bone-400 hover:text-bone-100">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-4 pt-10 pb-24 sm:px-8">
        {children}
      </main>
    </div>
  );
}
