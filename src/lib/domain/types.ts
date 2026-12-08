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

export const PARTNERSHIP_STAGES = [
  "identified",
  "researching",
  "contacted",
  "in_conversation",
  "proposal",
  "negotiating",
  "agreement_sent",
  "signed",
  "onboarding",
  "activated",
  "paused",
  "declined",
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
  topic: "membership" | "partnership" | "press" | "other";
  message: string;
  createdAt: ISODateTime;
}
