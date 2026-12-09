"use client";

import { useActionState, useEffect, useState } from "react";
import { issueCodeAction, type CodeState } from "@/app/app/credential-actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Select } from "@/components/ui/field";

const IDLE: CodeState = { status: "idle" };

function remaining(expiresAt: string, now: number) {
  const s = Math.max(0, Math.floor((Date.parse(expiresAt) - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * A one-time code a partner enters (or scans) to confirm membership. It says
 * only that the holder is a current member — never a payment instrument.
 */
export function CredentialCode({ benefits }: { benefits: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState(issueCodeAction, IDLE);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!state.expiresAt) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [state.expiresAt]);
  const expired = state.expiresAt ? Date.parse(state.expiresAt) <= now : false;

  return (
    <div
      className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"
      data-testid="credential-code"
    >
      <form action={action} className="grid content-start gap-4">
        {benefits.length > 0 && (
          <Field label="For a benefit (optional)" htmlFor="code-benefit">
            <Select id="code-benefit" name="benefitId" defaultValue="">
              <option value="">Membership only</option>
              {benefits.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Checkbox name="shareName" label="Share my first name and last initial with the partner" />
        <Button type="submit" disabled={pending}>
          {pending ? "Issuing…" : "Show a one-time code"}
        </Button>
        {state.status === "error" && (
          <p role="alert" className="text-body-sm text-status-clay">
            {state.message}
          </p>
        )}
        <p className="text-caption text-bone-500">
          A partner sees only that you are a current member, the year you joined, and the benefit if
          you chose one. Each code works once and lasts ten minutes. This is a membership
          credential, not a payment card.
        </p>
      </form>
      {state.code && (
        <div
          className="grid justify-items-center gap-3 rounded-lg bg-bone-50 p-5 text-ink-900"
          aria-live="polite"
        >
          {!expired && state.qrSvg && (
            <div
              className="w-40 [&_svg]:h-auto [&_svg]:w-full"
              aria-hidden
              dangerouslySetInnerHTML={{ __html: state.qrSvg }}
            />
          )}
          <p className="font-mono text-xl tracking-[0.12em]" data-testid="issued-code">
            {expired ? "Expired" : state.code}
          </p>
          <p className="text-caption text-ink-600">
            {expired
              ? "Issue a new code when you need one."
              : `Valid for ${remaining(state.expiresAt!, now)}`}
          </p>
        </div>
      )}
    </div>
  );
}
