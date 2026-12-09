import { z } from "zod";
import { DISCOVERY_DIVISIONS } from "@/lib/data/ops/experience";
import { VALUE_KINDS } from "@/lib/economics/value";
import { AVAILABILITY_CLASSES, SUPPLIER_CATEGORIES } from "@/lib/suppliers/types";

/** Form schemas for plans, member value, discovery and proactive preferences. */

const blankToNull = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const localDateTime = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date and time." });
      return z.NEVER;
    }
    return d.toISOString();
  });

const isoDate = z
  .string()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Enter a valid date." });
      return z.NEVER;
    }
    return v;
  });

const currency = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, "Use a three-letter currency code.")
  .default("USD");

const amountMajor = z
  .string()
  .optional()
  .transform((v, ctx) => {
    const t = (v ?? "").replace(/[,\s$]/g, "");
    if (!t) return null;
    const n = Number(t);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount." });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

export const stepSchema = z
  .object({
    requestId: z.uuid(),
    category: z.enum(SUPPLIER_CATEGORIES),
    title: z.string().trim().min(2, "Give the step a short title.").max(200),
    detail: blankToNull(2000),
    startsAt: localDateTime,
    endsAt: localDateTime,
    provider: blankToNull(200),
    availabilityClass: z
      .enum(["editorial", "request", "indicative", "member_benefit"])
      .default("request"),
    estimateMajor: amountMajor,
    currency,
    quoteExpiresAt: localDateTime,
    dependsOn: z.array(z.uuid()).default([]),
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt, {
    message: "A step cannot end before it starts.",
    path: ["endsAt"],
  });

export const operatorSchema = z.object({
  stepId: z.uuid(),
  requestId: z.uuid(),
  name: z.string().trim().min(2, "Name the operating carrier.").max(200),
  certificate: z
    .string()
    .trim()
    .min(3, "Enter the operator's air carrier certificate number.")
    .max(60),
  checked: z.literal("on", {
    error: "Confirm you checked the certificate against the regulator's record.",
  }),
});

export const stepMoveSchema = z.discriminatedUnion("to", [
  z.object({
    stepId: z.uuid(),
    requestId: z.uuid(),
    to: z.enum(["awaiting_member", "requested", "declined", "cancelled", "proposed"]),
  }),
  z.object({
    stepId: z.uuid(),
    requestId: z.uuid(),
    to: z.literal("confirmed"),
    confirmationNumber: z
      .string()
      .trim()
      .min(1, "A confirmation needs the supplier's reference.")
      .max(120),
  }),
]);

export const stepDecisionSchema = z.object({
  stepId: z.uuid(),
  requestId: z.uuid(),
  decision: z.enum(["approve", "revise"]),
  note: blankToNull(1000),
});

export const valueSchema = z
  .object({
    memberId: z.uuid(),
    requestId: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .pipe(z.uuid().nullable()),
    occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter the date it happened."),
    kind: z.enum(VALUE_KINDS),
    description: z.string().trim().min(3, "Describe what the member received.").max(300),
    amountMajor: amountMajor.refine((v) => v !== null && v > 0, "Enter the amount."),
    currency,
    basis: z.enum(["verified", "estimated"]),
    evidenceRef: blankToNull(300),
    comparison: blankToNull(500),
    availabilityDependent: z
      .string()
      .optional()
      .transform((v) => v === "on"),
  })
  .refine((v) => v.basis === "estimated" || v.evidenceRef, {
    message: "A verified value needs the document behind it (an invoice, folio or confirmation).",
    path: ["evidenceRef"],
  })
  .refine((v) => v.basis === "estimated" || !v.availabilityDependent, {
    message: "A benefit that depends on availability on the day is recorded as an estimate.",
    path: ["basis"],
  })
  .refine((v) => v.kind !== "rate_saving" || v.comparison, {
    message: "Say what the rate was compared with: same room, dates and terms.",
    path: ["comparison"],
  });

export const discoverySchema = z
  .object({
    title: z.string().trim().min(3, "Give it a title.").max(140),
    summary: z.string().trim().min(10, "Write a sentence or two.").max(1200),
    division: z.enum(DISCOVERY_DIVISIONS),
    place: blankToNull(120),
    availabilityClass: z.enum(AVAILABILITY_CLASSES),
    startsOn: isoDate,
    endsOn: isoDate,
    sourceLabel: blankToNull(200),
    verifiedAt: localDateTime,
    expiresAt: localDateTime,
    benefitId: z
      .string()
      .optional()
      .transform((v) => (v ? v : null))
      .pipe(z.uuid().nullable()),
    eligibility: z.array(z.string().min(1).max(60)).default([]),
  })
  .refine((v) => v.availabilityClass !== "bookable", {
    message: "Nothing is bookable: no supplier booking connection exists.",
    path: ["availabilityClass"],
  })
  .refine(
    (v) =>
      v.availabilityClass !== "verified" ||
      (v.sourceLabel && v.verifiedAt && v.expiresAt && v.expiresAt > v.verifiedAt),
    {
      message: "Verified availability needs its source, when it was checked and when it expires.",
      path: ["expiresAt"],
    },
  )
  .refine((v) => v.availabilityClass !== "indicative" || v.sourceLabel, {
    message: "Indicative inventory needs its source.",
    path: ["sourceLabel"],
  })
  .refine((v) => v.availabilityClass !== "member_benefit" || v.benefitId, {
    message: "Choose the benefit this opportunity offers.",
    path: ["benefitId"],
  })
  .refine((v) => !v.startsOn || !v.endsOn || v.endsOn >= v.startsOn, {
    message: "It cannot end before it starts.",
    path: ["endsOn"],
  });

export const discoveryStatusSchema = z.object({
  itemId: z.uuid(),
  status: z.enum(["draft", "published", "retired"]),
});

export const proactiveSchema = z
  .object({
    proactiveEnabled: z.boolean(),
    emptyLegsEnabled: z.boolean(),
    divisions: z.array(z.enum(DISCOVERY_DIVISIONS)).default([]),
    homeAirports: z
      .string()
      .optional()
      .transform((v) =>
        (v ?? "")
          .toUpperCase()
          .split(/[\s,]+/)
          .filter(Boolean),
      )
      .pipe(
        z
          .array(z.string().regex(/^[A-Z]{3}$/, "Airports are three-letter codes, such as MIA."))
          .max(6, "Up to six airports."),
      ),
    maxPerMonth: z.coerce.number().int().min(1).max(8).default(2),
    channel: z.enum(["in_app", "email"]).default("in_app"),
  })
  .refine((v) => v.proactiveEnabled || !v.emptyLegsEnabled, {
    message: "Turn on suggestions to receive empty-leg flights.",
    path: ["emptyLegsEnabled"],
  });
