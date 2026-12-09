"use client";

import { useActionState } from "react";
import { redeemCodeAction, type VerifyState } from "@/app/partner/credential-actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { CREDENTIAL_OUTCOME_LABEL } from "@/lib/data/ops/launch";

const IDLE: VerifyState = { status: "idle" };

export function VerifyCode({ initialCode }: { initialCode: string }) {
  const [state, action, pending] = useActionState(redeemCodeAction, IDLE);
  const r = state.result;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form action={action} className="grid content-start gap-4">
        <Field
          label="Member's code"
          htmlFor="code"
          hint="Shown in the member's app; it works once."
        >
          <Input
            id="code"
            name="code"
            defaultValue={initialCode}
            autoComplete="off"
            autoCapitalize="characters"
            className="font-mono tracking-[0.1em]"
          />
        </Field>
        <Button type="submit" disabled={pending}>
          {pending ? "Checking…" : "Check code"}
        </Button>
        {state.status === "error" && !r && (
          <p role="alert" className="text-body-sm text-status-clay">
            {state.message}
          </p>
        )}
      </form>
      {r && (
        <div
          role="status"
          data-testid="verify-result"
          className={`rounded-lg p-5 shadow-[inset_0_0_0_1px_var(--line-subtle)] ${r.valid ? "bg-ink-900" : "bg-ink-950"}`}
        >
          <p className={`text-body ${r.valid ? "text-status-moss" : "text-status-clay"}`}>
            {CREDENTIAL_OUTCOME_LABEL[r.outcome]}
          </p>
          {r.valid && (
            <dl className="mt-3 grid gap-1.5 text-body-sm sm:grid-cols-[8rem_1fr]">
              <dt className="text-bone-500">Designation</dt>
              <dd className="text-bone-100">{r.designation}</dd>
              {r.memberSince && (
                <>
                  <dt className="text-bone-500">Member since</dt>
                  <dd className="text-bone-100">{r.memberSince}</dd>
                </>
              )}
              {r.memberName && (
                <>
                  <dt className="text-bone-500">Name</dt>
                  <dd className="text-bone-100">{r.memberName}</dd>
                </>
              )}
              <dt className="text-bone-500">Benefit</dt>
              <dd className="text-bone-100">
                {r.benefitTitle ?? "None requested with this code"}
                {r.benefitRestrictions && (
                  <span className="block text-caption text-bone-400">{r.benefitRestrictions}</span>
                )}
              </dd>
            </dl>
          )}
          <p className="mt-4 text-caption text-bone-500">
            This confirms membership only. It is not a payment and does not guarantee availability.
          </p>
        </div>
      )}
    </div>
  );
}
