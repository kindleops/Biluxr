import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { BiluxrMark, BiluxrWordmark } from "@/components/brand/logo";
import { LiquidSilk } from "@/components/motion/liquid-silk";
import { Arrow, LinkButton } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { publicRepository } from "@/lib/data";
import { formatDateLong } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";

export const metadata: Metadata = {
  title: "An invitation",
  robots: { index: false, follow: false },
  // The code is in the address; never send it on to another site.
  referrer: "no-referrer",
};

const DEFAULT_LETTER: Record<string, string> = {
  founder:
    "Biluxr is a private membership — one relationship for travel, stays, tables, access and every detail between. We are opening it to a small founding membership, and we would like you to be part of it.",
  staff:
    "Biluxr is a private membership — one relationship for travel, stays, tables, access and every detail between. We would be glad to introduce you to it.",
  member:
    "A member of Biluxr would like you to know about it: one relationship for travel, stays, tables, access and every detail between.",
};

export default async function InvitationPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // Limit lookups per address so codes cannot be enumerated.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const allowed = await rateLimit(`invitation:${ip}`, 30, 10 * 60_000);
  const repo = allowed ? await publicRepository() : null;
  const invitation = repo ? await repo.invitationPreview(code).catch(() => null) : null;
  if (invitation) await track("invitation.opened", { kind: invitation.kind });

  return (
    <main
      id="main"
      className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-ink-950 px-4 py-16"
    >
      <LiquidSilk tint="sable" intensity={0.7} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--color-ink-950)_85%)]"
      />

      {invitation ? (
        <article
          className="reveal relative w-full max-w-xl bg-paper-50 px-7 py-10 text-ink-900 shadow-[0_60px_120px_-40px_rgb(0_0_0/0.9),0_0_0_1px_rgb(20_18_14/0.06)] sm:px-14 sm:py-16"
          style={{ animationDuration: "1.2s" }}
        >
          <header className="flex items-center justify-between">
            <BiluxrWordmark weight="light" className="h-3 text-ink-900" />
            <BiluxrMark decorative className="size-7 text-ink-700/60" />
          </header>
          <p className="text-label mt-14 text-ink-700/70">
            {invitation.kind === "founder"
              ? "An invitation to the founding membership"
              : "An invitation"}
          </p>
          <h1 className="mt-6 font-display text-[2.1rem] leading-tight font-light text-ink-900 sm:text-[2.6rem]">
            {invitation.inviteeName ? (
              <>
                For <em>{invitation.inviteeName}.</em>
              </>
            ) : (
              <>For you.</>
            )}
          </h1>
          <div className="mt-10 grid gap-6 font-display text-[1.2rem] leading-relaxed font-light text-ink-800 sm:text-[1.3rem]">
            {invitation.personalMessage ? (
              <p className="whitespace-pre-line italic">{invitation.personalMessage}</p>
            ) : null}
            <p>{DEFAULT_LETTER[invitation.kind]}</p>
          </div>
          {invitation.senderDisplay && (
            <p className="mt-10 font-display text-title text-ink-900 italic">
              — {invitation.senderDisplay}
            </p>
          )}
          <div className="mt-14 border-t border-(--line-paper) pt-8">
            <p className="text-body-sm text-ink-700">
              There is no commitment in applying. Your application is read personally, and you will
              hear from us either way.
            </p>
            <div className="mt-8 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
              <LinkButton
                href={`/apply?invitation=${encodeURIComponent(code)}`}
                tone="paper"
                size="lg"
                trailing={<Arrow />}
              >
                Begin your application
              </LinkButton>
              <Link
                href="/membership"
                className="text-body-sm text-ink-800 underline decoration-black/25 underline-offset-[6px]"
              >
                About membership
              </Link>
            </div>
            <p className="mt-10 text-caption text-ink-700/70">
              This invitation is personal to you and remains open until{" "}
              {formatDateLong(invitation.expiresAt)}.
            </p>
          </div>
        </article>
      ) : (
        <article className="reveal relative w-full max-w-md text-center">
          <BiluxrMark decorative className="mx-auto size-10 text-bone-400" />
          <h1 className="mt-8 font-display text-headline font-light text-bone-50">
            This invitation is no longer open.
          </h1>
          <p className="mt-5 text-body text-bone-400">
            Invitations are personal and close after a time. If you believe this is a mistake, write
            to us and we will reply personally.
          </p>
          <div className="mt-10 flex justify-center gap-6">
            <LinkButton href="/contact" variant="secondary">
              Write to us
            </LinkButton>
            <LinkButton href="/" variant="quiet">
              Biluxr
            </LinkButton>
          </div>
        </article>
      )}
    </main>
  );
}
