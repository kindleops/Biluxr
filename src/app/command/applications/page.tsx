import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { staffRepository } from "@/lib/data";
import {
  APPLICATION_STATUS_LABEL,
  APPLICATION_TONE,
  OPEN_APPLICATION_STATUSES,
} from "@/lib/domain/membership";
import { formatRelative } from "@/lib/format";
import { setInquiryHandledAction } from "../actions";

const TOPIC_LABEL = {
  membership: "Membership",
  consultation: "Conversation with the founder",
  introduction: "Introduction",
  partnership: "Partnership",
  press: "Press",
  other: "Other",
} as const;

export const metadata = { title: "Applications" };

export default async function ApplicationsPage() {
  const identity = await requireStaff();
  const repo = await staffRepository(identity);
  const [applications, partners, inquiries] = await Promise.all([
    repo.listApplications(),
    repo.listPartnerApplications(),
    repo.listInquiries(),
  ]);
  const openInquiries = inquiries.filter((i) => !i.handled);
  const open = applications.filter((a) => OPEN_APPLICATION_STATUSES.includes(a.status));
  const decided = applications.filter((a) => !open.includes(a));

  const list = (items: typeof applications) => (
    <ul className="grid gap-px overflow-hidden rounded-lg bg-white/[0.05]">
      {items.map((a) => (
        <li
          key={a.id}
          className="relative grid gap-1 bg-ink-950 px-4 py-3.5 hover:bg-ink-900 sm:grid-cols-[1.4fr_1fr_1fr_8rem] sm:items-center sm:gap-4"
        >
          <Link
            href={`/command/applications/${a.id}`}
            className="text-body-sm text-bone-50 after:absolute after:inset-0"
          >
            {a.fullName}
            {a.invitationCode && <span className="ml-2 text-caption text-sable-400">Invited</span>}
            {a.foundingCandidate && (
              <span className="ml-2 text-caption text-bone-400">Founding candidate</span>
            )}
          </Link>
          <span className="text-caption text-bone-400">
            {a.city}
            {a.occupation ? ` · ${a.occupation}` : ""}
          </span>
          <StatusPill tone={APPLICATION_TONE[a.status]}>
            {APPLICATION_STATUS_LABEL[a.status]}
          </StatusPill>
          <span className="text-caption text-bone-500 sm:text-right">
            {formatRelative(a.submittedAt)}
          </span>
        </li>
      ))}
    </ul>
  );

  return (
    <CommandPage eyebrow="Command" title="Applications">
      <section aria-labelledby="open-apps">
        <h2 id="open-apps" className="text-label mb-3 text-bone-400">
          To review ({open.length})
        </h2>
        {open.length ? (
          list(open)
        ) : (
          <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
            <EmptyState
              compact
              title="Nothing to review."
              body="New applications from the website arrive here."
            />
          </div>
        )}
      </section>
      {decided.length > 0 && (
        <section aria-labelledby="decided-apps" className="mt-10">
          <h2 id="decided-apps" className="text-label mb-3 text-bone-400">
            Decided
          </h2>
          {list(decided)}
        </section>
      )}
      <section aria-labelledby="inquiries" className="mt-10" data-testid="inquiries">
        <Panel title={`Inquiries from the contact form (${openInquiries.length} open)`}>
          {inquiries.length === 0 ? (
            <p className="text-body-sm text-bone-500">None yet.</p>
          ) : (
            <ul className="grid gap-4">
              {inquiries.map((i) => (
                <li key={i.id} className="grid gap-1" data-testid="inquiry">
                  <p className="text-body-sm text-bone-100">
                    {i.name} <span className="text-bone-500">· {TOPIC_LABEL[i.topic]}</span>
                    {i.handled && <span className="ml-2 text-caption text-bone-600">Handled</span>}
                  </p>
                  <p className="text-caption text-bone-400">{i.message}</p>
                  <div className="flex items-center gap-3 text-caption text-bone-600">
                    <span>
                      {i.email} · {formatRelative(i.createdAt)}
                    </span>
                    <form action={setInquiryHandledAction}>
                      <input type="hidden" name="id" value={i.id} />
                      <input type="hidden" name="handled" value={i.handled ? "false" : "true"} />
                      <button
                        type="submit"
                        className="underline underline-offset-4 hover:text-bone-200"
                      >
                        {i.handled ? "Reopen" : "Mark handled"}
                      </button>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>
      <section aria-labelledby="partner-apps" className="mt-10">
        <Panel title={`Partner introductions (${partners.length})`}>
          {partners.length === 0 ? (
            <p className="text-body-sm text-bone-500">None yet.</p>
          ) : (
            <ul className="grid gap-4">
              {partners.map((p) => (
                <li key={p.id} className="grid gap-1">
                  <p className="text-body-sm text-bone-100">
                    {p.organization}{" "}
                    <span className="text-bone-500">
                      · {p.contactName} · {p.city}
                    </span>
                  </p>
                  <p className="text-caption text-bone-400">{p.message}</p>
                  <p className="text-caption text-bone-600">
                    {p.email} · {formatRelative(p.submittedAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </section>
    </CommandPage>
  );
}
