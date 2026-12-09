import Link from "next/link";
import { CommandPage } from "@/components/command/page";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import {
  AGREEMENT_KIND_LABEL,
  AGREEMENT_STATUS_LABEL,
  AGREEMENT_TONE,
} from "@/lib/domain/commercial";
import { isoDateFromNow, formatDate } from "@/lib/format";

export const metadata = { title: "Agreements" };

export default async function AgreementsPage() {
  const identity = await requireStaff();
  const agreements = await (await commercialOps(identity)).agreements();
  const soon = isoDateFromNow(60);
  return (
    <CommandPage eyebrow="Partnership Command" title="Agreements">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Every agreement and where it stands. A signature is recorded only after counsel&rsquo;s
        review is on file and an administrator authorizes it; nothing here signs anything. No
        compliance or legal clearance is implied by a status.
      </p>
      {agreements.length === 0 ? (
        <div className="rounded-lg shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <EmptyState compact title="No agreements yet." />
        </div>
      ) : (
        <ul className="grid gap-px overflow-hidden rounded-lg bg-white/[0.05]">
          {agreements.map((a) => (
            <li
              key={a.id}
              className="relative flex flex-wrap items-center gap-x-4 gap-y-1 bg-ink-950 px-4 py-3 hover:bg-ink-900"
            >
              <Link
                href={`/command/partnerships/${a.prospectId}?tab=agreements`}
                className="min-w-0 flex-1 text-body-sm text-bone-100 after:absolute after:inset-0"
              >
                {a.organization} <span className="text-bone-500">· {a.title}</span>
              </Link>
              <span className="text-caption text-bone-500">{AGREEMENT_KIND_LABEL[a.kind]}</span>
              <span
                className={`text-caption ${a.expiresOn && a.expiresOn <= soon ? "text-status-amber" : "text-bone-500"}`}
              >
                {a.expiresOn ? `expires ${formatDate(a.expiresOn)}` : "no expiry set"}
              </span>
              <StatusPill tone={AGREEMENT_TONE[a.status]}>
                {AGREEMENT_STATUS_LABEL[a.status]}
              </StatusPill>
            </li>
          ))}
        </ul>
      )}
    </CommandPage>
  );
}
