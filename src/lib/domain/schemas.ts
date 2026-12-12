import { z } from "zod";
import {
  APPLICATION_STATUSES,
  CARD_FINISHES,
  CARD_STATUSES,
  CONTACT_PREFERENCES,
  MEMBERSHIP_INTENTS,
  MEMBERSHIP_KINDS,
  MEMBERSHIP_PERSON_ROLES,
  MEMBERSHIP_STATUSES,
  PREFERENCE_DOMAINS,
  DRAFT_KINDS,
  ENGAGEMENT_STATUSES,
  PARTNERSHIP_INTERACTION_KINDS,
  PARTNERSHIP_STAGES,
  PROVIDER_DOCUMENT_KINDS,
  PROVIDER_STATUSES,
  REQUEST_PRIORITIES,
  REQUEST_STATUSES,
  VERTICALS,
  AGREEMENT_KINDS,
  API_AVAILABILITY,
  DIVISIONS,
  INTEGRATION_METHODS,
  INTRODUCTION_STATUSES,
  OUTREACH_PURPOSES,
  PURSUE_AT,
  RELATIONSHIP_KINDS,
  RELATIONSHIP_TIERS,
  SCORE_CRITERIA,
  SUPPRESSION_REASONS,
  type CriterionScore,
  type OpportunityScores,
} from "./types";

// Human, calm validation copy instead of zod's technical defaults.
z.config({
  customError: (issue) => {
    if (issue.code === "too_small" && issue.origin === "string") {
      return Number(issue.minimum) <= 1 ? "Required." : "Please add a little more detail.";
    }
    if (issue.code === "too_big" && issue.origin === "string")
      return "That is a little long — please shorten it.";
    if (issue.code === "invalid_type" && issue.input === undefined) return "Required.";
    if (issue.code === "invalid_value") return "Please choose one of the options.";
    return undefined;
  },
});

/**
 * Input validation for every mutation. Server actions parse FormData through
 * these schemas before anything reaches the repository.
 */

const trimmed = (min: number, max: number) => z.string().trim().min(min).max(max);
const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null));

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ message: "Please enter a valid email address." }));

/** "Paris, Aspen" → ["Paris", "Aspen"], bounded. */
const csvList = (maxItems: number, maxLength: number) =>
  z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, maxItems)
        .map((x) => x.slice(0, maxLength)),
    );

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .string()
    .optional()
    .transform((v): T[number] | null =>
      v && (values as readonly string[]).includes(v) ? v : null,
    );

const checkbox = z
  .string()
  .optional()
  .transform((v) => v === "on");

/** Whole currency units in a form → integer minor units; blank → null. */
const optionalMoneyMajor = z
  .string()
  .optional()
  .transform((v, ctx) => {
    const t = (v ?? "").replace(/[,\s$]/g, "");
    if (!t) return null;
    const n = Number(t);
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Enter an amount in whole units, or leave blank." });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

export const applicationSchema = z.object({
  fullName: trimmed(2, 160),
  email,
  phone: optionalTrimmed(40),
  city: trimmed(2, 120),
  marketSlug: optionalTrimmed(60),
  occupation: optionalTrimmed(200),
  referralSource: optionalTrimmed(200),
  referralName: optionalTrimmed(160),
  invitationCode: optionalTrimmed(64),
  destinations: csvList(10, 60),
  interests: csvList(12, 60),
  membershipIntent: optionalEnum(MEMBERSHIP_INTENTS),
  preferredContact: optionalEnum(CONTACT_PREFERENCES),
  lifeInMotion: trimmed(10, 2000),
  whatWouldHelp: optionalTrimmed(2000),
  introduction: optionalTrimmed(2000),
  consent: z.literal("on", { message: "Please confirm you have read the privacy notice." }),
});
export type ApplicationInput = z.infer<typeof applicationSchema>;

export const partnerApplicationSchema = z.object({
  organization: trimmed(2, 200),
  contactName: trimmed(2, 160),
  email,
  phone: optionalTrimmed(40),
  categorySlug: optionalTrimmed(60),
  city: trimmed(2, 120),
  website: optionalTrimmed(300),
  message: trimmed(20, 4000),
});
export type PartnerApplicationInput = z.infer<typeof partnerApplicationSchema>;

/** Contact form topics (Phase VII adds consultation requests and introductions). */
export const CONTACT_TOPICS = [
  "membership",
  "consultation",
  "introduction",
  "partnership",
  "press",
  "other",
] as const;

export const contactSchema = z.object({
  name: trimmed(1, 160),
  email,
  topic: z.enum(CONTACT_TOPICS),
  message: trimmed(10, 4000),
});
export type ContactInput = z.infer<typeof contactSchema>;

export const signInSchema = z.object({ email, next: z.string().optional() });

export const newRequestSchema = z.object({
  brief: trimmed(3, 8000),
  title: optionalTrimmed(200),
  categorySlug: optionalTrimmed(60),
  priority: z.enum(REQUEST_PRIORITIES).default("standard"),
  journeyId: z.uuid().optional().nullable(),
});
export type NewRequestInput = z.infer<typeof newRequestSchema>;

export const messageSchema = z.object({
  requestId: z.uuid(),
  body: trimmed(1, 8000),
});

export const staffMessageSchema = messageSchema.extend({
  visibility: z.enum(["member", "internal"]),
});

export const optionDecisionSchema = z.object({
  optionId: z.uuid(),
  requestId: z.uuid(),
  decision: z.enum(["accept", "decline"]),
});

export const cancelRequestSchema = z.object({
  requestId: z.uuid(),
  reason: optionalTrimmed(1000),
});

const moneyInput = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    const n = Number(v.replace(/[,\s]/g, ""));
    if (!Number.isFinite(n) || n < 0) {
      ctx.addIssue({ code: "custom", message: "Enter a valid amount." });
      return z.NEVER;
    }
    return Math.round(n * 100);
  });

