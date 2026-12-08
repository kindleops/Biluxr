"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { submitApplicationAction } from "@/app/(site)/actions";
import { Arrow, Button } from "@/components/ui/button";
import { Checkbox, Field, FormMessage, Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { Market } from "@/lib/domain/types";
import { IDLE } from "@/lib/forms/state";
import { useActionResult } from "@/lib/forms/use-action-result";
import { Honeypot } from "./honeypot";

const DRAFT_KEY = "biluxr:application-draft:v1";
const NOT_SAVED = new Set(["consent", "company_website"]);

const INTERESTS = [
  "Travel",
  "Stays",
  "Private dining",
  "Aviation",
  "Yachts",
  "Culture",
  "Sport",
  "Wellness",
  "Celebrations",
  "Gifting",
  "The household",
];

const INTENTS = [
  ["individual", "Just me"],
  ["household", "My household"],
  ["family", "My family"],
  ["private_office", "A private office"],
] as const;

const CONTACT = [
  ["email", "Email"],
  ["phone", "A call"],
  ["message", "A message"],
  ["in_person", "In person"],
] as const;

function Chip({
  type,
  name,
  value,
  label,
  defaultChecked,
}: {
  type: "checkbox" | "radio";
  name: string;
  value: string;
  label: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="relative cursor-pointer">
      <input
        type={type}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="peer absolute inset-0 opacity-0"
      />
      <span className="inline-flex min-h-10 items-center rounded-full px-4 text-body-sm text-ink-800 shadow-[inset_0_0_0_1px_var(--line-paper-strong)] transition-colors peer-checked:bg-ink-950 peer-checked:text-bone-50 peer-checked:shadow-none peer-focus-visible:outline peer-focus-visible:outline-[1.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-900 hover:shadow-[inset_0_0_0_1px_rgb(20_18_14/0.4)]">
        {label}
      </span>
    </label>
  );
}

export function ApplicationForm({
  markets,
  invitationCode,
  invitedBy,
  available,
}: {
  markets: Pick<Market, "slug" | "name">[];
  invitationCode?: string;
  invitedBy?: string | null;
  available: boolean;
}) {
  const [state, action, pending] = useActionState(submitApplicationAction, IDLE);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  const [restored, setRestored] = useState<string | null>(null);

  useActionResult(state, (s) => {
    if (s.status === "success") {
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* storage unavailable */
      }
    }
  });

  // Resume a draft kept on this device.
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    let draft: { savedAt: string; values: Record<string, string[]> } | null = null;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
    } catch {
      draft = null;
    }
    if (!draft?.values) return;
    for (const [name, vals] of Object.entries(draft.values)) {
      for (const el of Array.from(form.elements)) {
        const input = el as HTMLInputElement;
        if (input.name !== name || NOT_SAVED.has(name)) continue;
        if (input.type === "checkbox" || input.type === "radio")
          input.checked = vals.includes(input.value);
        else if (!input.value) input.value = vals[0] ?? "";
      }
    }
    const when = new Date(draft.savedAt);
    const label = `${when.toLocaleDateString(undefined, { month: "long", day: "numeric" })}, ${when.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
    queueMicrotask(() => setRestored(label));
  }, []);

  function save() {
    const form = formRef.current;
    if (!form) return;
    const values: Record<string, string[]> = {};
    for (const [name, value] of new FormData(form).entries()) {
      if (NOT_SAVED.has(name) || name.startsWith("$") || typeof value !== "string" || !value)
        continue;
      (values[name] ??= []).push(value);
    }
    try {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ savedAt: new Date().toISOString(), values }),
      );
    } catch {
      /* storage unavailable: nothing is lost but the draft */
    }
  }

  function startOver() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    formRef.current?.reset();
    setRestored(null);
  }

  if (state.status === "success") {
    return (
      <div role="status" className="reveal py-10">
        <p className="text-label text-ink-700/75">Received</p>
        <p className="mt-6 font-display text-headline font-light text-ink-900">
          Thank you. Your application is with us.
        </p>
        <p className="mt-6 max-w-lg text-lede text-ink-800/80">
          Every application is read personally. If it feels like a fit, we will be in touch to
          arrange a conversation. Either way, you will hear from us.
        </p>
        <p className="mt-4 max-w-lg text-body-sm text-ink-700/80">
          Submitting is not acceptance. Nothing about your membership is decided until we have
          spoken.
        </p>
        <Link
          href="/"
          className="mt-10 inline-block text-body-sm text-ink-900 underline decoration-black/25 underline-offset-[6px]"
        >
          Return home
        </Link>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={action}
      onInput={save}
      onChange={save}
      className="relative grid gap-12"
      noValidate
    >
      <Honeypot />
      {!available && (
        <FormMessage tone="paper" kind="error">
          Online applications are not open yet. Please write to us through the contact page and we
          will reply personally.
        </FormMessage>
      )}
      {restored && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-paper-50 px-4 py-3 text-body-sm text-ink-800 shadow-[inset_0_0_0_1px_var(--line-paper)]"
        >
          <span>We kept your draft from {restored}, on this device only.</span>
          <button
            type="button"
            onClick={startOver}
            className="text-ink-900 underline underline-offset-4"
          >
            Start over
          </button>
        </div>
      )}
      {state.status === "error" && state.message && (
        <FormMessage tone="paper" kind="error">
          {state.message}
        </FormMessage>
      )}
      {invitedBy && (
        <p className="text-body-sm text-ink-800">
          <span className="text-label mr-3 text-ink-700/75">By invitation</span>
          {invitedBy} invited you, and your application will carry their introduction.
        </p>
      )}

      <fieldset className="grid gap-6" disabled={!available || pending}>
        <legend className="text-label mb-2 text-ink-700/75">About you</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field tone="paper" label="Full name" htmlFor="fullName" error={e.fullName}>
            <Input
              tone="paper"
              id="fullName"
              name="fullName"
              autoComplete="name"
              required
              defaultValue={v.fullName}
              invalid={!!e.fullName}
            />
          </Field>
          <Field tone="paper" label="Email" htmlFor="email" error={e.email}>
            <Input
              tone="paper"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              defaultValue={v.email}
              invalid={!!e.email}
            />
          </Field>
          <Field tone="paper" label="Phone" htmlFor="phone" optional error={e.phone}>
            <Input
              tone="paper"
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              defaultValue={v.phone}
            />
          </Field>
          <Field tone="paper" label="City you live in" htmlFor="city" error={e.city}>
            <Input
              tone="paper"
              id="city"
              name="city"
              autoComplete="address-level2"
              required
              defaultValue={v.city}
              invalid={!!e.city}
            />
          </Field>
        </div>
        <div className="grid gap-3">
          <p className="text-body-sm font-medium text-ink-800">
            How would you like us to reach you?
          </p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Preferred contact">
            {CONTACT.map(([value, label]) => (
              <Chip
                key={value}
                type="radio"
                name="preferredContact"
                value={value}
                label={label}
                defaultChecked={v.preferredContact === value}
              />
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-6" disabled={!available || pending}>
        <legend className="text-label mb-2 text-ink-700/75">Where life takes you</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field tone="paper" label="Where you would use Biluxr most" htmlFor="marketSlug" optional>
            <Select
              tone="paper"
              id="marketSlug"
              name="marketSlug"
              defaultValue={v.marketSlug ?? ""}
            >
              <option value="">Choose a city</option>
              {markets.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
              <option value="elsewhere">Elsewhere</option>
            </Select>
          </Field>
          <Field
            tone="paper"
            label="Places you return to"
            htmlFor="destinations"
            optional
            hint="Separate with commas."
          >
            <Input
              tone="paper"
              id="destinations"
              name="destinations"
              placeholder="Paris, Aspen, St. Barts"
              defaultValue={v.destinations}
            />
          </Field>
        </div>
        <div className="grid gap-3">
          <p className="text-body-sm font-medium text-ink-800">
            What you would ask us for{" "}
            <span className="font-normal text-ink-700/70">— choose any</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {INTERESTS.map((i) => (
              <Chip
                key={i}
                type="checkbox"
                name="interests"
                value={i}
                label={i}
                defaultChecked={(v.interests ?? "").split(",").includes(i)}
              />
            ))}
          </div>
        </div>
        <div className="grid gap-3">
          <p className="text-body-sm font-medium text-ink-800">Who the membership would be for</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Membership for">
            {INTENTS.map(([value, label]) => (
              <Chip
                key={value}
                type="radio"
                name="membershipIntent"
                value={value}
                label={label}
                defaultChecked={v.membershipIntent === value}
              />
            ))}
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-6" disabled={!available || pending}>
        <legend className="text-label mb-2 text-ink-700/75">Your life, briefly</legend>
        <Field
          tone="paper"
          label="How does your life move?"
          htmlFor="lifeInMotion"
          hint="Homes, travel, family, work — whatever feels relevant."
          error={e.lifeInMotion}
        >
          <Textarea
            tone="paper"
            id="lifeInMotion"
            name="lifeInMotion"
            rows={4}
            required
            defaultValue={v.lifeInMotion}
            invalid={!!e.lifeInMotion}
          />
        </Field>
        <Field
          tone="paper"
          label="What would make it easier?"
          htmlFor="whatWouldHelp"
          optional
          hint="The kind of thing you would hand to someone you trust."
          error={e.whatWouldHelp}
        >
          <Textarea
            tone="paper"
            id="whatWouldHelp"
            name="whatWouldHelp"
            rows={3}
            defaultValue={v.whatWouldHelp}
          />
        </Field>
        <Field
          tone="paper"
          label="Anything you would like us to know before we speak"
          htmlFor="introduction"
          optional
        >
          <Textarea
            tone="paper"
            id="introduction"
            name="introduction"
            rows={3}
            defaultValue={v.introduction}
          />
        </Field>
      </fieldset>

      <fieldset className="grid gap-6" disabled={!available || pending}>
        <legend className="text-label mb-2 text-ink-700/75">Introduction</legend>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field tone="paper" label="How did you hear of us?" htmlFor="referralSource" optional>
            <Input
              tone="paper"
              id="referralSource"
              name="referralSource"
              defaultValue={v.referralSource}
            />
          </Field>
          <Field tone="paper" label="Who introduced you" htmlFor="referralName" optional>
            <Input
              tone="paper"
              id="referralName"
              name="referralName"
              defaultValue={v.referralName}
            />
          </Field>
          <Field
            tone="paper"
            label="Invitation code"
            htmlFor="invitationCode"
            optional
            hint="If you were invited."
            className={cn(invitationCode && "sm:col-span-2")}
          >
            <Input
              tone="paper"
              id="invitationCode"
              name="invitationCode"
              autoCapitalize="characters"
              spellCheck={false}
              className="font-mono tracking-[0.12em] uppercase"
              defaultValue={v.invitationCode ?? invitationCode}
            />
          </Field>
        </div>
        <div className="grid gap-2">
          <Checkbox
            tone="paper"
            name="consent"
            required
            defaultChecked={v.consent === "on"}
            label={
              <>
                I have read the{" "}
                <Link href="/legal/privacy" className="underline underline-offset-4">
                  privacy notice
                </Link>{" "}
                and agree to Biluxr keeping these details to consider my application.
              </>
            }
          />
          {e.consent && (
            <p role="alert" className="pl-7 text-caption text-[#8c4a3e]">
              {e.consent}
            </p>
          )}
        </div>
      </fieldset>

      <div className="flex flex-col gap-4 border-t border-(--line-paper) pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-caption text-ink-700/75">
          Ten minutes. Saved on this device as you go. Read personally; every applicant receives a
          reply.
        </p>
        <Button
          tone="paper"
          type="submit"
          size="lg"
          pending={pending}
          pendingLabel="Sending…"
          trailing={<Arrow />}
          disabled={!available}
        >
          Submit application
        </Button>
      </div>
    </form>
  );
}
