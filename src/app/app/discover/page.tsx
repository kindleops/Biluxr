import Link from "next/link";
import { MemberContainer, MemberPageHeader, SectionHeading } from "@/components/member/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { requireMember } from "@/lib/auth/session";
import { experienceMember, memberRepository } from "@/lib/data";
import type { DiscoveryItem, ProactivePreferences } from "@/lib/data/ops/experience";
import { DIVISION_LABEL } from "@/lib/domain/commercial";
import { formatDateLong, formatDateRange, formatDateTime } from "@/lib/format";
import { AVAILABILITY_DESCRIPTION, AVAILABILITY_LABEL } from "@/lib/suppliers/types";

export const metadata = { title: "Discover" };

/** Items in the divisions the member chose come first; otherwise by date. */
function arrange(items: DiscoveryItem[], prefs: ProactivePreferences) {
  const chosen = new Set<string>(prefs.divisions);
  return [...items].sort((a, b) => Number(chosen.has(b.division)) - Number(chosen.has(a.division)));
}

export default async function DiscoverPage() {
  const identity = await requireMember();
  const repo = await experienceMember(identity);
  const [items, prefs, profile] = await Promise.all([
    repo.discover(),
    repo.proactive(),
    memberRepository(identity).then((r) => r.profile()),
  ]);
  const tz = profile.profile.timezone;
  const arranged = arrange(items, prefs);

  return (
    <MemberContainer>
      <MemberPageHeader eyebrow="Discover" title="Chosen with you in mind." />
      <p className="-mt-6 mb-10 max-w-2xl text-body-sm text-bone-400">
        Each opportunity says how firm it is — from an idea worth exploring to a provider&rsquo;s
        confirmation for your dates. Nothing here is held or booked until your concierge confirms it
        with you.
      </p>

      <section aria-labelledby="opportunities">
        <SectionHeading>
          <span id="opportunities">Now</span>
        </SectionHeading>
        {arranged.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2" data-testid="discover-list">
            {arranged.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between gap-6 rounded-card bg-ink-900 p-6 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <div>
                  <p className="text-label text-bone-500">
                    {DIVISION_LABEL[item.division]}
                    {item.place && ` · ${item.place}`}
                  </p>
                  <h3 className="mt-4 font-display text-title font-light text-bone-50">
                    {item.title}
                  </h3>
                  {(item.startsOn || item.endsOn) && (
                    <p className="mt-1 text-caption text-bone-400">
                      {item.startsOn
                        ? formatDateRange(item.startsOn, item.endsOn)
                        : `Until ${formatDateLong(item.endsOn!)}`}
                    </p>
                  )}
                  <p className="mt-3 text-body-sm text-bone-300">{item.summary}</p>
                </div>
                <div className="grid gap-3">
                  <div className="border-t border-white/[0.06] pt-3">
                    <p className="text-caption text-bone-200" data-testid="availability-class">
                      {AVAILABILITY_LABEL[item.availabilityClass]}
                    </p>
                    <p className="mt-0.5 text-caption text-bone-500">
                      {AVAILABILITY_DESCRIPTION[item.availabilityClass]}
                      {item.availabilityClass === "verified" &&
                        item.verifiedAt &&
                        item.expiresAt &&
                        ` Checked ${formatDateTime(item.verifiedAt, tz)}; may change after ${formatDateTime(item.expiresAt, tz)}.`}
                      {item.availabilityClass === "indicative" &&
                        item.sourceLabel &&
                        ` Source: ${item.sourceLabel}.`}
                    </p>
                  </div>
                  <Link
                    href={`/app/concierge?brief=${encodeURIComponent(`I would like to know more about: ${item.title}`)}`}
                    className="text-caption text-bone-200 underline-offset-4 hover:underline"
                  >
                    Ask your concierge →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-card shadow-[inset_0_0_0_1px_var(--line-subtle)]">
            <EmptyState
              title="Nothing to show yet."
              body="Your concierge adds opportunities here only when they are real and suit your membership. Ask for anything in the meantime."
            />
          </div>
        )}
      </section>

      <section className="mt-14" aria-labelledby="suggestions">
        <SectionHeading>
          <span id="suggestions">Suggestions</span>
        </SectionHeading>
        <p className="max-w-2xl text-body-sm text-bone-400" data-testid="proactive-status">
          {prefs.proactiveEnabled
            ? `Biluxr may bring you up to ${prefs.maxPerMonth} ${prefs.maxPerMonth === 1 ? "opportunity" : "opportunities"} a month${prefs.emptyLegsEnabled ? ", including empty-leg flights from your airports" : ""}.`
            : "Suggestions are off: Biluxr will not bring you opportunities unless you ask."}{" "}
          <Link
            href="/app/profile#suggestions"
            className="text-bone-200 underline underline-offset-4"
          >
            Change
          </Link>
        </p>
      </section>
    </MemberContainer>
  );
}