export const newOptionSchema = z.object({
  requestId: z.uuid(),
  title: trimmed(1, 200),
  summary: z.string().trim().max(4000).default(""),
  priceMajor: moneyInput,
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/)
    .default("USD"),
  providerId: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  expiresAt: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? new Date(v).toISOString() : null)),
  present: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});
export type NewOptionInput = z.infer<typeof newOptionSchema>;

export const staffRequestPatchSchema = z.object({
  requestId: z.uuid(),
  status: z.enum(REQUEST_STATUSES).optional(),
  assigneeId: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "" ? null : v)),
  priority: z.enum(REQUEST_PRIORITIES).optional(),
  categorySlug: z.string().optional(),
  vertical: z.enum(VERTICALS).optional(),
});

export const profileUpdateSchema = z.object({
  fullName: trimmed(2, 160),
  preferredName: optionalTrimmed(80),
  phone: optionalTrimmed(40),
  timezone: trimmed(2, 64).refine((tz) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return true;
    } catch {
      return false;
    }
  }, "Unknown time zone"),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const preferenceSchema = z.object({
  domain: z.enum(PREFERENCE_DOMAINS),
  label: trimmed(1, 120),
  value: trimmed(1, 2000),
});
export type PreferenceInput = z.infer<typeof preferenceSchema>;

export const personSchema = z.object({
  name: trimmed(1, 160),
  relationship: trimmed(1, 80),
  notes: optionalTrimmed(2000),
  birthday: z
    .string()
    .optional()
    .transform((v) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)),
});
export type PersonInput = z.infer<typeof personSchema>;

export const invitationSchema = z.object({
  email,
  name: trimmed(1, 160),
});

export const providerSchema = z.object({
  name: trimmed(1, 200),
  categorySlug: optionalTrimmed(60),
  marketId: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  // Approval is earned through vetting; a new provider starts here.
  status: z.enum(["prospect", "vetting"]).default("prospect"),
  website: optionalTrimmed(300),
  contactName: optionalTrimmed(160),
  contactEmail: optionalTrimmed(200),
  contactPhone: optionalTrimmed(40),
  termsSummary: optionalTrimmed(2000),
  notes: optionalTrimmed(4000),
  isFounding: z
    .string()
    .optional()
    .transform((v) => v === "on"),
});
export type ProviderInput = z.infer<typeof providerSchema>;

export const householdPersonSchema = z.object({
  fullName: trimmed(1, 160),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .pipe(z.email({ message: "Please enter a valid email address." }).nullable()),
  relationship: optionalTrimmed(80),
  role: z.enum(MEMBERSHIP_PERSON_ROLES),
  canRequest: checkbox,
  canViewRequests: checkbox,
  canViewJourneys: checkbox,
  canApprove: checkbox,
  approvalLimitMinor: optionalMoneyMajor.transform((v) => v ?? 0),
});
export type HouseholdPersonInput = z.infer<typeof householdPersonSchema>;

