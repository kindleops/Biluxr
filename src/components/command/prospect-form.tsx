"use client";

import { useActionState } from "react";
import { createProspectAction } from "@/app/command/network-actions";
import { Button } from "@/components/ui/button";
import { Field, FormMessage, Input, Select, Textarea } from "@/components/ui/field";
import type { Market, RequestCategory } from "@/lib/domain/types";
import { IDLE } from "@/lib/forms/state";

export function ProspectForm({
  markets,
  categories,
}: {
  markets: Pick<Market, "id" | "name">[];
  categories: Pick<RequestCategory, "slug" | "name">[];
}) {
  const [state, action, pending] = useActionState(createProspectAction, IDLE);
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid max-w-3xl gap-6">
      {state.status === "error" && state.message && (
        <FormMessage kind="error">{state.message}</FormMessage>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Organization"
          htmlFor="organization"
          error={e.organization}
          className="sm:col-span-2"
        >
          <Input
            id="organization"
            name="organization"
            defaultValue={v.organization}
            invalid={!!e.organization}
          />
        </Field>
        <Field label="Category" htmlFor="categorySlug" optional>
          <Select id="categorySlug" name="categorySlug" defaultValue={v.categorySlug ?? ""}>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Market" htmlFor="marketId" optional>
          <Select id="marketId" name="marketId" defaultValue={v.marketId ?? ""}>
            <option value="">—</option>
            {markets.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Priority" htmlFor="priority">
          <Select id="priority" name="priority" defaultValue={v.priority ?? "2"}>
            <option value="1">High</option>
            <option value="2">Normal</option>
            <option value="3">Low</option>
          </Select>
        </Field>
        <Field label="Source" htmlFor="source" optional hint="Research, an introduction, an event…">
          <Input id="source" name="source" defaultValue={v.source} />
        </Field>
        <Field label="Contact" htmlFor="contactName" optional>
          <Input id="contactName" name="contactName" defaultValue={v.contactName} />
        </Field>
        <Field label="Their role" htmlFor="contactRole" optional>
          <Input id="contactRole" name="contactRole" defaultValue={v.contactRole} />
        </Field>
        <Field label="Email" htmlFor="contactEmail" optional error={e.contactEmail}>
          <Input
            id="contactEmail"
            name="contactEmail"
            type="email"
            defaultValue={v.contactEmail}
            invalid={!!e.contactEmail}
          />
        </Field>
        <Field label="Website" htmlFor="website" optional>
          <Input id="website" name="website" type="url" defaultValue={v.website} />
        </Field>
      </div>
      <Field
        label="Why them"
        htmlFor="valueHypothesis"
        optional
        hint="What members would gain. Internal only."
      >
        <Textarea
          id="valueHypothesis"
          name="valueHypothesis"
          rows={3}
          defaultValue={v.valueHypothesis}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
        <Field label="Next step" htmlFor="nextStep" optional>
          <Input id="nextStep" name="nextStep" defaultValue={v.nextStep} />
        </Field>
        <Field label="By" htmlFor="nextStepDue" optional>
          <Input id="nextStepDue" name="nextStepDue" type="date" defaultValue={v.nextStepDue} />
        </Field>
      </div>
      <p className="text-caption text-bone-500">
        A prospect is a record of intent, not a relationship. Nothing about it appears publicly, and
        no message is sent by adding it.
      </p>
      <div>
        <Button type="submit" variant="primary" pending={pending} pendingLabel="Adding">
          Add prospect
        </Button>
      </div>
    </form>
  );
}
