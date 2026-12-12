import { Panel } from "@/components/command/page";
import type { operatingScorecard, ScoreRow } from "@/lib/launch/scorecard";

const SECTIONS = [
  ["supply", "Supply"],
  ["demand", "Demand"],
  ["operations", "Operations"],
  ["economics", "Economics"],
] as const;

/** The operating scorecard: records only; "no record" where none exists yet. */
export function Scorecard({
  card,
  demo,
}: {
  card: ReturnType<typeof operatingScorecard>;
  demo: boolean;
}) {
  return (
    <section className="mb-6" data-testid="scorecard">
      <h2 className="mb-1 font-display text-xl text-bone-50">Operating scorecard</h2>
      <p className="mb-3 max-w-3xl text-body-sm text-bone-400">
        From records only. Planned, simulated and hypothetical figures never appear here.
        {demo && (
          <span className="text-status-amber">
            {" "}
            Demo mode: these counts come from fictional demo data, not the business.
          </span>
        )}
      </p>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map(([key, title]) => (
          <Panel key={key} title={title}>
            <dl className="grid gap-2 text-caption" data-testid={`scorecard-${key}`}>
              {(card[key] as ScoreRow[]).map((r) => (
                <div key={r.label}>
                  <dt className="flex justify-between gap-3 text-bone-300">
                    <span>{r.label}</span>
                    <span className={r.value == null ? "text-bone-500" : "text-bone-50"}>
                      {r.value ?? "no record"}
                    </span>
                  </dt>
                  <dd className="text-bone-500">{r.source}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        ))}
      </div>
    </section>
  );
}