export const staffInvitationSchema = z.object({
  email,
  name: trimmed(1, 160),
  message: optionalTrimmed(1200),
  kind: z.enum(["founder", "staff"]).default("founder"),
  validDays: z.coerce.number().int().min(1).max(120).default(30),
});
export type StaffInvitationInput = z.infer<typeof staffInvitationSchema>;

export const membershipPatchSchema = z.object({
  tierId: z.uuid(),
  kind: z.enum(MEMBERSHIP_KINDS),
  annualFeeMinor: optionalMoneyMajor,
  initiationFeeMinor: optionalMoneyMajor,
  pricingNote: optionalTrimmed(2000),
  invitationAllowance: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? Math.max(0, Math.round(Number(v))) : null)),
  autoRenew: checkbox,
});
export type MembershipPatchInput = z.infer<typeof membershipPatchSchema>;

export const membershipTransitionSchema = z.object({
  memberId: z.uuid(),
  to: z.enum(MEMBERSHIP_STATUSES),
  reason: optionalTrimmed(1000),
});

export const tierPatchSchema = z.object({
  tierId: z.uuid(),
  annualFeeMinor: optionalMoneyMajor,
  initiationFeeMinor: optionalMoneyMajor,
  positioning: optionalTrimmed(400),
  maxHouseholdMembers: z.coerce.number().int().min(0).max(50),
  maxDelegates: z.coerce.number().int().min(0).max(50),
  invitationAllowance: z.coerce.number().int().min(0).max(50),
});
export type TierPatchInput = z.infer<typeof tierPatchSchema>;

export const applicationTransitionSchema = z.object({
  applicationId: z.uuid(),
  to: z.enum(APPLICATION_STATUSES),
  note: optionalTrimmed(2000),
  infoRequest: optionalTrimmed(2000),
  introductionAt: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? new Date(v).toISOString() : null)),
});
export type ApplicationTransitionInput = z.infer<typeof applicationTransitionSchema>;

export const cardAdvanceSchema = z.object({
  cardId: z.uuid(),
  to: z.enum(CARD_STATUSES),
  carrier: optionalTrimmed(80),
  tracking: optionalTrimmed(120),
  reason: optionalTrimmed(400),
});

