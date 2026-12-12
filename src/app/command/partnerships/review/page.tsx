import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { launchOps } from "@/lib/data";
import { OUTREACH_STATUS_LABEL } from "@/lib/domain/commercial";
import type { OutreachStatus } from "@/lib/domain/types";
import { complianceStatus } from "@/lib/outreach/compliance";
import { firstWave, RESPONSE_PLAYBOOK } from "@/lib/outreach/first-wave";
import { PERMISSION_KINDS } from "@/lib/outreach/permissions";
import { followUpPlan, type PreparedDraft } from "@/lib/outreach/prepared";
import {
  opportunityFor,
  PRIORITY_CRITERIA,
  priorityScore,
  REFERRAL_PLAYS,
  SUPPLIER_PLAYS,
  type Play,
} from "@/lib/outreach/priorities";
import { PREPARED_SETS } from "@/lib/outreach/queue";
import { reviewChecks } from "@/lib/outreach/review";

export const metadata = { title: "Founder review" };

const SETS = ["batch1-suppliers", "batch1-providers", "batch1-referrals"] as const;
const CHECK_TONE = { clear: "positive", checks: "attention", blocked: "negative" } as const;
const CHECK_LABEL = { clear: "Clear", checks: "Checks to confirm", blocked: "Blocked" } as const;
const MESSAGE_TONE = {
  draft: "neutral",
  approved: "active",
  sent: "positive",
  cancelled: "muted",
} as const;

interface Recorded {
  status: OutreachStatus;
  batchId: string;
  batchName: string;
  authorized: boolean;
}

/**
 * Every message in batch one on one page, in priority order, with its quality
 * review and its recorded state. Reading this page grants nothing: approval,
 * batch authorization and follow-up authorization are recorded on the batch
 * screens, and commitments on the Activation Desk.
 */
