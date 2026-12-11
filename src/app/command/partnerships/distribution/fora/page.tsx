import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import {
  ALTERNATIVE_HOST,
  ANSWER_CLASSES,
  evaluateFora,
  FORA_QUESTIONS,
  parseForaAnswers,
} from "@/lib/outreach/fora-evaluation";

export const metadata = { title: "Fora reply evaluation" };

const VERDICT = {
  awaiting: { tone: "neutral", label: "Awaiting deciding answers" },
  switch: { tone: "negative", label: `Switch to ${ALTERNATIVE_HOST}` },
  counsel: { tone: "attention", label: "Counsel first" },
  negotiate: { tone: "attention", label: "Negotiate first" },
  fit: { tone: "positive", label: "Fits the model" },
} as const;

/**
 * Classifies Fora's written reply, question by question, and shows the
 * verdict the switch triggers give. The classification lives in the address
 * bar only; nothing is stored and nothing is sent or applied for.
 */
export default async function ForaEvaluationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireStaff();
  const answers = parseForaAnswers(await searchParams);
  const verdict = evaluateFora(answers);
  const v = VERDICT[verdict.kind];

  return (
    <CommandPage
      eyebrow={
        <Link href="/command/partnerships/distribution" className="hover:text-bone-300">
          Distribution networks
        </Link>
      }
      title="Fora reply evaluation"
      actions={<StatusPill tone={v.tone}>{v.label}</StatusPill>}
    >
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        When Fora answers the 14 numbered questions, classify each answer here. Points marked
        deciding move the route to {ALTERNATIVE_HOST} if they are incompatible. Classifications stay
        in this page&rsquo;s address only; save the link with the reply if you want to keep them.
      </p>

      <Panel title="Verdict" className="mb-6">
        <p className="text-body-sm text-bone-200" data-testid="fora-verdict">
          {verdict.detail}
        </p>
      </Panel>

      <form method="get">
        <Panel title="The 14 answers">
          <ol className="grid gap-3">
            {FORA_QUESTIONS.map((q) => (
              <li
                key={q.n}
                className="grid gap-3 rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)] lg:grid-cols-[minmax(0,1fr)_16rem]"
              >
                <div className="min-w-0 text-caption">
                  <p className="text-body-sm text-bone-100">
                    {q.n}. {q.topic}
                    {q.trigger && <span className="text-bone-500"> · deciding</span>}
                  </p>
                  <p className="mt-1 text-bone-400">Published so far: {q.published}</p>
                  <p className="text-bone-500">Compatible: {q.compatible}</p>
                  <p className="text-bone-500">Incompatible: {q.incompatible}</p>
                </div>
                <label className="grid content-start gap-1 text-caption text-bone-500">
                  <span>Classification for {q.n}</span>
                  <Select dense name={`q${q.n}`} defaultValue={answers[q.n] ?? "unanswered"}>
                    {ANSWER_CLASSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </label>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <Button type="submit">Evaluate</Button>
          </div>
        </Panel>
      </form>
    </CommandPage>
  );
}
