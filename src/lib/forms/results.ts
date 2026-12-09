import type { z } from "zod";
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import type { FormState } from "./state";

/** A refused or failed mutation, in the database's own wording where it has one. */
export function failure(error: unknown): FormState {
  if (error instanceof DomainError) return { status: "error", message: sentence(error.message) };
  if (error instanceof NotFoundError)
    return { status: "error", message: "That record could not be found." };
  if (error instanceof ForbiddenError) {
    // A rule's own explanation ("A second person approves outreach.") is
    // shown; a bare database permission error is not.
    const m = error.message.trim();
    const specific = m && m !== "Not permitted" && !/permission denied|row-level security/i.test(m);
    return { status: "error", message: specific ? sentence(m) : "Your role does not permit this." };
  }
  console.error(error);
  return { status: "error", message: "Something went wrong. Please try again." };
}

export function invalid(error: z.ZodError): FormState {
  return { status: "error", message: error.issues[0]?.message ?? "Please check the form." };
}

function sentence(message: string) {
  const m = message.trim();
  if (!m) return m;
  return `${m.charAt(0).toUpperCase()}${m.slice(1)}${/[.!?]$/.test(m) ? "" : "."}`;
}
