/**
 * Biluxr domain model.
 *
 * These types mirror the Postgres schema in `supabase/migrations`. Enums are
 * declared once here as `as const` tuples so they can drive both TypeScript
 * types and runtime validation (zod) without drift.
 */

export const ROLES = ["applicant", "member", "concierge", "admin", "provider"] as const;
export type Role = (typeof ROLES)[number];
export const STAFF_ROLES: readonly Role[] = ["concierge", "admin"];

export const MARKET_STATUSES = ["planned", "preparing", "active", "paused"] as const;
export type MarketStatus = (typeof MARKET_STATUSES)[number];

export const MEMBERSHIP_STATUSES = [
  "pending_activation",
  "active",
  "paused",
  "lapsed",
  "cancelled",
] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const APPLICATION_STATUSES = [
  "submitted",
  "in_review",
  "info_requested",
  "introduction_scheduled",
  "conversation",
  "approved",
  "waitlisted",
  "declined",
  "withdrawn",
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const INVITATION_STATUSES = ["issued", "accepted", "expired", "revoked"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const REQUEST_STATUSES = [
  "received",
  "clarifying",
  "sourcing",
  "options_ready",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const REQUEST_PRIORITIES = ["standard", "priority", "urgent"] as const;
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];

/** Business verticals. Only `concierge` is built today; the rest are extension points. */
export const VERTICALS = ["concierge", "aviation", "residences", "private", "enterprise"] as const;
export type Vertical = (typeof VERTICALS)[number];

export const MESSAGE_AUTHOR_KINDS = ["member", "concierge", "system", "ai"] as const;
export type MessageAuthorKind = (typeof MESSAGE_AUTHOR_KINDS)[number];

export const MESSAGE_VISIBILITIES = ["member", "internal"] as const;
export type MessageVisibility = (typeof MESSAGE_VISIBILITIES)[number];

export const OPTION_STATUSES = [
  "draft",
  "presented",
  "accepted",
  "declined",
  "expired",
  "withdrawn",
] as const;
export type OptionStatus = (typeof OPTION_STATUSES)[number];

export const JOURNEY_STATUSES = [
  "planning",
  "confirmed",
  "underway",
  "completed",
  "cancelled",
] as const;
export type JourneyStatus = (typeof JOURNEY_STATUSES)[number];

export const JOURNEY_ITEM_KINDS = [
  "flight",
  "stay",
  "dining",
  "transfer",
  "experience",
  "event",
  "note",
] as const;
export type JourneyItemKind = (typeof JOURNEY_ITEM_KINDS)[number];

export const JOURNEY_ITEM_STATUSES = ["tentative", "confirmed", "cancelled"] as const;
export type JourneyItemStatus = (typeof JOURNEY_ITEM_STATUSES)[number];

export const PROVIDER_STATUSES = [
  "prospect",
  "vetting",
  "approved",
  "preferred",
  "paused",
  "removed",
] as const;
export type ProviderStatus = (typeof PROVIDER_STATUSES)[number];

export const ACCESS_OFFER_STATUSES = ["draft", "published", "archived"] as const;
export type AccessOfferStatus = (typeof ACCESS_OFFER_STATUSES)[number];

export const CARD_STATUSES = [
  "not_issued",
  "requested",
  "in_production",
  "issued",
  "shipped",
  "delivered",
  "active",
  "suspended",
  "replaced",
  "revoked",
  "expired",
] as const;
export type CardStatus = (typeof CARD_STATUSES)[number];

export const AI_EVENT_KINDS = ["intent_extraction", "clarification", "summary"] as const;
export type AiEventKind = (typeof AI_EVENT_KINDS)[number];

export const AI_REVIEW_STATUSES = [
  "proposed",
  "accepted",
  "edited",
  "dismissed",
  "failed",
] as const;
export type AiReviewStatus = (typeof AI_REVIEW_STATUSES)[number];

export const ONBOARDING_STATUSES = [
  "not_started",
  "welcome_call",
  "preferences",
  "first_request",
  "established",
] as const;
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number];

export const PREFERENCE_DOMAINS = [
  "travel",
  "stays",
  "dining",
  "wellness",
  "family",
  "communication",
  "gifting",
  "other",
] as const;
export type PreferenceDomain = (typeof PREFERENCE_DOMAINS)[number];

export const MEMBERSHIP_KINDS = ["individual", "household", "family", "private_office"] as const;
export type MembershipKind = (typeof MEMBERSHIP_KINDS)[number];

export const MEMBERSHIP_PERSON_ROLES = [
  "household",
  "delegate",
  "assistant",
  "representative",
] as const;
export type MembershipPersonRole = (typeof MEMBERSHIP_PERSON_ROLES)[number];

export const MEMBERSHIP_PERSON_STATUSES = ["invited", "active", "revoked"] as const;
export type MembershipPersonStatus = (typeof MEMBERSHIP_PERSON_STATUSES)[number];

export const MEMBERSHIP_EVENT_KINDS = [
  "created",
  "activated",
  "renewed",
  "tier_changed",
  "kind_changed",
  "pricing_changed",
  "suspended",
  "reinstated",
  "terminated",
  "owner_assigned",
  "founding_assigned",
  "note",
] as const;
export type MembershipEventKind = (typeof MEMBERSHIP_EVENT_KINDS)[number];

export const CARD_FINISHES = ["obsidian", "titanium", "ivory"] as const;
export type CardFinish = (typeof CARD_FINISHES)[number];

export const INVITATION_KINDS = ["member", "founder", "staff"] as const;
export type InvitationKind = (typeof INVITATION_KINDS)[number];

export const MEMBERSHIP_INTENTS = ["individual", "household", "family", "private_office"] as const;
export type MembershipIntent = (typeof MEMBERSHIP_INTENTS)[number];

export const CONTACT_PREFERENCES = ["email", "phone", "message", "in_person"] as const;
export type ContactPreference = (typeof CONTACT_PREFERENCES)[number];

export type ISODate = string; // YYYY-MM-DD
export type ISODateTime = string; // RFC 3339
export type UUID = string;

export interface Money {
  amountMinor: number; // integer minor units (cents)
  currency: string; // ISO 4217
}

export interface Market {
  id: UUID;
  slug: string;
  name: string;
  region: string;
  timezone: string;
  currency: string;
  status: MarketStatus;
  sortOrder: number;
}

export interface Profile {
  id: UUID;
  email: string;
  fullName: string;
  preferredName: string | null;
  phone: string | null;
  role: Role;
  timezone: string;
  homeMarketId: UUID | null;
  avatarInitials: string;
  createdAt: ISODateTime;
}

export interface ServiceDepthItem {
  label: string;
  value: string;
}

export interface MembershipTier {
  id: UUID;
  slug: string;
  name: string;
  description: string;
  annualFee: Money | null;
  initiationFee: Money | null;
  invitationAllowance: number;
  isActive: boolean;
  sortOrder: number;
  positioning: string;
  /** Shown on the public site. */
  isPublic: boolean;
  /** Internal pricing model only: never published, never a default tier. */
  isHypothesis: boolean;
  serviceDepth: ServiceDepthItem[];
  maxHouseholdMembers: number;
  maxDelegates: number;
  dedicatedLifestyleManager: boolean;
  responsePriority: RequestPriority;
}

export interface Privilege {
  id: UUID;
  tierId: UUID;
  title: string;
  description: string;
  sortOrder: number;
}

export interface Membership {
  id: UUID;
  memberId: UUID;
  tierId: UUID;
  status: MembershipStatus;
  memberNumber: string;
  startedAt: ISODateTime | null;
  renewsAt: ISODateTime | null;
  relationshipOwnerId: UUID | null;
  isFounding: boolean;
  createdAt: ISODateTime;
  kind: MembershipKind;
  /** Negotiated fees; null means the tier's fee applies. */
  annualFee: Money | null;
  initiationFee: Money | null;
  pricingNote: string | null;
  /** Override of the tier's invitation allowance. */
  invitationAllowance: number | null;
  foundingNumber: number | null;
  autoRenew: boolean;
  suspendedAt: ISODateTime | null;
  suspensionReason: string | null;
  terminatedAt: ISODateTime | null;
  terminationReason: string | null;
}

export interface MembershipEvent {
  id: UUID;
  membershipId: UUID;
  kind: MembershipEventKind;
  detail: Record<string, unknown>;
  note: string | null;
  actorId: UUID | null;
  createdAt: ISODateTime;
}

export interface MembershipPerson {
  id: UUID;
  membershipId: UUID;
  profileId: UUID | null;
  fullName: string;
  email: string | null;
  relationship: string | null;
  role: MembershipPersonRole;
  status: MembershipPersonStatus;
  canRequest: boolean;
  canViewRequests: boolean;
  canViewJourneys: boolean;
  canApprove: boolean;
  approvalLimitMinor: number;
  createdAt: ISODateTime;
  revokedAt: ISODateTime | null;
}

export interface Application {
  id: UUID;
  fullName: string;
  email: string;
  phone: string | null;
  city: string;
  marketSlug: string | null;
  occupation: string | null;
  referralSource: string | null;
  invitationCode: string | null;
  answers: Record<string, string>;
  status: ApplicationStatus;
  reviewerId: UUID | null;
  decisionNote: string | null;
  submittedAt: ISODateTime;
  decidedAt: ISODateTime | null;
  destinations: string[];
  interests: string[];
  membershipIntent: MembershipIntent | null;
  preferredContact: ContactPreference | null;
  introduction: string | null;
  referralName: string | null;
  ownerId: UUID | null;
  introductionAt: ISODateTime | null;
  infoRequest: string | null;
  foundingCandidate: boolean;
}

export interface ApplicationNote {
  id: UUID;
  applicationId: UUID;
  authorId: UUID | null;
  body: string;
  createdAt: ISODateTime;
}

export interface ApplicationEvent {
  id: UUID;
  applicationId: UUID;
  kind:
    | "submitted"
    | "status_changed"
    | "owner_assigned"
    | "introduction_scheduled"
    | "info_requested"
    | "invitation_linked";
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus | null;
  note: string | null;
  actorId: UUID | null;
  createdAt: ISODateTime;
}

export interface Invitation {
  id: UUID;
  inviterId: UUID | null;
  email: string | null;
  inviteeName: string | null;
  code: string; // Plain code is only returned at creation time.
  status: InvitationStatus;
  applicationId: UUID | null;
  expiresAt: ISODateTime;
  createdAt: ISODateTime;
  kind: InvitationKind;
  personalMessage: string | null;
  senderDisplay: string | null;
  openedAt: ISODateTime | null;
  acceptedAt: ISODateTime | null;
}

/** What an invitation page may show about a valid invitation. */
export interface InvitationPreview {
  inviteeName: string | null;
  senderDisplay: string | null;
  personalMessage: string | null;
  kind: InvitationKind;
  expiresAt: ISODateTime;
}

export interface RequestCategory {
  id: UUID;
  slug: string;
  name: string;
  vertical: Vertical;
  isActive: boolean;
  sortOrder: number;
}

export interface ServiceRequest {
  id: UUID;
  reference: string;
  memberId: UUID;
  categorySlug: string | null;
  vertical: Vertical;
  title: string;
  brief: string;
  status: RequestStatus;
  priority: RequestPriority;
  marketId: UUID | null;
  assigneeId: UUID | null;
  startsAt: ISODateTime | null;
  endsAt: ISODateTime | null;
  timezone: string | null;
  partySize: number | null;
  budget: Money | null;
  location: string | null;
  firstResponseDueAt: ISODateTime | null;
  firstRespondedAt: ISODateTime | null;
  journeyId: UUID | null;
  details: Record<string, unknown>;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface RequestMessage {
  id: UUID;
  requestId: UUID;
  authorId: UUID | null;
  authorKind: MessageAuthorKind;
  authorName: string;
  body: string;
  visibility: MessageVisibility;
  createdAt: ISODateTime;
}

export interface RequestOption {
  id: UUID;
  requestId: UUID;
  providerId: UUID | null;
  title: string;
  summary: string;
  price: Money | null;
  status: OptionStatus;
  expiresAt: ISODateTime | null;
  respondedAt: ISODateTime | null;
  sortOrder: number;
  createdAt: ISODateTime;
}

export interface RequestEvent {
  id: UUID;
  requestId: UUID;
  kind:
    | "status_changed"
    | "assigned"
    | "option_presented"
    | "option_accepted"
    | "option_declined"
    | "created";
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus | null;
  actorId: UUID | null;
  note: string | null;
  createdAt: ISODateTime;
}

export interface Journey {
  id: UUID;
  memberId: UUID;
  title: string;
  summary: string | null;
  status: JourneyStatus;
  startsOn: ISODate | null;
  endsOn: ISODate | null;
  primaryMarketId: UUID | null;
  createdAt: ISODateTime;
}

export interface JourneyItem {
  id: UUID;
  journeyId: UUID;
  requestId: UUID | null;
  kind: JourneyItemKind;
  title: string;
  detail: string | null;
  location: string | null;
  startsAt: ISODateTime | null;
  endsAt: ISODateTime | null;
  timezone: string | null;
  status: JourneyItemStatus;
  sortOrder: number;
}

export interface Provider {
  id: UUID;
  name: string;
  categorySlug: string | null;
  marketId: UUID | null;
  status: ProviderStatus;
  isFounding: boolean;
  website: string | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  termsSummary: string | null;
  notes: string | null;
  testRequestStatus: "not_started" | "scheduled" | "passed" | "failed";
  performanceScore: number | null; // 0–100, set by staff review
  createdAt: ISODateTime;
  legalName: string | null;
  serviceAreas: string[];
  capabilities: string[];
  contracted: boolean;
  agreementReference: string | null;
  vettedAt: ISODateTime | null;
  pausedReason: string | null;
}

// --- The Biluxr Network -----------------------------------------------------

export const PROVIDER_DOCUMENT_KINDS = [
  "insurance",
  "operating_certificate",
  "license",
  "agreement",
  "tax_form",
  "safety_audit",
  "other",
] as const;
export type ProviderDocumentKind = (typeof PROVIDER_DOCUMENT_KINDS)[number];
export const PROVIDER_DOCUMENT_STATUSES = ["pending", "verified", "rejected"] as const;
export type ProviderDocumentStatus = (typeof PROVIDER_DOCUMENT_STATUSES)[number];

export interface ProviderDocument {
  id: UUID;
  providerId: UUID;
  kind: ProviderDocumentKind;
  title: string;
  reference: string | null;
  issuer: string | null;
  issuedOn: ISODate | null;
  expiresOn: ISODate | null;
  status: ProviderDocumentStatus;
  verifiedBy: UUID | null;
  verifiedAt: ISODateTime | null;
  rejectionReason: string | null;
  uploadedBy: UUID | null;
  createdAt: ISODateTime;
}

export interface CategoryRequirement {
  categorySlug: string;
  documentKind: ProviderDocumentKind;
  note: string | null;
}

/** The relationship lifecycle (SQL enum `relationship_stage`). */
export const PARTNERSHIP_STAGES = [
  "discovered",
  "researched",
  "qualified",
  "outreach_prepared",
  "contacted",
  "discussion",
  "negotiation",
  "vetting",
  "agreement",
  "integration",
  "active",
  "inactive",
  "paused",
  "declined",
  "terminated",
] as const;
export type PartnershipStage = (typeof PARTNERSHIP_STAGES)[number];

export const PARTNERSHIP_INTERACTION_KINDS = [
  "note",
  "call",
  "meeting",
  "email_logged",
  "proposal_shared",
  "agreement_shared",
  "site_visit",
] as const;
export type PartnershipInteractionKind = (typeof PARTNERSHIP_INTERACTION_KINDS)[number];

export interface PartnershipProspect {
  id: UUID;
  organization: string;
  categorySlug: string | null;
  marketId: UUID | null;
  stage: PartnershipStage;
  ownerId: UUID | null;
  priority: 1 | 2 | 3;
  source: string | null;
  website: string | null;
  contactName: string | null;
  contactRole: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  valueHypothesis: string | null;
  nextStep: string | null;
  nextStepDue: ISODate | null;
  providerId: UUID | null;
  agreementReference: string | null;
  signedAt: ISODateTime | null;
  activatedAt: ISODateTime | null;
  declinedReason: string | null;
  pausedReason: string | null;
  kind: RelationshipKind;
  tier: RelationshipTier | null;
  division: Division | null;
  coverage: string | null;
  recommendedPathway: string | null;
  pursueAt: PursueAt | null;
  scores: OpportunityScores;
  inactiveReason: string | null;
  terminatedReason: string | null;
  researchRef: string | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface PartnershipInteraction {
  id: UUID;
  prospectId: UUID;
  kind: PartnershipInteractionKind;
  summary: string;
  occurredAt: ISODateTime;
  actorId: UUID | null;
}

export interface PartnershipEvent {
  id: number;
  prospectId: UUID;
  fromStage: PartnershipStage | null;
  toStage: PartnershipStage;
  actorId: UUID | null;
  createdAt: ISODateTime;
}

export const RELATIONSHIP_KINDS = ["supplier", "distribution", "referral"] as const;
export type RelationshipKind = (typeof RELATIONSHIP_KINDS)[number];
export const RELATIONSHIP_TIERS = ["distribution", "preferred", "strategic"] as const;
export type RelationshipTier = (typeof RELATIONSHIP_TIERS)[number];
export const DIVISIONS = [
  "hospitality",
  "aviation",
  "residences",
  "yachts",
  "mobility",
  "experiences",
  "dining",
  "wellness",
  "private",
  "distribution",
] as const;
export type Division = (typeof DIVISIONS)[number];
export const PURSUE_AT = [
  "corporate",
  "regional",
  "property",
  "advisor_program",
  "consortium",
  "direct",
] as const;
export type PursueAt = (typeof PURSUE_AT)[number];

export const SCORE_CRITERIA = [
  "member_value",
  "commercial_accessibility",
  "brand_alignment",
  "coverage",
  "revenue_potential",
  "integration_feasibility",
  "operational_reliability",
] as const;
export type ScoreCriterion = (typeof SCORE_CRITERIA)[number];
export interface CriterionScore {
  value: number;
  /** evidence: a cited source supports it. inference: our judgement. */
  basis: "evidence" | "inference";
  note?: string;
}
export type OpportunityScores = Partial<Record<ScoreCriterion, CriterionScore>>;
export type OpportunityWeights = Record<ScoreCriterion, number>;

export interface ResearchEvidence {
  id: UUID;
  prospectId: UUID;
  claim: string;
  sourceUrl: string | null;
  basis: "stated" | "inferred";
  retrievedOn: ISODate | null;
  createdAt: ISODateTime;
}

export const API_AVAILABILITY = ["yes", "no", "partner_only", "unknown"] as const;
export const INTEGRATION_METHODS = ["api", "webhook", "feed", "portal", "email", "manual"] as const;
export type IntegrationMethod = (typeof INTEGRATION_METHODS)[number];

/** Researched programme terms. Null means "requires direct discussion". */
export interface PartnerProgram {
  prospectId: UUID;
  programName: string | null;
  applicationUrl: string | null;
  contactChannel: string | null;
  eligibility: string | null;
  accreditation: string | null;
  minimumProduction: string | null;
  setupCosts: string | null;
  recurringCosts: string | null;
  commission: string | null;
  api: (typeof API_AVAILABILITY)[number] | null;
  sandbox: "yes" | "no" | "unknown" | null;
  whiteLabel: string | null;
  brandingRestrictions: string | null;
  merchantOfRecord: string | null;
  paymentModel: string | null;
  cancellationResponsibility: string | null;
  customerOwnership: string | null;
  dataOwnership: string | null;
  restrictions: string | null;
  integrationComplexity: "low" | "medium" | "high" | "unknown" | null;
  integrationMethod: IntegrationMethod | null;
  unresolvedQuestions: string[];
  verifiedOn: ISODate | null;
}

export const TERMS_STATUSES = [
  "draft",
  "proposed",
  "countered",
  "accepted",
  "rejected",
  "superseded",
] as const;
export type TermsStatus = (typeof TERMS_STATUSES)[number];
export interface PartnerTerms {
  id: UUID;
  prospectId: UUID;
  version: number;
  origin: "biluxr" | "partner";
  status: TermsStatus;
  commission: string | null;
  memberBenefits: string | null;
  pricing: string | null;
  paymentTerms: string | null;
  cancellation: string | null;
  exclusivity: string | null;
  marketing: string | null;
  dataHandling: string | null;
  termLength: string | null;
  memberValue: number;
  memberValueNote: string;
  notes: string | null;
  decidedAt: ISODateTime | null;
  createdAt: ISODateTime;
}

export const AGREEMENT_KINDS = [
  "referral",
  "commission",
  "preferred_partner",
  "distribution",
  "nda",
  "data_processing",
  "services",
] as const;
export type AgreementKind = (typeof AGREEMENT_KINDS)[number];
export const AGREEMENT_STATUSES = [
  "draft",
  "legal_review",
  "ready_for_signature",
  "signed",
  "expired",
  "terminated",
] as const;
export type AgreementStatus = (typeof AGREEMENT_STATUSES)[number];
export interface PartnerAgreement {
  id: UUID;
  prospectId: UUID;
  kind: AgreementKind;
  title: string;
  status: AgreementStatus;
  reference: string | null;
  legalReviewNote: string | null;
  effectiveOn: ISODate | null;
  expiresOn: ISODate | null;
  signedOn: ISODate | null;
  counterpartySignatory: string | null;
  authorizedBy: UUID | null;
  authorizedAt: ISODateTime | null;
  terminatedReason: string | null;
  createdAt: ISODateTime;
}

export const BENEFIT_STATUSES = ["draft", "active", "suspended", "expired"] as const;
export type BenefitStatus = (typeof BENEFIT_STATUSES)[number];
export interface MemberBenefit {
  id: UUID;
  prospectId: UUID;
  agreementId: UUID | null;
  title: string;
  description: string;
  eligibility: string[];
  restrictions: string | null;
  validFrom: ISODate | null;
  validUntil: ISODate | null;
  availabilityDependent: boolean;
  confirmationRequired: boolean;
  status: BenefitStatus;
  createdAt: ISODateTime;
  /** How a member redeems it; required before it goes live. */
  redemptionInstructions?: string | null;
  /** The agreement clause or written confirmation that supports it; required to activate. */
  evidenceRef?: string | null;
  verifiedAt?: ISODateTime | null;
}

/** What a member sees of a benefit: no commercial detail. */
export interface MyBenefit {
  id: UUID;
  partner: string;
  division: Division | null;
  title: string;
  description: string;
  restrictions: string | null;
  validUntil: ISODate | null;
  availabilityDependent: boolean;
  confirmationRequired: boolean;
  redemptionInstructions?: string | null;
  verifiedAt?: ISODateTime | null;
}

export interface SenderIdentity {
  id: UUID;
  displayName: string;
  title: string | null;
  email: string;
  status: "pending" | "approved" | "revoked";
  approvedAt: ISODateTime | null;
  /** Phase VI: the physical postal address every commercial email must carry. */
  postalAddress?: string | null;
}

export const SUPPRESSION_REASONS = ["opt_out", "bounced", "do_not_contact", "legal_hold"] as const;
export type SuppressionReason = (typeof SUPPRESSION_REASONS)[number];
export interface OutreachSuppression {
  id: UUID;
  kind: "email" | "domain" | "organization";
  value: string;
  reason: SuppressionReason;
  note: string | null;
  createdAt: ISODateTime;
}

export const OUTREACH_PURPOSES = [
  "introduction",
  "follow_up",
  "proposal",
  "meeting_request",
] as const;
export type OutreachPurpose = (typeof OUTREACH_PURPOSES)[number];
export type OutreachStatus = "draft" | "approved" | "sent" | "cancelled";
export interface OutreachMessage {
  id: UUID;
  prospectId: UUID;
  draftId: UUID | null;
  purpose: OutreachPurpose;
  senderId: UUID | null;
  recipientEmail: string | null;
  recipientChannel: string | null;
  subject: string;
  body: string;
  status: OutreachStatus;
  approvedBy: UUID | null;
  approvedAt: ISODateTime | null;
  sentAt: ISODateTime | null;
  sentBy: UUID | null;
  followUpDue: ISODate | null;
  cancelledReason: string | null;
  createdBy: UUID | null;
  createdAt: ISODateTime;
  /** Phase IV: the founder-authorized batch this message belongs to, and its brief. */
  batchId?: UUID | null;
  queue?: "distribution" | "provider" | "referral" | null;
  objective?: string | null;
  researchSummary?: string | null;
  followUpPlan?: string | null;
  ownerLabel?: string | null;
  rank?: number | null;
  brief?: Record<string, unknown>;
  /** Phase VI: a follow-up is sent only after the founder authorizes that follow-up. */
  followUpAuthorizedAt?: ISODateTime | null;
  followUpAuthorizedBy?: UUID | null;
  /** Phase VII: who approved it — a second person, or the founder under the adopted founder-led policy. */
  approvalPath?: "second_person" | "founder_led";
  /** SHA-256 of the subject and body the founder read and authorized. */
  founderVersion?: string | null;
  founderAuthorizationNote?: string | null;
  /** What shows it was sent (a sent-mail reference). */
  sentEvidence?: string | null;
}

export const INTRODUCTION_STATUSES = [
  "introduced",
  "applied",
  "approved",
  "member",
  "declined",
  "withdrawn",
] as const;
export interface ReferralIntroduction {
  id: UUID;
  prospectId: UUID;
  applicationId: UUID | null;
  note: string | null;
  status: (typeof INTRODUCTION_STATUSES)[number];
  introducedOn: ISODate;
  compensationDue: boolean;
  createdAt: ISODateTime;
}

export const DRAFT_KINDS = [
  "introduction",
  "follow_up",
  "proposal_outline",
  "meeting_brief",
] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];
export type DraftStatus = "draft" | "approved" | "discarded";

/** One fact a draft relies on, and where it came from. */
export interface DraftSource {
  label: string;
  origin: "record" | "interaction" | "staff";
}

export interface PartnershipDraft {
  id: UUID;
  prospectId: UUID;
  kind: DraftKind;
  body: string;
  sources: DraftSource[];
  generator: string;
  status: DraftStatus;
  createdBy: UUID | null;
  approvedBy: UUID | null;
  approvedAt: ISODateTime | null;
  createdAt: ISODateTime;
}

export const ENGAGEMENT_STATUSES = [
  "requested",
  "accepted",
  "declined",
  "quoted",
  "confirmed",
  "completed",
  "cancelled",
] as const;
export type EngagementStatus = (typeof ENGAGEMENT_STATUSES)[number];

/** What a partner may see of an engagement. No request, member or staff identifiers. */
export interface PartnerEngagement {
  id: UUID;
  reference: string;
  brief: string;
  serviceDate: ISODate | null;
  serviceWindow: string | null;
  partySize: number | null;
  guestDisplay: string;
  status: EngagementStatus;
  quote: Money | null;
  partnerNote: string | null;
  confirmationReference: string | null;
  respondedAt: ISODateTime | null;
  createdAt: ISODateTime;
}

export interface ProviderEngagement extends PartnerEngagement {
  providerId: UUID;
  requestId: UUID | null;
  createdBy: UUID | null;
}

export interface ProviderUser {
  providerId: UUID;
  userId: UUID;
  role: "owner" | "staff";
  createdAt: ISODateTime;
  revokedAt: ISODateTime | null;
}

export interface PartnerProfile {
  providerId: UUID;
  name: string;
  categorySlug: string | null;
  marketName: string | null;
  status: ProviderStatus;
  contracted: boolean;
  vettingGaps: ProviderDocumentKind[];
}

export interface PartnerApplication {
  id: UUID;
  organization: string;
  contactName: string;
  email: string;
  phone: string | null;
  categorySlug: string | null;
  city: string;
  website: string | null;
  message: string;
  status: "submitted" | "in_review" | "accepted" | "declined";
  submittedAt: ISODateTime;
}

export interface MemberPreference {
  id: UUID;
  memberId: UUID;
  domain: PreferenceDomain;
  label: string;
  value: string;
  source: "member" | "concierge";
  updatedAt: ISODateTime;
}

export interface MemberPerson {
  id: UUID;
  memberId: UUID;
  name: string;
  relationship: string;
  notes: string | null;
  birthday: ISODate | null;
}

export interface AccessOffer {
  id: UUID;
  title: string;
  summary: string;
  detail: string | null;
  providerId: UUID | null;
  marketId: UUID | null;
  minimumTierSlug: string | null;
  availableFrom: ISODateTime | null;
  availableUntil: ISODateTime | null;
  status: AccessOfferStatus;
}

export interface CardProgram {
  id: UUID;
  slug: string;
  name: string;
  description: string;
  isActive: boolean;
}

export interface MemberCard {
  id: UUID;
  memberId: UUID;
  programId: UUID;
  status: CardStatus;
  lastFour: string | null;
  requestedAt: ISODateTime | null;
  issuedAt: ISODateTime | null;
  serial: string | null;
  finish: CardFinish;
  activatedAt: ISODateTime | null;
  shippingCarrier: string | null;
  trackingReference: string | null;
  shippedAt: ISODateTime | null;
  deliveredAt: ISODateTime | null;
  expiresAt: ISODateTime | null;
  revokedAt: ISODateTime | null;
  revocationReason: string | null;
  replacesCardId: UUID | null;
  createdAt: ISODateTime;
}

export interface CardEvent {
  id: UUID;
  cardId: UUID;
  fromStatus: CardStatus | null;
  toStatus: CardStatus;
  note: string | null;
  actorId: UUID | null;
  createdAt: ISODateTime;
}

export interface CredentialVerification {
  valid: boolean;
  designation: string | null;
  memberSince: number | null;
}

export interface AiEvent {
  id: UUID;
  kind: AiEventKind;
  requestId: UUID | null;
  memberId: UUID | null;
  model: string;
  promptVersion: string;
  output: Record<string, unknown>;
  status: AiReviewStatus;
  reviewedBy: UUID | null;
  reviewedAt: ISODateTime | null;
  latencyMs: number | null;
  inputTokens: number | null;
  outputTokens: number | null;
  error: string | null;
  createdAt: ISODateTime;
}

export interface FoundingMember {
  id: UUID;
  memberId: UUID | null;
  applicationId: UUID | null;
  displayName: string;
  referralSource: string | null;
  relationshipOwnerId: UUID | null;
  onboardingStatus: OnboardingStatus;
  preferencesCompleted: boolean;
  firstRequestAt: ISODateTime | null;
  satisfaction: number | null; // 1–5
  referralPotential: "low" | "medium" | "high" | null;
  notes: string | null;
}

export interface FoundingProvider {
  id: UUID;
  providerId: UUID;
  vettingStatus: "not_started" | "in_progress" | "passed" | "failed";
  termsStatus: "not_started" | "negotiating" | "agreed";
  testRequestStatus: "not_started" | "scheduled" | "passed" | "failed";
  performanceNote: string | null;
  preferredStatus: boolean;
}

export interface ServiceLevelTarget {
  priority: RequestPriority;
  firstResponseMinutes: number;
  optionsWithinHours: number;
}

export interface FeeRule {
  id: UUID;
  key: string;
  label: string;
  kind: "percentage" | "fixed";
  basisPoints: number | null;
  amount: Money | null;
  appliesTo: Vertical | "all";
  isActive: boolean;
}

export interface NotificationTemplate {
  id: UUID;
  key: string;
  channel: "email" | "sms" | "push";
  subject: string | null;
  body: string;
  isActive: boolean;
}

export interface ContactInquiry {
  id: UUID;
  name: string;
  email: string;
  topic: "membership" | "consultation" | "introduction" | "partnership" | "press" | "other";
  message: string;
  handled: boolean;
  createdAt: ISODateTime;
}
