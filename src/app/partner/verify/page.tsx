import Link from "next/link";
import { VerifyCode } from "@/components/partner/verify-code";
import { requirePartner } from "@/lib/auth/session";
import { partnerCredentials } from "@/lib/data";
import { CREDENTIAL_OUTCOME_LABEL } from "@/lib/data/ops/launch";
import { formatDateTime } from "@/lib/format";

export const metadata = { title: "Check a member code" };

/**
 * Where a partner confirms a Biluxr member at the desk. The member issues a
 * one-time code (their consent); the partner learns only what the benefit
 * needs. Every check is recorded.
 */
export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const identity = await requirePartner();
  const { code } = await searchParams;
  const recent = await (await partnerCredentials(identity)).recent().catch(() => []);
  return (
    <div className="grid gap-10">
      <div>
        <p className="text-label text-bone-500">
          <Link href="/partner" className="hover:text-bone-300">
            Partner portal
          </Link>
        </p>
        <h1 className="mt-2 font-display text-headline font-light text-bone-50">
          Check a member code
        </h1>
        <p className="mt-3 max-w-xl text-body-sm text-bone-400">
          Ask the member to show a one-time code from their Biluxr app, or scan its QR code.
        </p>
      </div>
      <VerifyCode initialCode={/^[A-Za-z0-9-]{0,20}$/.test(code ?? "") ? (code ?? "") : ""} />
      {recent.length > 0 && (
        <section>
          <h2 className="text-label text-bone-500">Your recent checks</h2>
          <ul className="mt-3 grid gap-1 text-body-sm text-bone-300">
            {recent.map((r) => (
              <li key={r.at}>
                {formatDateTime(r.at, "America/New_York")} · {CREDENTIAL_OUTCOME_LABEL[r.outcome]}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
