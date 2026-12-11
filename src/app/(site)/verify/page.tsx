import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { publicRepository } from "@/lib/data";
import { CARD_SERIAL, normalizeSerial } from "@/lib/domain/membership";

export const metadata: Metadata = {
  title: "Verify a credential",
  description: "Confirm that a Biluxr member credential is current.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * For hotels, venues and partners asked to recognise a member. It answers one
 * question — is this credential current? — and deliberately reveals no name,
 * contact or history. A Biluxr credential is not a payment card.
 */
export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ serial?: string }>;
}) {
  const { serial: raw } = await searchParams;
  const serial = raw ? normalizeSerial(raw) : "";
  const wellFormed = CARD_SERIAL.test(serial);
  // Serials are short; limit lookups per address so they cannot be enumerated.
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const check =
    serial && wellFormed
      ? await takeRateLimit(`verify:${ip}`, 20, 10 * 60_000)
      : { ok: true as const };
  const limited = !check.ok;
  const repo = serial && wellFormed && !limited ? await publicRepository() : null;
  const result = repo ? await repo.verifyCredential(serial).catch(() => null) : null;

  return (
    <section className="page-gutter content-max grid min-h-[80svh] content-center py-28 sm:py-36">
      <div className="mx-auto w-full max-w-lg">
        <p className="text-label text-bone-500">Credential verification</p>
        <h1 className="mt-6 font-display text-headline font-light text-bone-50">
          Is this credential current?
        </h1>
        <p className="mt-5 text-body text-bone-400">
          Enter the serial engraved on the reverse of a Biluxr credential. We confirm only whether
          it is current — never who holds it. A Biluxr credential identifies a member; it is not a
          payment card.
        </p>

        <form
          action="/verify"
          method="get"
          className="mt-10 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end"
        >
          <Field label="Serial" htmlFor="serial" hint="For example, BX-0000-XXXX">
            <Input
              id="serial"
              name="serial"
              defaultValue={serial}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              required
              className="font-mono tracking-[0.12em] uppercase"
            />
          </Field>
          <Button type="submit" variant="secondary" className="h-12">
            Verify
          </Button>
        </form>

        {serial && (
          <div role="status" aria-live="polite" className="mt-12 border-t border-white/10 pt-8">
            {limited ? (
              <p className="text-body text-bone-300">
                {rateLimitMessage(
                  check,
                  "Too many checks from this connection. Please try again in a few minutes.",
                )}
              </p>
            ) : !wellFormed ? (
              <p className="text-body text-bone-300">
                That does not look like a Biluxr serial. Serials read BX, four digits, then four
                letters or numbers.
              </p>
            ) : result?.valid ? (
              <div className="grid gap-2">
                <p className="text-label flex items-center gap-3 text-status-moss">
                  <span aria-hidden className="size-1.5 rounded-full bg-status-moss" />
                  Current
                </p>
                <p className="font-display text-title font-light text-bone-50">
                  {result.designation}
                  {result.memberSince ? `, since ${result.memberSince}` : ""}.
                </p>
                <p className="text-body-sm text-bone-500">Serial {serial}</p>
                <p className="mt-2 text-body-sm text-bone-400">
                  A current serial is not proof that the person presenting it is the member. To
                  honour a benefit, ask the member for a one-time code from their app and check it
                  in the{" "}
                  <Link
                    href="/partner/verify"
                    className="text-bone-200 underline underline-offset-4"
                  >
                    partner portal
                  </Link>
                  .
                </p>
              </div>
            ) : (
              <div className="grid gap-2">
                <p className="text-label text-bone-400">Not verified</p>
                <p className="text-body text-bone-300">
                  This credential is not current. It may have been replaced, or not yet activated.
                  Please do not extend member recognition on the basis of it.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
