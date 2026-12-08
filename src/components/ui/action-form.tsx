"use client";

import { useActionState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { IDLE, type FormState } from "@/lib/forms/state";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/**
 * One server action, its fields, a submit button and an honest inline result.
 * Used for Command's many small operational forms so each behaves the same:
 * pending state, `aria-busy`, and the database's own wording on refusal.
 */
export function ActionForm({
  action,
  children,
  submit,
  pendingLabel,
  variant = "secondary",
  className,
  inline = false,
  hidden,
}: {
  action: Action;
  children?: ReactNode;
  submit: ReactNode;
  pendingLabel?: string;
  variant?: "primary" | "secondary" | "ghost" | "quiet" | "danger";
  className?: string;
  /** Lay the fields and button out on one line. */
  inline?: boolean;
  /** Hidden fields, as name → value. */
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  return (
    <form
      action={formAction}
      className={cn(inline ? "flex flex-wrap items-end gap-2" : "grid gap-3", className)}
    >
      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
      {children}
      <div className={cn("flex flex-wrap items-center gap-3", !inline && "pt-1")}>
        <Button
          type="submit"
          size="sm"
          variant={variant}
          pending={pending}
          pendingLabel={pendingLabel}
        >
          {submit}
        </Button>
        {state.status !== "idle" && state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={cn(
              "text-caption",
              state.status === "error" ? "text-status-clay" : "text-status-moss",
            )}
          >
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
