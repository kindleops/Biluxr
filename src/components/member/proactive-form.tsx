"use client";

import { useActionState, useState } from "react";
import { saveProactiveAction } from "@/app/app/experience-actions";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { DISCOVERY_DIVISIONS, type ProactivePreferences } from "@/lib/data/ops/experience";
import { DIVISION_LABEL } from "@/lib/domain/commercial";
import { IDLE } from "@/lib/forms/state";

/**
 * Whether Biluxr may bring the member opportunities at all, which kinds, and
 * how often. Off until the member turns it on.
 */
export function ProactiveForm({ prefs }: { prefs: ProactivePreferences }) {
  const [state, action, pending] = useActionState(saveProactiveAction, IDLE);
  const [on, setOn] = useState(prefs.proactiveEnabled);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-6" data-testid="proactive-form">
      <Checkbox
        name="proactiveEnabled"
        defaultChecked={prefs.proactiveEnabled}
        onChange={(ev) => setOn(ev.currentTarget.checked)}
        label="Bring me opportunities you think I would value"
      />
      <fieldset disabled={!on} className={cn("grid gap-6", !on && "opacity-50")}>
        <Checkbox
          name="emptyLegsEnabled"
          defaultChecked={prefs.emptyLegsEnabled}
          label="Include empty-leg flights from my airports (they can change or disappear)"
        />
        {e.emptyLegsEnabled && (
          <p className="text-caption text-status-clay">{e.emptyLegsEnabled}</p>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="My airports"
            htmlFor="homeAirports"
            hint="Three-letter codes, such as MIA, OPF"
            error={e.homeAirports}
          >
            <Input
              id="homeAirports"
              name="homeAirports"
              defaultValue={prefs.homeAirports.join(", ")}
              invalid={!!e.homeAirports}
            />
          </Field>
          <Field label="At most" htmlFor="maxPerMonth">
            <Select id="maxPerMonth" name="maxPerMonth" defaultValue={String(prefs.maxPerMonth)}>
              {[1, 2, 4, 8].map((n) => (
                <option key={n} value={n}>
                  {n} a month
                </option>
              ))}
            </Select>
          </Field>
          <Field label="How" htmlFor="channel">
            <Select id="channel" name="channel" defaultValue={prefs.channel}>
              <option value="in_app">In the app only</option>
              <option value="email">In the app and by email</option>
            </Select>
          </Field>
        </div>
        <fieldset className="grid gap-2">
          <legend className="text-label mb-2 text-bone-500">Only about</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {DISCOVERY_DIVISIONS.map((d) => (
              <Checkbox
                key={d}
                name="divisions"
                value={d}
                defaultChecked={prefs.divisions.includes(d)}
                label={DIVISION_LABEL[d]}
              />
            ))}
          </div>
          <p className="text-caption text-bone-600">Choose none to hear about anything.</p>
        </fieldset>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="sm" variant="secondary" pending={pending}>
          Save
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