export const cardIssueSchema = z.object({
  memberId: z.uuid(),
  finish: z.enum(CARD_FINISHES).default("obsidian"),
  replaces: z
    .string()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export const cardActivationSchema = z.object({
  serial: z
    .string()
    .trim()
    .toUpperCase()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(
      z
        .string()
        .regex(
          /^BX-\d{4}-[A-Z0-9]{4}$/,
          "Enter the serial exactly as printed on the back of the card.",
        ),
    ),
});

/** Turn FormData into a plain object for zod. Repeated keys keep the last value. */
export function formToObject(form: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

export type FieldErrors = Partial<Record<string, string>>;

export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

// --- The Biluxr Network -----------------------------------------------------

const optionalDate = z
  .string()
  .trim()
  .optional()
  .transform((v, ctx) => {
    if (!v) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      ctx.addIssue({ code: "custom", message: "Use a date." });
      return z.NEVER;
    }
    return v;
  });

const optionalUuid = z
  .string()
  .optional()
  .transform((v) => (v && v.length > 0 ? v : null))
  .pipe(z.uuid().nullable());

export const providerTransitionSchema = z.object({
  providerId: z.uuid(),
  to: z.enum(PROVIDER_STATUSES),
  reason: optionalTrimmed(500),
});
export type ProviderTransitionInput = z.infer<typeof providerTransitionSchema>;

export const providerPatchSchema = z.object({
  providerId: z.uuid(),
  legalName: optionalTrimmed(200),
  serviceAreas: csvList(20, 80),
  capabilities: csvList(30, 80),
  testRequestStatus: z.enum(["not_started", "scheduled", "passed", "failed"]),
  contracted: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
  agreementReference: optionalTrimmed(300),
  termsSummary: optionalTrimmed(2000),
  notes: optionalTrimmed(4000),
});
export type ProviderPatchInput = z.infer<typeof providerPatchSchema>;

export const providerDocumentSchema = z.object({
  providerId: z.uuid(),
  kind: z.enum(PROVIDER_DOCUMENT_KINDS),
  title: trimmed(1, 200),
  issuer: optionalTrimmed(200),
  issuedOn: optionalDate,
  expiresOn: optionalDate,
  reference: optionalTrimmed(500),
});
export type ProviderDocumentInput = z.infer<typeof providerDocumentSchema>;

export const documentReviewSchema = z
  .object({
    documentId: z.uuid(),
    decision: z.enum(["verified", "rejected"]),
    reason: optionalTrimmed(500),
  })
  .refine((v) => v.decision !== "rejected" || v.reason, {
    message: "Say why it was rejected.",
    path: ["reason"],
  });
export type DocumentReviewInput = z.infer<typeof documentReviewSchema>;

export const prospectSchema = z.object({
  organization: trimmed(2, 200),
  categorySlug: optionalTrimmed(60),
  marketId: optionalUuid,
  priority: z.coerce.number().int().min(1).max(3).default(2),
  source: optionalTrimmed(200),
  website: optionalTrimmed(300),
  contactName: optionalTrimmed(160),
  contactRole: optionalTrimmed(160),
  contactEmail: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v.toLowerCase() : null))
    .pipe(z.email({ message: "Please enter a valid email address." }).nullable()),
  contactPhone: optionalTrimmed(40),
  valueHypothesis: optionalTrimmed(2000),
  nextStep: optionalTrimmed(500),
  nextStepDue: optionalDate,
  kind: z.enum(RELATIONSHIP_KINDS).default("supplier"),
  tier: optionalEnum(RELATIONSHIP_TIERS),
  division: optionalEnum(DIVISIONS),
  coverage: optionalTrimmed(300),
  recommendedPathway: optionalTrimmed(1000),
  pursueAt: optionalEnum(PURSUE_AT),
});
export type ProspectInput = z.infer<typeof prospectSchema>;

export const prospectPatchSchema = prospectSchema.extend({
  prospectId: z.uuid(),
  ownerId: optionalUuid,
  agreementReference: optionalTrimmed(300),
});
export type ProspectPatchInput = z.infer<typeof prospectPatchSchema>;

export const interactionSchema = z.object({
  prospectId: z.uuid(),
  kind: z.enum(PARTNERSHIP_INTERACTION_KINDS),
  summary: trimmed(1, 4000),
  occurredAt: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(v).toISOString() : null)),
});
export type InteractionInput = z.infer<typeof interactionSchema>;

export const stageTransitionSchema = z.object({
  prospectId: z.uuid(),
  to: z.enum(PARTNERSHIP_STAGES),
  reason: optionalTrimmed(500),
});
export type StageTransitionInput = z.infer<typeof stageTransitionSchema>;

export const draftRequestSchema = z.object({
  prospectId: z.uuid(),
  kind: z.enum(DRAFT_KINDS),
});

export const draftDecisionSchema = z.object({
  draftId: z.uuid(),
  decision: z.enum(["approved", "discarded"]),
  body: optionalTrimmed(8000),
});

export const engagementSchema = z.object({
  providerId: z.uuid(),
  requestId: optionalUuid,
  brief: trimmed(10, 4000),
  serviceDate: optionalDate,
  serviceWindow: optionalTrimmed(120),
  partySize: z
    .string()
    .optional()
    .transform((v) => (v ? Number(v) : null))
    .pipe(z.number().int().min(1).max(500).nullable()),
  guestDisplay: optionalTrimmed(160),
});
export type EngagementInput = z.infer<typeof engagementSchema>;

export const engagementCancelSchema = z.object({ engagementId: z.uuid() });

export const partnerResponseSchema = z.object({
  engagementId: z.uuid(),
  status: z.enum(ENGAGEMENT_STATUSES).refine((s) => s !== "requested" && s !== "cancelled", {
    message: "Please choose one of the options.",
  }),
  quote: moneyInput,
  note: optionalTrimmed(2000),
  confirmation: optionalTrimmed(120),
});
export type PartnerResponseInput = z.infer<typeof partnerResponseSchema>;

export const partnerDocumentSchema = providerDocumentSchema.omit({ providerId: true });
export type PartnerDocumentInput = z.infer<typeof partnerDocumentSchema>;

