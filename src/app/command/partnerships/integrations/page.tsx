import Link from "next/link";
import { CommandPage, Panel } from "@/components/command/page";
import { StatusPill } from "@/components/ui/status";
import { requireStaff } from "@/lib/auth/session";
import { commercialOps } from "@/lib/data";
import { STAGE_LABEL } from "@/lib/domain/network";
import { descriptors, effectiveStatus } from "@/lib/suppliers/registry";
import {
  ADAPTER_STATUS_LABEL,
  AVAILABILITY_CLASSES,
  AVAILABILITY_DESCRIPTION,
  AVAILABILITY_LABEL,
  CAPABILITY_LABEL,
  type AdapterStatus,
} from "@/lib/suppliers/types";

export const metadata = { title: "Integrations" };

const TONE: Record<AdapterStatus, "positive" | "attention" | "muted"> = {
  operational: "positive",
  manual: "positive",
  test_only: "muted",
  credentials_required: "attention",
  agreement_required: "attention",
  not_started: "muted",
};

export default async function IntegrationsPage() {
  const identity = await requireStaff();
  const rows = await (await commercialOps(identity)).portfolio();
  const byRef = new Map(rows.filter((r) => r.researchRef).map((r) => [r.researchRef!, r]));
  const all = descriptors().map((d) => ({
    d,
    status: effectiveStatus(d),
    rel: d.researchRef ? byRef.get(d.researchRef) : undefined,
  }));
  const manual = all.filter((x) => x.d.status === "manual");
  const programs = all.filter((x) => x.d.status !== "manual");
  const inIntegration = rows.filter((r) => r.stage === "integration" || r.stage === "active");

  return (
    <CommandPage eyebrow="Partnership Command" title="Integrations">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Every way Biluxr reaches a supplier, through one contract: search, availability, quote,
        rates, benefits, reservation, confirmation, cancellation, refund, change, messaging,
        documents and webhooks. Every call carries its source and freshness, and goes through the
        same timeouts, retries, rate limits, idempotency and audit. No API connection is live today:
        fulfilment is by the concierge desk, and each API below states what it needs.
      </p>

      <Panel title="How reliable is what members see" className="mb-6">
        <ol className="grid gap-2 px-4 py-4 text-body-sm sm:grid-cols-2 lg:grid-cols-3">
          {AVAILABILITY_CLASSES.map((c, i) => (
            <li key={c} className="grid gap-0.5">
              <span className="text-bone-100">
                {i + 1}. {AVAILABILITY_LABEL[c]}
              </span>
              <span className="text-caption text-bone-400">{AVAILABILITY_DESCRIPTION[c]}</span>
            </li>
          ))}
        </ol>
        <p className="border-t border-white/[0.05] px-4 py-3 text-caption text-bone-500">
          Nothing is shown as bookable unless a connected, contracted integration supports it. Today
          no integration does.
        </p>
      </Panel>

      <Panel title={`Concierge desk · ${manual.length}`} className="mb-6">
        <ul className="grid gap-px sm:grid-cols-2">
          {manual.map(({ d, status }) => (
            <li key={d.id} className="grid gap-1 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-body-sm text-bone-100">{d.name}</span>
                <StatusPill tone={TONE[status]}>{ADAPTER_STATUS_LABEL[status]}</StatusPill>
              </div>
              <span className="text-caption text-bone-500">
                By {d.method} · {d.capabilities.map((c) => CAPABILITY_LABEL[c]).join(", ")}
              </span>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={`Supplier APIs · ${programs.length}`} className="mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[60rem] text-left text-body-sm">
            <thead className="text-label text-bone-500">
              <tr className="border-b border-white/[0.05]">
                <th className="px-4 py-3 font-normal">Integration</th>
                <th className="px-3 py-3 font-normal">Capabilities</th>
                <th className="px-3 py-3 font-normal">What it needs</th>
                <th className="px-3 py-3 font-normal">Relationship</th>
                <th className="px-4 py-3 font-normal">Status</th>
              </tr>
            </thead>
            <tbody>
              {programs.map(({ d, status, rel }) => (
                <tr key={d.id} className="border-b border-white/[0.04] align-top last:border-0">
                  <td className="px-4 py-3">
                    <p className="text-bone-50">{d.name}</p>
                    <p className="text-caption text-bone-500">
                      {d.method} · timeout {d.timeoutMs / 1000}s · {d.rateLimitPerMinute}/min
                    </p>
                    {d.docsUrl && (
                      <a
                        href={d.docsUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-caption text-bone-400 hover:underline"
                      >
                        Programme page
                      </a>
                    )}
                  </td>
                  <td className="max-w-[14rem] px-3 py-3 text-caption text-bone-400">
                    {d.capabilities.map((c) => CAPABILITY_LABEL[c]).join(", ")}
                  </td>
                  <td className="max-w-[22rem] px-3 py-3">
                    <ul className="grid list-disc gap-1 pl-4 text-caption text-bone-300">
                      {d.requirements.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-3 py-3 text-caption">
                    {rel ? (
                      <Link
                        href={`/command/partnerships/${rel.id}`}
                        className="text-bone-200 hover:underline"
                      >
                        {STAGE_LABEL[rel.stage]}
                      </Link>
                    ) : (
                      <span className="text-bone-500">Not in the register</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill tone={TONE[status]}>{ADAPTER_STATUS_LABEL[status]}</StatusPill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-white/[0.05] px-4 py-3 text-caption text-bone-500">
          Credentials are held only in the server environment, one set per integration; this page
          shows whether they are present, never their values. A test implementation exists for
          development and is refused in production.
        </p>
      </Panel>

      <Panel title={`Relationships in integration or active · ${inIntegration.length}`}>
        {inIntegration.length === 0 ? (
          <p className="px-4 py-4 text-body-sm text-bone-500">None yet.</p>
        ) : (
          <ul className="grid gap-px">
            {inIntegration.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-baseline justify-between gap-3 px-4 py-3"
              >
                <Link
                  href={`/command/partnerships/${r.id}`}
                  className="text-body-sm text-bone-100 hover:underline"
                >
                  {r.organization}
                </Link>
                <span className="text-caption text-bone-400">
                  {STAGE_LABEL[r.stage]} · method {r.program?.integrationMethod ?? "not recorded"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </CommandPage>
  );
}
