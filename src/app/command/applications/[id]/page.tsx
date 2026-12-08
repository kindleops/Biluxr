import Link from "next/link";
import { notFound } from "next/navigation";
import {
  addApplicationNoteAction,
  assignApplicationOwnerAction,
  transitionApplicationAction,
} from "@/app/command/membership-actions";
import { ActionForm } from "@/components/ui/action-form";
import { CommandPage, KeyValue, Panel } from "@/components/command/page";
import { Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { membershipOps } from "@/lib/data";
import { NotFoundError } from "@/lib/data/repository";
import {
  APPLICATION_STATUS_LABEL,
  APPLICATION_TONE,
  APPLICATION_TRANSITIONS,
} from "@/lib/domain/membership";
import type { ApplicationStatus } from "@/lib/domain/types";
import { formatDateTime, formatRelative } from "@/lib/format";

export const metadata = { title: "Application" };

const QUESTIONS: Record<string, string> = {
  lifeInMotion: "How does your life move?",
  whatWouldHelp: "What would make it easier?",
};

const STEP: Partial<
  Record<
    ApplicationStatus,
    { label: string; variant: "primary" | "secondary" | "danger" | "quiet" }
  >
> = {
  in_review: { label: "Begin review", variant: "secondary" },
  info_requested: { label: "Request information", variant: "secondary" },
  introduction_scheduled: { label: "Schedule an introduction", variant: "secondary" },
  approved: { label: "Approve", variant: "primary" },
  waitlisted: { label: "Waitlist", variant: "quiet" },
  declined: { label: "Decline", variant: "danger" },
  withdrawn: { label: "Mark withdrawn", variant: "quiet" },
};

const INTENT: Record<string, string> = {
  individual: "Individual",
  household: "Household",
  family: "Family",
  private_office: "Private office",
};

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const identity = await requireStaff();
  const ops = await membershipOps(identity);
  const d = await ops.applicationDetail(id).catch((e) => {
    if (e instanceof NotFoundError) notFound();
    throw e;
  });
  const a = d.application;
  const next = APPLICATION_TRANSITIONS[a.status].filter((s) => s !== "conversation");
  const staffName = (sid: string | null) => d.staff.find((s) => s.id === sid)?.name ?? null;

  return (
    <CommandPage
      eyebrow={
        <Link href="/command/applications" className="hover:text-bone-200">
          ← Applications
        </Link>
      }
      title={
        <span className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {a.fullName}
          <StatusPill tone={APPLICATION_TONE[a.status]}>
            {APPLICATION_STATUS_LABEL[a.status]}
          </StatusPill>
        </span>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="grid content-start gap-6">
          {a.foundingCandidate && (
            <p className="rounded-lg bg-sable-500/[0.06] px-4 py-3 text-body-sm text-sable-300 shadow-[inset_0_0_0_1px_rgb(194_171_130/0.25)]">
              Founding candidate
              {d.invitation
                ? ` — arrived with a ${d.invitation.kind} invitation from ${d.invitation.senderDisplay ?? "Biluxr"}`
                : ""}
              .
            </p>
          )}
          {a.status === "info_requested" && a.infoRequest && (
            <Panel title="Waiting on the applicant">
              <p className="text-body-sm text-bone-200">{a.infoRequest}</p>
              <p className="mt-2 text-caption text-bone-500">
                Nothing is sent from Command. Ask by their preferred channel, then record their
                reply as a note.
              </p>
            </Panel>
          )}
          {a.introductionAt && (
            <Panel title="Introduction">
              <p className="text-body-sm text-bone-100">{formatDateTime(a.introductionAt)}</p>
            </Panel>
          )}
          {Object.entries(a.answers).map(([k, v]) => (
            <Panel key={k} title={QUESTIONS[k] ?? k}>
              <p className="text-body whitespace-pre-line text-bone-100">{v}</p>
            </Panel>
          ))}
          {a.introduction && (
            <Panel title="In their own words">
              <p className="text-body whitespace-pre-line text-bone-100">{a.introduction}</p>
            </Panel>
          )}

          <Panel title="Private notes">
            {d.notes.length > 0 ? (
              <ol className="mb-5 grid gap-4">
                {d.notes.map((n) => (
                  <li
                    key={n.id}
                    className="grid gap-1 border-b border-white/[0.05] pb-4 last:border-0 last:pb-0"
                  >
                    <p className="text-body-sm whitespace-pre-line text-bone-100">{n.body}</p>
                    <p className="text-caption text-bone-500">
                      {n.author?.name ?? "Staff"} · {formatRelative(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mb-4 text-body-sm text-bone-500">
                No notes yet. Notes are never shown to the applicant.
              </p>
            )}
            <ActionForm
              action={addApplicationNoteAction}
              hidden={{ applicationId: a.id }}
              submit="Add note"
            >
              <label htmlFor="note-body" className="sr-only">
                Note
              </label>
              <Textarea
                id="note-body"
                name="body"
                rows={3}
                className="min-h-20 text-body-sm"
                placeholder="What you learned, what they asked, what comes next…"
              />
            </ActionForm>
          </Panel>

          <Panel title="History">
            <ol className="grid gap-2.5">
              {d.events.map((e) => (
                <li key={e.id} className="grid grid-cols-[10.5rem_1fr] gap-3 text-body-sm">
                  <span className="font-mono text-caption text-bone-500 tabular-nums">
                    {formatDateTime(e.createdAt)}
                  </span>
                  <span className="text-bone-300">
                    {e.kind === "submitted" && "Application submitted"}
                    {e.kind === "invitation_linked" && `Invitation accepted (${e.note})`}
                    {e.kind === "owner_assigned" && `Owner: ${staffName(e.note) ?? "unassigned"}`}
                    {(e.kind === "status_changed" ||
                      e.kind === "info_requested" ||
                      e.kind === "introduction_scheduled") &&
                      `${e.fromStatus ? APPLICATION_STATUS_LABEL[e.fromStatus] : "—"} → ${e.toStatus ? APPLICATION_STATUS_LABEL[e.toStatus] : "—"}`}
                    {e.actorId && staffName(e.actorId) ? (
                      <span className="text-bone-500"> · {staffName(e.actorId)}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <aside className="grid content-start gap-6">
          <Panel title="Next step">
            {next.length === 0 ? (
              <p className="text-body-sm text-bone-400">
                {a.status === "approved"
                  ? "Approved. They become a member when they first sign in with this email; activate the membership from their record."
                  : "This application is closed."}
              </p>
            ) : (
              <div className="grid gap-5">
                {next.map((to) => (
                  <ActionForm
                    key={to}
                    action={transitionApplicationAction}
                    hidden={{ applicationId: a.id, to }}
                    submit={STEP[to]?.label ?? APPLICATION_STATUS_LABEL[to]}
                    variant={STEP[to]?.variant ?? "secondary"}
                    pendingLabel="Saving"
                  >
                    {to === "info_requested" && (
                      <Textarea
                        name="infoRequest"
                        rows={2}
                        className="min-h-16 text-body-sm"
                        placeholder="What do you need to know?"
                        aria-label="Information needed"
                      />
                    )}
                    {to === "introduction_scheduled" && (
                      <Input
                        type="datetime-local"
                        name="introductionAt"
                        dense
                        aria-label="Introduction date and time"
                      />
                    )}
                    {(to === "approved" || to === "declined" || to === "waitlisted") && (
                      <Input
                        name="note"
                        dense
                        placeholder="Internal note (optional)"
                        aria-label="Internal note"
                      />
                    )}
                  </ActionForm>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Relationship owner">
            <ActionForm
              action={assignApplicationOwnerAction}
              hidden={{ applicationId: a.id }}
              submit="Assign"
              inline
            >
              <div className="min-w-0 flex-1">
                <Select name="ownerId" defaultValue={a.ownerId ?? ""} dense aria-label="Owner">
                  <option value="">Unassigned</option>
                  {d.staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </ActionForm>
          </Panel>

          <Panel title="Applicant">
            <KeyValue
              items={[
                ["Email", a.email],
                ["Phone", a.phone],
                ["Prefers", a.preferredContact ? a.preferredContact.replace("_", " ") : null],
                ["Lives in", a.city],
                ["Market", a.marketSlug],
                ["Membership", a.membershipIntent ? INTENT[a.membershipIntent] : null],
                ["Destinations", a.destinations.length ? a.destinations.join(", ") : null],
                ["Interests", a.interests.length ? a.interests.join(", ") : null],
                ["Occupation", a.occupation],
                ["Heard via", a.referralSource],
                ["Referred by", a.referralName],
                ["Invitation", a.invitationCode],
                ["Submitted", formatDateTime(a.submittedAt)],
                ["Decided", a.decidedAt ? formatDateTime(a.decidedAt) : null],
              ]}
            />
          </Panel>
        </aside>
      </div>
    </CommandPage>
  );
}
