import { CommandPage, Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { StatusPill } from "@/components/ui/status";
import { AGENT_TOOLS } from "@/lib/agents/tools";
import { requireStaff } from "@/lib/auth/session";
import { agentOps } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import {
  createIdentityAction,
  decideAgentActionAction,
  issueTokenAction,
  revokeTokenAction,
  setAgentsEnabledAction,
  setIdentityStatusAction,
} from "./actions";

export const metadata = { title: "Agents" };

export default async function AgentsPage() {
  const identity = await requireStaff();
  const isAdmin = identity.role === "admin";
  const o = await (await agentOps(identity)).overview();
  const pending = o.actions.filter((a) => a.status === "pending");

  return (
    <CommandPage eyebrow="Workforce" title="Agents">
      <p className="mb-6 max-w-3xl text-body-sm text-bone-400">
        Software agents work through one audited door with their own scoped, expiring tokens. They
        read portfolio facts — never member, contact or financial records — and anything they
        propose waits for a person. No agent is deployed by Biluxr today; this is the control
        surface for when one is.
      </p>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Emergency control">
          <div className="grid gap-3 px-4 py-4">
            <p className="flex items-center gap-3 text-body-sm text-bone-200">
              <StatusPill tone={o.enabled ? "attention" : "muted"}>
                {o.enabled ? "Agents enabled" : "Agents disabled"}
              </StatusPill>
              {o.enabled ? "Calls with a valid token are served." : "Every agent call is refused."}
            </p>
            {isAdmin && (
              <ActionForm
                action={setAgentsEnabledAction}
                hidden={{ enabled: o.enabled ? "false" : "true" }}
                submit={o.enabled ? "Disable all agents" : "Enable agents"}
                variant={o.enabled ? "secondary" : "ghost"}
                inline
              />
            )}
          </div>
        </Panel>
        <Panel title={`Waiting for a person · ${pending.length}`}>
          {pending.length === 0 ? (
            <p className="px-4 py-4 text-body-sm text-bone-500">No proposals.</p>
          ) : (
            <ul className="grid gap-3 px-4 py-4">
              {pending.map((a) => (
                <li key={a.id} className="grid gap-2 border-l border-white/[0.08] pl-3">
                  <p className="text-body-sm text-bone-100">
                    {a.organization ?? "—"}: {a.proposal}
                  </p>
                  <p className="text-caption text-bone-500">
                    {a.agentName} · {a.tool} · {formatDateTime(a.createdAt)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <ActionForm
                      action={decideAgentActionAction}
                      hidden={{ actionId: a.id, decision: "approved" }}
                      submit="Approve"
                      variant="secondary"
                      inline
                    />
                    <ActionForm
                      action={decideAgentActionAction}
                      hidden={{ actionId: a.id, decision: "rejected" }}
                      submit="Reject"
                      variant="ghost"
                      inline
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={`Identities · ${o.identities.length}`} className="mb-6">
        {o.identities.length === 0 ? (
          <p className="px-4 py-4 text-body-sm text-bone-500">No agent identities.</p>
        ) : (
          <ul className="grid gap-px">
            {o.identities.map((i) => (
              <li key={i.id} className="grid gap-2 px-4 py-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-body-sm text-bone-50">{i.name}</p>
                  <StatusPill tone={i.status === "active" ? "positive" : "muted"}>
                    {i.status}
                  </StatusPill>
                </div>
                <p className="text-caption text-bone-400">{i.purpose}</p>
                <p className="text-caption text-bone-500">
                  Level {i.permissionLevel} · {i.scopes.join(", ")} · {i.rateLimitPerHour}/hour
                  {i.revokedReason && ` · revoked: ${i.revokedReason}`}
                </p>
                {isAdmin && (
                  <>
                    <ul className="grid gap-1 text-caption text-bone-400">
                      {i.tokens.map((t) => (
                        <li key={t.id} className="flex flex-wrap items-center gap-3">
                          <code className="text-bone-300">{t.prefix}…</code>
                          <span>
                            {t.revokedAt
                              ? `revoked ${formatDateTime(t.revokedAt)}`
                              : `expires ${formatDateTime(t.expiresAt)}`}
                          </span>
                          {!t.revokedAt && (
                            <ActionForm
                              action={revokeTokenAction}
                              hidden={{ tokenId: t.id }}
                              submit="Revoke"
                              variant="ghost"
                              inline
                            />
                          )}
                        </li>
                      ))}
                    </ul>
                    {i.status !== "revoked" && (
                      <div className="flex flex-wrap items-start gap-2">
                        {i.status === "active" && (
                          <ActionForm
                            action={issueTokenAction}
                            hidden={{ agentId: i.id, days: "30" }}
                            submit="Issue 30-day token"
                            variant="secondary"
                            inline
                          />
                        )}
                        <ActionForm
                          action={setIdentityStatusAction}
                          hidden={{
                            agentId: i.id,
                            status: i.status === "active" ? "suspended" : "active",
                          }}
                          submit={i.status === "active" ? "Suspend" : "Reinstate"}
                          variant="ghost"
                          inline
                        />
                        <ActionForm
                          action={setIdentityStatusAction}
                          hidden={{ agentId: i.id, status: "revoked" }}
                          submit="Revoke"
                          variant="ghost"
                          inline
                        >
                          <Input
                            name="reason"
                            dense
                            placeholder="Reason"
                            aria-label={`Reason for revoking ${i.name}`}
                            className="w-40"
                          />
                        </ActionForm>
                      </div>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {isAdmin && (
        <Panel title="New agent identity" className="mb-6">
          <div className="px-4 py-4">
            <ActionForm action={createIdentityAction} submit="Create identity">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" htmlFor="ag-name">
                  <Input id="ag-name" name="name" dense />
                </Field>
                <Field label="Permission level" htmlFor="ag-level">
                  <Select id="ag-level" name="permissionLevel" dense defaultValue="read">
                    <option value="read">Read — portfolio facts only</option>
                    <option value="propose">Propose — suggestions a person approves</option>
                  </Select>
                </Field>
              </div>
              <Field label="Purpose" htmlFor="ag-purpose">
                <Textarea id="ag-purpose" name="purpose" rows={2} />
              </Field>
              <fieldset className="grid gap-2">
                <legend className="mb-1 text-body-sm font-medium text-bone-200">Tools</legend>
                {AGENT_TOOLS.map((t) => (
                  <label key={t.name} className="flex items-start gap-2 text-caption text-bone-300">
                    <input type="checkbox" name="scopes" value={t.name} className="mt-0.5" />
                    <span>
                      <code className="text-bone-100">{t.name}</code> ({t.level}) — {t.description}
                    </span>
                  </label>
                ))}
              </fieldset>
              <Field label="Calls per hour" htmlFor="ag-rate">
                <Input
                  id="ag-rate"
                  name="rateLimitPerHour"
                  type="number"
                  defaultValue={120}
                  dense
                />
              </Field>
            </ActionForm>
          </div>
        </Panel>
      )}

      <Panel title="Audit (latest 50)">
        {o.audit.length === 0 ? (
          <p className="px-4 py-4 text-body-sm text-bone-500">No agent calls recorded.</p>
        ) : (
          <table className="w-full text-left text-caption">
            <thead className="text-bone-500">
              <tr>
                <th className="px-4 py-2 font-normal">When</th>
                <th className="px-3 py-2 font-normal">Agent</th>
                <th className="px-3 py-2 font-normal">Tool</th>
                <th className="px-4 py-2 font-normal">Outcome</th>
              </tr>
            </thead>
            <tbody className="text-bone-300">
              {o.audit.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">{formatDateTime(r.at)}</td>
                  <td className="px-3 py-2">{r.agentName ?? "—"}</td>
                  <td className="px-3 py-2">{r.tool ?? "—"}</td>
                  <td className="px-4 py-2">{r.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
    </CommandPage>
  );
}
