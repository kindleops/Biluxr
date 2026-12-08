"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

const HIDDEN_ON = ["/apply", "/contact", "/login", "/invitation"];

/**
 * On phones, once the opening has scrolled away, a single quiet way to apply
 * stays within reach — and steps aside near the footer, where the page's own
 * call to action takes over.
 */
export function MobileApplyBar() {
  const pathname = usePathname();
  const [shown, setShown] = useState(false);
  const hidden = HIDDEN_ON.some((p) => pathname.startsWith(p));

  useEffect(() => {
    if (hidden) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 900;
      setShown(y > window.innerHeight * 0.85 && !nearEnd);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [hidden, pathname]);

  if (hidden) return null;
  return (
    <div
      className={cn(
        "z-sticky fixed inset-x-3 transition-[transform,opacity] duration-500 ease-settle md:hidden",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
      )}
      style={{ bottom: "max(0.75rem, var(--safe-bottom))" }}
      aria-hidden={!shown}
    >
      <div className="liquid-glass liquid-glass-strong flex items-center justify-between gap-3 rounded-full py-2 pr-2 pl-5">
        <span className="text-caption text-bone-300">By application</span>
        <Link
          href="/apply"
          tabIndex={shown ? 0 : -1}
          className="inline-flex min-h-11 items-center rounded-full bg-bone-100 px-5 text-body-sm font-medium text-ink-950"
        >
          Request an invitation
        </Link>
      </div>
    </div>
  );
}
