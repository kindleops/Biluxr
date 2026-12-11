"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

/** Partnership Command sections. Each is a view over the same relationship records. */
export const SECTIONS = [
  { href: "/command/partnerships", label: "Overview" },
  { href: "/command/partnerships/opportunities", label: "Opportunities" },
  { href: "/command/partnerships/pipeline", label: "Pipeline" },
  { href: "/command/partnerships/distribution", label: "Distribution networks" },
  { href: "/command/partnerships/direct", label: "Direct providers" },
  { href: "/command/partnerships/strategic", label: "Strategic accounts" },
  { href: "/command/partnerships/referrals", label: "Referral relationships" },
  { href: "/command/partnerships/review", label: "Founder review" },
  { href: "/command/partnerships/outreach", label: "Outreach" },
  { href: "/command/partnerships/outreach/batches", label: "Outreach batches" },
  { href: "/command/partnerships/negotiations", label: "Negotiations" },
  { href: "/command/partnerships/agreements", label: "Agreements" },
  { href: "/command/partnerships/integrations", label: "Integrations" },
  { href: "/command/partnerships/benefits", label: "Member benefits" },
  { href: "/command/partnerships/coverage", label: "Market coverage" },
  { href: "/command/partnerships/intelligence", label: "Commercial intelligence" },
] as const;

export function PartnershipSectionNav() {
  const pathname = usePathname();
  const active = (href: string) =>
    href === "/command/partnerships"
      ? pathname === href
      : pathname === href ||
        (pathname.startsWith(`${href}/`) &&
          !(href.endsWith("/outreach") && pathname.startsWith(`${href}/batches`)));
  // A relationship record sits under Opportunities.
  const onRecord =
    /^\/command\/partnerships\/[0-9a-f-]{36}/.test(pathname) || pathname.endsWith("/new");
  return (
    <nav
      aria-label="Partnership Command"
      className="-mx-4 overflow-x-auto border-b border-white/[0.05] px-4 sm:-mx-8 sm:px-8"
    >
      <ul className="flex min-w-max gap-1">
        {SECTIONS.map((s) => {
          const on = active(s.href) || (onRecord && s.href.endsWith("/opportunities"));
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "block border-b px-3 py-3 text-caption whitespace-nowrap transition-colors",
                  on
                    ? "border-bone-200 text-bone-50"
                    : "border-transparent text-bone-500 hover:text-bone-200",
                )}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
