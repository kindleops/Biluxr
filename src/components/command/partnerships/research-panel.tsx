import {
  addEvidenceAction,
  removeEvidenceAction,
  saveProgramAction,
  saveScoresAction,
} from "@/app/command/commercial-actions";
import { Panel } from "@/components/command/page";
import { ActionForm } from "@/components/ui/action-form";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import {
  CRITERION_LABEL,
  UNKNOWN_TERM,
  orUnknown,
  scoreOpportunity,
} from "@/lib/domain/commercial";
import type {
  OpportunityWeights,
  PartnerProgram,
  PartnershipProspect,
  ResearchEvidence,
} from "@/lib/domain/types";
import { INTEGRATION_METHODS, SCORE_CRITERIA } from "@/lib/domain/types";
import { formatDate } from "@/lib/format";

const PROGRAM_FIELDS: [keyof PartnerProgram, string, "text" | "long"][] = [
  ["programName", "Programme", "text"],
  ["applicationUrl", "Application URL", "text"],
  ["contactChannel", "Public business channel", "text"],
  ["eligibility", "Eligibility", "long"],
  ["accreditation", "Accreditation required", "long"],
  ["minimumProduction", "Minimum production", "text"],
  ["setupCosts", "Setup costs", "text"],
  ["recurringCosts", "Recurring costs", "text"],
  ["commission", "Commission", "text"],
  ["whiteLabel", "White label", "text"],
  ["brandingRestrictions", "Branding restrictions", "long"],
  ["merchantOfRecord", "Merchant of record", "text"],
  ["paymentModel", "Payment model", "text"],
  ["cancellationResponsibility", "Cancellation responsibility", "text"],
  ["customerOwnership", "Customer ownership", "text"],
  ["dataOwnership", "Data ownership", "text"],
  ["restrictions", "Restrictions", "long"],
];

