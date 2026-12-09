/**
 * A journey briefing, prepared when the member asks for it. Every line says
 * whether it is verified (confirmed by a provider, or a benefit under a
 * signed agreement) or suggested (from Biluxr's research, not checked for
 * these dates). Nothing is sent proactively and nothing is booked.
 */
import type { JourneyItem, MyBenefit } from "@/lib/domain/types";

export interface BriefingLine {
  kind: "confirmed" | "arranging" | "benefit" | "event" | "season";
  basis: "verified" | "suggested";
  title: string;
  detail: string | null;
}

export interface BriefingInput {
  startsOn: string | null;
  endsOn: string | null;
  items: Pick<JourneyItem, "title" | "status" | "startsAt" | "location">[];
  benefits: MyBenefit[];
  market: {
    name: string;
    seasons?: string;
    events?: { name: string; months: string; note?: string }[];
  } | null;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Months (0–11) a free-text range like "Late Nov-early Dec" mentions, inclusive. */
export function monthsMentioned(text: string): number[] {
  const found = [
    ...text.toLowerCase().matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g),
  ]
    .map((m) => MONTHS.indexOf(m[1]!))
    .filter((i) => i >= 0);
  if (found.length < 2) return found;
  const [a, b] = [found[0]!, found[found.length - 1]!];
  const out: number[] = [];
  for (let i = a; ; i = (i + 1) % 12) {
    out.push(i);
    if (i === b || out.length > 12) break;
  }
  return out;
}

function journeyMonths(startsOn: string | null, endsOn: string | null): number[] {
  if (!startsOn) return [];
  const s = new Date(`${startsOn}T00:00:00Z`);
  const e = new Date(`${endsOn ?? startsOn}T00:00:00Z`);
  const out = new Set<number>();
  for (let d = new Date(s); d <= e && out.size < 12; d.setUTCDate(d.getUTCDate() + 7))
    out.add(d.getUTCMonth());
  out.add(e.getUTCMonth());
  return [...out];
}

export function composeBriefing(input: BriefingInput): BriefingLine[] {
  const lines: BriefingLine[] = [];
  for (const it of input.items) {
    if (it.status === "cancelled") continue;
    lines.push({
      kind: it.status === "confirmed" ? "confirmed" : "arranging",
      basis: it.status === "confirmed" ? "verified" : "suggested",
      title: it.title,
      detail:
        it.status === "confirmed"
          ? "Confirmed by the provider."
          : "Still being arranged — not confirmed.",
    });
  }
  for (const b of input.benefits) {
    lines.push({
      kind: "benefit",
      basis: "verified",
      title: `${b.title} · ${b.partner}`,
      detail:
        [b.availabilityDependent && "Subject to availability", b.restrictions]
          .filter(Boolean)
          .join(" · ") || null,
    });
  }
  const months = journeyMonths(input.startsOn, input.endsOn);
  if (input.market && months.length) {
    for (const ev of input.market.events ?? []) {
      if (monthsMentioned(ev.months).some((m) => months.includes(m))) {
        lines.push({
          kind: "event",
          basis: "suggested",
          title: ev.name,
          detail: `Usually ${ev.months}. From Biluxr's research — dates and access not checked; ask your concierge.`,
        });
      }
    }
    if (input.market.seasons) {
      lines.push({
        kind: "season",
        basis: "suggested",
        title: `${input.market.name} at this time of year`,
        detail: input.market.seasons,
      });
    }
  }
  return lines;
}