export const portalAccessSchema = z.object({
  providerId: z.uuid(),
  email,
  role: z.enum(["owner", "staff"]).default("staff"),
});

// --- Phase III: commercial infrastructure ----------------------------------

const optionalUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : null))
  .pipe(z.url({ message: "Use a full web address, starting https://." }).nullable());

export const evidenceSchema = z
  .object({
    prospectId: z.uuid(),
    claim: trimmed(3, 1000),
    sourceUrl: optionalUrl,
    basis: z.enum(["stated", "inferred"]),
    retrievedOn: optionalDate,
  })
  .refine((v) => v.basis === "inferred" || v.sourceUrl, {
    message: "A stated fact needs its source.",
    path: ["sourceUrl"],
  });
export type EvidenceInput = z.infer<typeof evidenceSchema>;

export const programSchema = z.object({
  prospectId: z.uuid(),
  programName: optionalTrimmed(200),
  applicationUrl: optionalUrl,
  contactChannel: optionalTrimmed(400),
  eligibility: optionalTrimmed(2000),
  accreditation: optionalTrimmed(1000),
  minimumProduction: optionalTrimmed(1000),
  setupCosts: optionalTrimmed(1000),
  recurringCosts: optionalTrimmed(1000),
  commission: optionalTrimmed(1000),
  api: optionalEnum(API_AVAILABILITY),
  sandbox: optionalEnum(["yes", "no", "unknown"] as const),
  whiteLabel: optionalTrimmed(1000),
  brandingRestrictions: optionalTrimmed(1000),
  merchantOfRecord: optionalTrimmed(1000),
  paymentModel: optionalTrimmed(1000),
  cancellationResponsibility: optionalTrimmed(1000),
  customerOwnership: optionalTrimmed(1000),
  dataOwnership: optionalTrimmed(1000),
  restrictions: optionalTrimmed(2000),
  integrationComplexity: optionalEnum(["low", "medium", "high", "unknown"] as const),
  integrationMethod: optionalEnum(INTEGRATION_METHODS),
  unresolvedQuestions: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, 20)
        .map((x) => x.slice(0, 300)),
    ),
  verifiedOn: optionalDate,
});
export type ProgramInput = z.infer<typeof programSchema>;

/** Scores arrive as score_<criterion>, basis_<criterion>, note_<criterion>. */
export function parseScores(form: Record<string, string>): OpportunityScores {
  const out: OpportunityScores = {};
  for (const c of SCORE_CRITERIA) {
    const raw = form[`score_${c}`];
    if (raw === undefined || raw === "") continue;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0 || value > 5) continue;
    const basis = form[`basis_${c}`] === "evidence" ? "evidence" : "inference";
    const note = (form[`note_${c}`] ?? "").trim().slice(0, 300);
    const score: CriterionScore = { value, basis };
    if (note) score.note = note;
    out[c] = score;
  }
  return out;
}

export const weightsSchema = z.object(
  Object.fromEntries(SCORE_CRITERIA.map((c) => [c, z.coerce.number().int().min(0).max(100)])) as {
    [K in (typeof SCORE_CRITERIA)[number]]: z.ZodCoercedNumber<unknown>;
  },
);

export const termsSchema = z.object({
  prospectId: z.uuid(),
  origin: z.enum(["biluxr", "partner"]),
  status: z.enum(["draft", "proposed", "countered"]),
  commission: optionalTrimmed(500),
  memberBenefits: optionalTrimmed(2000),
  pricing: optionalTrimmed(1000),
  paymentTerms: optionalTrimmed(1000),
  cancellation: optionalTrimmed(1000),
  exclusivity: optionalTrimmed(1000),
  marketing: optionalTrimmed(1000),
  dataHandling: optionalTrimmed(1000),
  termLength: optionalTrimmed(300),
  memberValue: z.coerce.number().int().min(0).max(5),
  memberValueNote: trimmed(3, 1000),
  notes: optionalTrimmed(2000),
});
export type TermsInput = z.infer<typeof termsSchema>;

export const termsDecisionSchema = z.object({
  termsId: z.uuid(),
  decision: z.enum(["proposed", "accepted", "rejected"]),
});