export function ResearchPanel({
  prospect: p,
  evidence,
  program,
  weights,
}: {
  prospect: PartnershipProspect;
  evidence: ResearchEvidence[];
  program: PartnerProgram | null;
  weights: OpportunityWeights;
}) {
  const score = scoreOpportunity(p.scores, weights);
  return (
    <div className="grid gap-6">
      <Panel title="Evidence">
        <p className="mb-4 text-caption text-bone-500">
          A stated fact cites the page that states it. An inference is marked as ours. Researched
          needs at least one entry.
        </p>
        <ActionForm
          action={addEvidenceAction}
          hidden={{ prospectId: p.id }}
          submit="Record evidence"
          className="mb-5"
        >
          <Field label="Claim" htmlFor="ev-claim">
            <Textarea id="ev-claim" name="claim" rows={2} required />
          </Field>
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem_10rem]">
            <Field label="Source URL" htmlFor="ev-url" optional>
              <Input id="ev-url" name="sourceUrl" type="url" dense placeholder="https://" />
            </Field>
            <Field label="Basis" htmlFor="ev-basis">
              <Select id="ev-basis" name="basis" dense defaultValue="stated">
                <option value="stated">Stated by source</option>
                <option value="inferred">Our inference</option>
              </Select>
            </Field>
            <Field label="Retrieved" htmlFor="ev-date" optional>
              <Input id="ev-date" name="retrievedOn" type="date" dense />
            </Field>
          </div>
        </ActionForm>
        {evidence.length === 0 ? (
          <p className="text-body-sm text-bone-500">No evidence recorded.</p>
        ) : (
          <ul className="grid gap-3">
            {evidence.map((e) => (
              <li key={e.id} className="grid gap-1 border-l border-white/[0.08] pl-3">
                <p className="text-body-sm text-bone-100">{e.claim}</p>
                <p className="flex flex-wrap items-center gap-x-3 text-caption text-bone-500">
                  <span className={e.basis === "stated" ? "text-bone-300" : "text-status-amber"}>
                    {e.basis === "stated" ? "Stated" : "Inference"}
                  </span>
                  {e.sourceUrl && (
                    <a
                      href={e.sourceUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="max-w-[24rem] truncate underline-offset-4 hover:underline"
                    >
                      {e.sourceUrl.replace(/^https?:\/\//, "")}
                    </a>
                  )}
                  {e.retrievedOn && <span>retrieved {formatDate(e.retrievedOn)}</span>}
                  <ActionForm
                    action={removeEvidenceAction}
                    hidden={{ evidenceId: e.id, prospectId: p.id }}
                    submit="Remove"
                    variant="ghost"
                    inline
                  />
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel
        title="Scores"
        action={
          <span className="font-mono text-caption text-bone-300">
            {score.total === null
              ? `${score.missing.length} unscored`
              : `${score.total} · ${Math.round((1 - score.inferenceShare) * 100)}% on evidence`}
          </span>
        }
      >
        <p className="mb-4 text-caption text-bone-500">
          0 to 5 for each criterion. Mark a score as evidence only when a cited source supports it.
          Weights are set in Commercial intelligence.
        </p>
        <ActionForm action={saveScoresAction} hidden={{ prospectId: p.id }} submit="Save scores">
          <div className="grid gap-3">
            {SCORE_CRITERIA.map((c) => {
              const s = p.scores[c];
              return (
                <div key={c} className="grid items-end gap-2 sm:grid-cols-[12rem_5rem_9rem_1fr]">
                  <p className="pb-2.5 text-body-sm text-bone-200">
                    {CRITERION_LABEL[c]}
                    <span className="ml-2 font-mono text-caption text-bone-600">{weights[c]}</span>
                  </p>
                  <Select
                    name={`score_${c}`}
                    dense
                    defaultValue={s ? String(s.value) : ""}
                    aria-label={`${CRITERION_LABEL[c]} score`}
                  >
                    <option value="">—</option>
                    {[0, 1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </Select>
                  <Select
                    name={`basis_${c}`}
                    dense
                    defaultValue={s?.basis ?? "inference"}
                    aria-label={`${CRITERION_LABEL[c]} basis`}
                  >
                    <option value="inference">Inference</option>
                    <option value="evidence">Evidence</option>
                  </Select>
                  <Input
                    name={`note_${c}`}
                    dense
                    defaultValue={s?.note ?? ""}
                    aria-label={`${CRITERION_LABEL[c]} note`}
                    placeholder="Why"
                  />
                </div>
              );
            })}
          </div>
        </ActionForm>
      </Panel>

      <Panel title="Programme terms">
        <p className="mb-4 text-caption text-bone-500">
          As researched. Leave a field blank when it is not published: it will read &ldquo;
          {UNKNOWN_TERM}&rdquo; rather than a guess.
        </p>
        {program && (
          <dl className="mb-5 grid gap-x-6 gap-y-2 text-body-sm sm:grid-cols-2">
            {PROGRAM_FIELDS.map(([k, label]) => (
              <div key={k} className="grid grid-cols-[11rem_1fr] gap-3">
                <dt className="text-bone-500">{label}</dt>
                <dd className={program[k] ? "text-bone-200" : "text-bone-600"}>
                  {orUnknown(program[k] as string | null)}
                </dd>
              </div>
            ))}
            <div className="grid grid-cols-[11rem_1fr] gap-3">
              <dt className="text-bone-500">API · sandbox</dt>
              <dd className="text-bone-200">
                {program.api ?? "unknown"} · {program.sandbox ?? "unknown"}
              </dd>
            </div>
            {program.unresolvedQuestions.length > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-bone-500">Open questions</dt>
                <dd>
                  <ul className="mt-1 list-disc pl-5 text-bone-300">
                    {program.unresolvedQuestions.map((q) => (
                      <li key={q}>{q}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            )}
          </dl>
        )}
        <details>
          <summary className="cursor-pointer text-caption text-bone-400">
            {program ? "Edit programme terms" : "Record programme terms"}
          </summary>
          <ActionForm
            action={saveProgramAction}
            hidden={{
              prospectId: p.id,
              sandbox: program?.sandbox ?? "",
              integrationComplexity: program?.integrationComplexity ?? "",
            }}
            submit="Save terms"
            className="mt-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              {PROGRAM_FIELDS.map(([k, label, kind]) => (
                <Field key={k} label={label} htmlFor={`pg-${k}`} optional>
                  {kind === "long" ? (
                    <Textarea
                      id={`pg-${k}`}
                      name={k}
                      rows={2}
                      defaultValue={(program?.[k] as string | null) ?? ""}
                    />
                  ) : (
                    <Input
                      id={`pg-${k}`}
                      name={k}
                      dense
                      defaultValue={(program?.[k] as string | null) ?? ""}
                    />
                  )}
                </Field>
              ))}
              <Field label="API" htmlFor="pg-api" optional>
                <Select id="pg-api" name="api" dense defaultValue={program?.api ?? ""}>
                  <option value="">—</option>
                  <option value="yes">Public</option>
                  <option value="partner_only">Partners only</option>
                  <option value="no">None</option>
                  <option value="unknown">Unknown</option>
                </Select>
              </Field>
              <Field label="Integration method" htmlFor="pg-method" optional>
                <Select
                  id="pg-method"
                  name="integrationMethod"
                  dense
                  defaultValue={program?.integrationMethod ?? ""}
                >
                  <option value="">—</option>
                  {INTEGRATION_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Verified on" htmlFor="pg-verified" optional>
                <Input
                  id="pg-verified"
                  name="verifiedOn"
                  type="date"
                  dense
                  defaultValue={program?.verifiedOn ?? ""}
                />
              </Field>
            </div>
            <Field label="Open questions, one per line" htmlFor="pg-q" optional>
              <Textarea
                id="pg-q"
                name="unresolvedQuestions"
                rows={3}
                defaultValue={program?.unresolvedQuestions.join("\n") ?? ""}
              />
            </Field>
          </ActionForm>
        </details>
      </Panel>
    </div>
  );
}