export default async function FounderReviewPage() {
  const identity = await requireStaff();
  const ops = await launchOps(identity);
  const today = new Date().toISOString().slice(0, 10);

  // What the database holds for each prepared message (matched on set and rank).
  const recorded = new Map<string, Recorded>();
  for (const b of await ops.batches()) {
    const { messages } = await ops.batch(b.id);
    for (const m of messages) {
      const set = typeof m.brief?.set === "string" ? m.brief.set : null;
      if (!set || m.rank == null || m.status === "cancelled") continue;
      recorded.set(`${set}-${m.rank}`, {
        status: m.status,
        batchId: b.id,
        batchName: b.name,
        authorized: Boolean(b.authorizedAt),
      });
    }
  }

  const sections = SETS.map((set) => ({
    set,
    label: PREPARED_SETS[set].label,
    drafts: PREPARED_SETS[set].drafts
      .map((d) => {
        const opp = opportunityFor(d.organization);
        const checks = reviewChecks(d, today);
        return {
          d,
          opp,
          score: opp ? priorityScore(opp.scores) : 0,
          checks,
          status: complianceStatus(checks),
          rec: recorded.get(d.key) ?? null,
        };
      })
      .sort((a, b) => b.score - a.score),
  }));
  const all = sections.flatMap((s) => s.drafts);
  const wave = firstWave().map((w) => ({ ...w, rec: recorded.get(w.draft.key) ?? null }));
  const count = (f: (x: (typeof all)[number]) => boolean) => all.filter(f).length;

  return (
    <CommandPage eyebrow="Partnership Command" title="Founder review · batch one">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        All {all.length} messages, ranked by priority, with the final text, the quality checks and
        what has been recorded. Nothing on this page sends, approves or authorizes anything.
      </p>

      <div className="mb-6 grid gap-3 sm:grid-cols-5" data-testid="review-summary">
        {[
          ["Prepared", all.length],
          ["Blocked by a check", count((x) => x.status === "blocked")],
          ["Imported as drafts", count((x) => x.rec !== null)],
          ["Approved by a second person", count((x) => x.rec?.status === "approved")],
          ["Recorded as sent", count((x) => x.rec?.status === "sent")],
        ].map(([label, n]) => (
          <div
            key={label}
            className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
          >
            <p className="text-caption text-bone-500">{label}</p>
            <p className="mt-1 text-title text-bone-50">{n}</p>
          </div>
        ))}
      </div>

      <Panel title="First wave · five supplier introductions" className="mb-6">
        <p className="mb-3 max-w-3xl text-body-sm text-bone-400">
          Ready for your authorization, one message at a time: through the founder-led route once
          you adopt it, or a second person&rsquo;s approval and the batch authorization. None
          involves a payment, terms or an application. After sending, record each as sent with the
          sent-mail reference.
        </p>
        <ol className="grid gap-2" data-testid="first-wave">
          {wave.map((w, i) => (
            <li
              key={w.organization}
              className="rounded-md bg-ink-950 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
            >
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <span className="min-w-0">
                    <span className="text-body-sm text-bone-100">
                      {i + 1}. {w.organization}
                    </span>
                    <span className="block text-caption text-bone-500">
                      To {w.draft.recipientEmail ?? w.draft.recipientChannel} · {w.draft.subject}
                    </span>
                  </span>
                  {w.rec ? (
                    <StatusPill tone={MESSAGE_TONE[w.rec.status]}>
                      {OUTREACH_STATUS_LABEL[w.rec.status]}
                    </StatusPill>
                  ) : (
                    <StatusPill tone="muted">Prepared, not imported</StatusPill>
                  )}
                </summary>
                <div className="grid gap-4 border-t border-white/[0.05] px-4 py-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                  <pre className="min-w-0 font-sans text-body-sm whitespace-pre-wrap text-bone-200">
                    {w.draft.body}
                  </pre>
                  <dl className="grid content-start gap-2 text-caption">
                    {(
                      [
                        ["How to send", w.method],
                        ["Objective", w.objective],
                        ["Expected next step", w.expectedNext],
                        ["Payment or agreement now", w.commitmentNow],
                        ["Later, separately", w.commitmentLater],
                        ["Follow-up", w.followUp],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-bone-500">{k}</dt>
                        <dd className="text-bone-300">{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </details>
            </li>
          ))}
        </ol>
        <p className="mt-4 mb-1 text-caption text-bone-500">When a reply arrives</p>
        <ul className="grid gap-1 text-caption text-bone-300" data-testid="response-playbook">
          {RESPONSE_PLAYBOOK.map((r) => (
            <li key={r.reply}>
              <span className="text-bone-100">{r.reply}:</span> {r.action}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Six separate permissions" className="mb-6">
        <p className="mb-3 text-body-sm text-bone-400">
          Granting one never grants another. Agents work only at research and internal proposals;
          they hold none of these.
        </p>
        <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3" data-testid="permission-kinds">
          {PERMISSION_KINDS.map((k) => (
            <li
              key={k.id}
              className="rounded-md bg-ink-950 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
            >
              <p className="text-body-sm text-bone-100">
                {k.label} <span className="text-caption text-bone-500">· {k.level}</span>
              </p>
              <p className="mt-1 text-caption text-bone-400">{k.covers}</p>
              <p className="mt-1 text-caption text-bone-500">Granted by: {k.grantedBy}</p>
              <p className="text-caption text-bone-500">Recorded in: {k.recordedIn}</p>
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mb-6 grid gap-6 xl:grid-cols-2">
        <Plays title="Five supplier relationships first" plays={SUPPLIER_PLAYS} />
        <Plays title="Five referral relationships first" plays={REFERRAL_PLAYS} />
      </div>

      {sections.map((s) => (
        <Panel key={s.set} title={`${s.label} (${s.drafts.length})`} className="mb-6">
          <ol className="grid gap-2" data-testid={`review-${s.set}`}>
            {s.drafts.map(({ d, opp, score, checks, status, rec }) => (
              <li
                key={d.key}
                className="rounded-md bg-ink-950 shadow-[inset_0_0_0_1px_var(--line-subtle)]"
              >
                <details>
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="text-body-sm text-bone-100">{d.organization}</span>
                      <span className="block text-caption text-bone-500">
                        Priority {score}/100 · {d.recipientEmail ?? d.recipientChannel}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-2">
                      <StatusPill tone={CHECK_TONE[status]}>{CHECK_LABEL[status]}</StatusPill>
                      {rec ? (
                        <StatusPill tone={MESSAGE_TONE[rec.status]}>
                          {OUTREACH_STATUS_LABEL[rec.status]}
                        </StatusPill>
                      ) : (
                        <StatusPill tone="muted">Not imported</StatusPill>
                      )}
                    </span>
                  </summary>
                  <div className="grid gap-4 border-t border-white/[0.05] px-4 py-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
                    <div className="min-w-0">
                      <p className="text-caption text-bone-500">Subject</p>
                      <p className="mb-3 text-body-sm text-bone-100">{d.subject}</p>
                      <pre className="font-sans text-body-sm whitespace-pre-wrap text-bone-200">
                        {d.body}
                      </pre>
                    </div>
                    <div className="grid content-start gap-4 text-caption">
                      <Facts d={d} rec={rec} />
                      <div>
                        <p className="mb-1 text-bone-500">Quality checks</p>
                        <ul className="grid gap-1">
                          {checks.map((c) => (
                            <li key={c.key} className={c.ok ? "text-bone-400" : "text-bone-100"}>
                              {c.ok ? "✓" : c.severity === "blocker" ? "✕" : "•"} {c.label}
                              {c.detail && !c.ok && (
                                <span className="text-bone-500"> — {c.detail}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {opp && (
                        <div>
                          <p className="mb-1 text-bone-500">Priority basis</p>
                          <p className="mb-1 text-bone-400">{opp.basis}</p>
                          <ul className="grid grid-cols-[1fr_auto] gap-x-3 text-bone-500">
                            {PRIORITY_CRITERIA.map((c) => (
                              <li key={c.key} className="contents">
                                <span>{c.label}</span>
                                <span className="text-bone-300">{opp.scores[c.key]}/5</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {d.review && d.review.changes.length > 0 && (
                        <div>
                          <p className="mb-1 text-bone-500">
                            Revised in review ({d.review.reviewedOn})
                          </p>
                          <ul className="list-disc pl-4 text-bone-400">
                            {d.review.changes.map((c) => (
                              <li key={c}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ol>
        </Panel>
      ))}

      <p className="text-caption text-bone-500">
        To act: import a set on{" "}
        <Link
          className="underline underline-offset-4"
          href="/command/partnerships/outreach/batches"
        >
          Outreach batches
        </Link>{" "}
        (drafts only), have a second person approve each message, then authorize the batch with a
        note. Applications, terms, spending and signatures are separate items on the{" "}
        <Link className="underline underline-offset-4" href="/command/activation">
          Activation Desk
        </Link>
        .
      </p>
    </CommandPage>
  );
}

function Facts({ d, rec }: { d: PreparedDraft; rec: Recorded | null }) {
  return (
    <dl className="grid grid-cols-[7rem_1fr] gap-x-3 gap-y-1">
      <dt className="text-bone-500">Recipient</dt>
      <dd className="break-words text-bone-300">{d.recipientEmail ?? d.recipientChannel}</dd>
      <dt className="text-bone-500">Verified</dt>
      <dd className="text-bone-300">
        {d.contactVerifiedOn ?? "—"}
        {d.contactSource && (
          <>
            {" · "}
            <a className="underline underline-offset-4" href={d.contactSource} rel="noreferrer">
              source
            </a>
          </>
        )}
      </dd>
      <dt className="text-bone-500">Objective</dt>
      <dd className="text-bone-300">{d.objective}</dd>
      <dt className="text-bone-500">Follow-up</dt>
      <dd className="text-bone-300">{followUpPlan(d)}</dd>
      <dt className="text-bone-500">Owner</dt>
      <dd className="text-bone-300">{d.owner}</dd>
      <dt className="text-bone-500">Commitment</dt>
      <dd className="text-bone-300">{d.financialCommitment}</dd>
      <dt className="text-bone-500">Recorded</dt>
      <dd className="text-bone-300">
        {rec ? (
          <Link
            className="underline underline-offset-4"
            href={`/command/partnerships/outreach/batches/${rec.batchId}`}
          >
            {rec.batchName}
            {rec.authorized ? " (batch authorized)" : ""}
          </Link>
        ) : (
          "Prepared only"
        )}
      </dd>
    </dl>
  );
}

function Plays({ title, plays }: { title: string; plays: Play[] }) {
  return (
    <Panel title={title}>
      <ol className="grid gap-3" data-testid="plays">
        {plays.map((p, i) => (
          <li key={p.organization} className="text-caption">
            <p className="text-body-sm text-bone-100">
              {i + 1}. {p.organization}
            </p>
            <dl className="mt-1 grid grid-cols-[8.5rem_1fr] gap-x-3 gap-y-0.5">
              <dt className="text-bone-500">Next action</dt>
              <dd className="text-bone-300">{p.nextAction}</dd>
              <dt className="text-bone-500">Desired outcome</dt>
              <dd className="text-bone-300">{p.outcome}</dd>
              <dt className="text-bone-500">Negotiate for</dt>
              <dd className="text-bone-300">{p.negotiation}</dd>
              <dt className="text-bone-500">Alternative</dt>
              <dd className="text-bone-300">{p.alternative}</dd>
              <dt className="text-bone-500">Follow-up</dt>
              <dd className="text-bone-300">{p.followUp}</dd>
              <dt className="text-bone-500">Owner</dt>
              <dd className="text-bone-300">{p.owner}</dd>
            </dl>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
