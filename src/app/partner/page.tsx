import { respondAction, submitDocumentAction } from "@/app/partner/actions";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { requirePartner } from "@/lib/auth/session";
import { partnerRepository } from "@/lib/data";
import {
  DOCUMENT_KIND_LABEL,
  ENGAGEMENT_STATUS_LABEL,
  ENGAGEMENT_TONE,
  PROVIDER_STATUS_LABEL,
  canTransitionEngagement,
  documentExpiry,
} from "@/lib/domain/network";
import { PROVIDER_DOCUMENT_KINDS, type PartnerEngagement } from "@/lib/domain/types";
import { formatDateLong, formatMoney } from "@/lib/format";

export const metadata = { title: "Engagements" };

export default async function PartnerHome() {
  const identity = await requirePartner();
  const repo = await partnerRepository(identity);
  const [profile, engagements, documents] = await Promise.all([
    repo.profile(),
    repo.engagements(),
    repo.documents(),
  ]);

  if (!profile) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <h1 className="font-display text-headline font-light text-bone-50">No partner access.</h1>
        <p className="mt-4 text-body text-bone-400">
          This account is not linked to an active Biluxr partner. If you expected access, contact
          the person at Biluxr who works with you.
        </p>
      </div>
    );
  }

  const open = engagements.filter((e) => ["requested", "accepted", "quoted"].includes(e.status));
  const upcoming = engagements.filter((e) => e.status === "confirmed");
  const past = engagements.filter((e) => ["completed", "declined", "cancelled"].includes(e.status));

  return (
    <div className="grid gap-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-label text-bone-500">{profile.marketName ?? "Biluxr Network"}</p>
          <h1 className="mt-2 font-display text-[2rem] leading-tight font-light text-bone-50">
            {profile.name}
          </h1>
        </div>
        <StatusPill
          tone={
            profile.status === "approved" || profile.status === "preferred"
              ? "positive"
              : "attention"
          }
        >
          {PROVIDER_STATUS_LABEL[profile.status]}
        </StatusPill>
      </header>

      <Section title="Waiting on you" count={open.length} empty="Nothing is waiting on you.">
        {open.map((e) => (
          <EngagementCard key={e.id} e={e} actionable />
        ))}
      </Section>

      <Section title="Confirmed" count={upcoming.length} empty="No confirmed engagements.">
        {upcoming.map((e) => (
          <EngagementCard key={e.id} e={e} actionable />
        ))}
      </Section>

      {past.length > 0 && (
        <Section title="Past" count={past.length} empty="">
          {past.map((e) => (
            <EngagementCard key={e.id} e={e} />
          ))}
        </Section>
      )}

      <section aria-labelledby="docs" className="grid gap-4">
        <h2 id="docs" className="text-label text-bone-400">
          Documents
        </h2>
        {profile.vettingGaps.length > 0 && (
          <p className="text-body-sm text-status-amber">
            Biluxr still needs a current, verified{" "}
            {profile.vettingGaps.map((g) => DOCUMENT_KIND_LABEL[g].toLowerCase()).join(", ")}.
          </p>
        )}
        {documents.length > 0 && (
          <ul className="grid gap-px overflow-hidden rounded-lg bg-white/[0.05]">
            {documents.map((d) => {
              const expiry = documentExpiry(d);
              return (
                <li
                  key={d.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 bg-ink-900 px-4 py-3"
                >
                  <span className="text-body-sm text-bone-100">
                    {d.title} <span className="text-bone-500">· {DOCUMENT_KIND_LABEL[d.kind]}</span>
                    <span className="block text-caption text-bone-500">
                      {d.expiresOn ? `Expires ${formatDateLong(d.expiresOn)}` : "No expiry"}
                      {d.rejectionReason && ` · ${d.rejectionReason}`}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    {expiry === "expired" && <StatusPill tone="negative">Expired</StatusPill>}
                    {expiry === "expiring" && <StatusPill tone="attention">Renew soon</StatusPill>}
                    <StatusPill
                      tone={
                        d.status === "verified"
                          ? "positive"
                          : d.status === "rejected"
                            ? "negative"
                            : "attention"
                      }
                    >
                      {d.status === "verified"
                        ? "Verified"
                        : d.status === "rejected"
                          ? "Not accepted"
                          : "In review"}
                    </StatusPill>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <details className="rounded-lg bg-ink-900 px-4 py-3 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
          <summary className="cursor-pointer text-body-sm text-bone-200">Submit a document</summary>
          <ActionForm action={submitDocumentAction} submit="Submit for review" className="mt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Kind" htmlFor="pd-kind">
                <Select id="pd-kind" name="kind" dense>
                  {PROVIDER_DOCUMENT_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {DOCUMENT_KIND_LABEL[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Title" htmlFor="pd-title">
                <Input id="pd-title" name="title" dense required />
              </Field>
              <Field label="Issuer" htmlFor="pd-issuer" optional>
                <Input id="pd-issuer" name="issuer" dense />
              </Field>
              <Field label="Expires" htmlFor="pd-expires" optional>
                <Input id="pd-expires" name="expiresOn" type="date" dense />
              </Field>
            </div>
            <p className="text-caption text-bone-500">
              Record the details here; send the file to your Biluxr contact by your usual secure
              route. File upload is not yet available in the portal.
            </p>
          </ActionForm>
        </details>
      </section>

      <p className="border-t border-white/[0.06] pt-6 text-caption text-bone-500">
        You see only what each engagement needs. Member names appear only when a service requires
        one, such as a check-in or manifest.
      </p>
    </div>
  );
}

function Section({
  title,
  count,
  empty,
  children,
}: {
  title: string;
  count: number;
  empty: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-4">
      <h2 className="text-label flex items-baseline gap-3 text-bone-400">
        {title}
        <span className="font-mono text-caption text-bone-600">{count}</span>
      </h2>
      {count === 0 ? (
        <p className="text-body-sm text-bone-500">{empty}</p>
      ) : (
        <ul className="grid gap-3">{children}</ul>
      )}
    </section>
  );
}

function EngagementCard({ e, actionable = false }: { e: PartnerEngagement; actionable?: boolean }) {
  const can = (s: PartnerEngagement["status"]) =>
    actionable && canTransitionEngagement(e.status, s);
  return (
    <li className="rounded-lg bg-ink-900 p-5 shadow-[inset_0_0_0_1px_var(--line-subtle)]">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="font-mono text-caption text-bone-400">
          {e.reference}
          {e.serviceDate && (
            <span className="text-bone-200"> · {formatDateLong(e.serviceDate)}</span>
          )}
          {e.serviceWindow && ` · ${e.serviceWindow}`}
        </p>
        <StatusPill tone={ENGAGEMENT_TONE[e.status]}>
          {ENGAGEMENT_STATUS_LABEL[e.status]}
        </StatusPill>
      </div>
      <p className="mt-3 text-body text-bone-50">{e.brief}</p>
      <p className="mt-2 text-caption text-bone-500">
        {[
          `Guest: ${e.guestDisplay}`,
          e.partySize ? `Party of ${e.partySize}` : null,
          e.quote ? `Your quote ${formatMoney(e.quote)}` : null,
          e.confirmationReference ? `Your reference ${e.confirmationReference}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {actionable && (
        <div className="mt-4 grid gap-3 border-t border-white/[0.05] pt-4">
          {can("quoted") && (
            <ActionForm
              action={respondAction}
              hidden={{ engagementId: e.id, status: "quoted" }}
              submit="Send quote"
              inline
            >
              <div className="w-36">
                <Input
                  name="quote"
                  dense
                  inputMode="decimal"
                  aria-label="Quote (USD)"
                  placeholder="Amount, USD"
                />
              </div>
              <div className="min-w-48 flex-1">
                <Input
                  name="note"
                  dense
                  aria-label="Note to Biluxr"
                  placeholder="Note (optional)"
                />
              </div>
            </ActionForm>
          )}
          {can("confirmed") && (
            <ActionForm
              action={respondAction}
              hidden={{ engagementId: e.id, status: "confirmed" }}
              submit="Confirm"
              variant="primary"
              inline
            >
              <div className="w-44">
                <Input
                  name="confirmation"
                  dense
                  aria-label="Your confirmation reference"
                  placeholder="Your reference"
                />
              </div>
            </ActionForm>
          )}
          <div className="flex flex-wrap gap-2">
            {can("accepted") && (
              <ActionForm
                action={respondAction}
                hidden={{ engagementId: e.id, status: "accepted" }}
                submit="Accept"
                inline
              />
            )}
            {can("completed") && (
              <ActionForm
                action={respondAction}
                hidden={{ engagementId: e.id, status: "completed" }}
                submit="Mark complete"
                inline
              />
            )}
            {can("declined") && (
              <ActionForm
                action={respondAction}
                hidden={{ engagementId: e.id, status: "declined" }}
                submit="Decline"
                variant="ghost"
                inline
              />
            )}
          </div>
        </div>
      )}
    </li>
  );
}