export const agreementSchema = z.object({
  prospectId: z.uuid(),
  kind: z.enum(AGREEMENT_KINDS),
  title: trimmed(3, 200),
  effectiveOn: optionalDate,
  expiresOn: optionalDate,
});
export type AgreementInput = z.infer<typeof agreementSchema>;

export const agreementTransitionSchema = z.object({
  agreementId: z.uuid(),
  to: z.enum(["draft", "legal_review", "ready_for_signature", "signed", "expired", "terminated"]),
  reference: optionalTrimmed(200),
  legalReviewNote: optionalTrimmed(2000),
  signedOn: optionalDate,
  counterpartySignatory: optionalTrimmed(200),
  terminatedReason: optionalTrimmed(500),
});
export type AgreementTransitionInput = z.infer<typeof agreementTransitionSchema>;

export const benefitSchema = z.object({
  prospectId: z.uuid(),
  title: trimmed(3, 160),
  description: trimmed(3, 2000),
  eligibility: csvList(8, 40),
  restrictions: optionalTrimmed(1000),
  validFrom: optionalDate,
  validUntil: optionalDate,
  availabilityDependent: checkbox,
  confirmationRequired: checkbox,
  redemptionInstructions: optionalTrimmed(1000),
  evidenceRef: optionalTrimmed(500),
});
export type BenefitInput = z.infer<typeof benefitSchema>;

export const benefitStatusSchema = z.object({
  benefitId: z.uuid(),
  status: z.enum(["draft", "active", "suspended", "expired"]),
  agreementId: optionalUuid,
});

export const senderSchema = z.object({
  displayName: trimmed(2, 120),
  title: optionalTrimmed(120),
  email,
  postalAddress: optionalTrimmed(300),
});

export const suppressionSchema = z.object({
  kind: z.enum(["email", "domain", "organization"]),
  value: trimmed(2, 200),
  reason: z.enum(SUPPRESSION_REASONS),
  note: optionalTrimmed(500),
});
export type SuppressionInput = z.infer<typeof suppressionSchema>;

export const outreachSchema = z
  .object({
    prospectId: z.uuid(),
    purpose: z.enum(OUTREACH_PURPOSES),
    senderId: optionalUuid,
    recipientEmail: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v.toLowerCase() : null))
      .pipe(z.email({ message: "Please enter a valid email address." }).nullable()),
    recipientChannel: optionalTrimmed(400),
    subject: trimmed(2, 200),
    body: trimmed(10, 8000),
    followUpDue: optionalDate,
    draftId: optionalUuid,
  })
  .refine((v) => v.recipientEmail || v.recipientChannel, {
    message: "Add a business address or a published contact channel.",
    path: ["recipientEmail"],
  });
export type OutreachInput = z.infer<typeof outreachSchema>;

export const outreachDecisionSchema = z.object({
  messageId: z.uuid(),
  decision: z.enum(["approved", "sent", "cancelled"]),
  reason: optionalTrimmed(500),
  /** Phase VII: what shows the message went (a sent-mail reference); required on the founder-led route. */
  evidence: optionalTrimmed(500),
});
export type OutreachDecisionInput = z.infer<typeof outreachDecisionSchema>;

export const followUpAuthorizationSchema = z.object({
  messageId: z.uuid(),
  prospectId: z.uuid(),
  note: z.string().trim().min(3, "Say what you are authorizing.").max(1000),
});

/** Phase VII: the founder adopts or withdraws the founder-led route. */
export const outreachPolicySchema = z.object({
  decision: z.enum(["adopted", "withdrawn"]),
  note: z.string().trim().min(10, "Record what you decide, in a sentence.").max(1000),
});

/** Phase VII: the founder authorizes one of their own messages, for the exact version read. */
export const founderAuthorizationSchema = z.object({
  messageId: z.uuid(),
  prospectId: z.uuid(),
  version: z.string().regex(/^[0-9a-f]{64}$/),
  note: z.string().trim().min(3, "Say what you are authorizing.").max(1000),
});

export const optOutSchema = z.object({
  prospectId: z.uuid(),
  email,
  note: optionalTrimmed(500),
});

export const introductionSchema = z.object({
  prospectId: z.uuid(),
  note: optionalTrimmed(1000),
  applicationId: optionalUuid,
});
export const introductionStatusSchema = z.object({
  introductionId: z.uuid(),
  status: z.enum(INTRODUCTION_STATUSES),
});
