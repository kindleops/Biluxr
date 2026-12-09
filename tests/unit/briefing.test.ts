import { describe, expect, it } from "vitest";
import { composeBriefing, monthsMentioned } from "@/lib/concierge/briefing";

describe("journey briefing", () => {
  it("reads month ranges, including across the year end", () => {
    expect(monthsMentioned("Late Nov-early Dec")).toEqual([10, 11]);
    expect(monthsMentioned("December to February")).toEqual([11, 0, 1]);
    expect(monthsMentioned("Late April-early May")).toEqual([3, 4]);
  });

  it("marks confirmed items verified and research suggested", () => {
    const lines = composeBriefing({
      startsOn: "2027-04-29",
      endsOn: "2027-05-03",
      items: [
        { title: "Villa", status: "confirmed", startsAt: null, location: null },
        { title: "Dinner", status: "tentative", startsAt: null, location: null },
      ],
      benefits: [],
      market: {
        name: "Miami",
        seasons: "Dry season Dec–Apr.",
        events: [
          { name: "Grand Prix", months: "Late April-early May" },
          { name: "Art Week", months: "Late Nov-early Dec" },
        ],
      },
    });
    expect(lines.find((l) => l.title === "Villa")?.basis).toBe("verified");
    expect(lines.find((l) => l.title === "Dinner")?.basis).toBe("suggested");
    expect(lines.find((l) => l.title === "Grand Prix")?.basis).toBe("suggested");
    expect(lines.some((l) => l.title === "Art Week")).toBe(false);
  });
});
