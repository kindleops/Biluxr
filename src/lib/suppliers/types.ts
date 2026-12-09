/**
 * The unified supplier integration layer: one contract for every way Biluxr
 * reaches a supplier — an API, a webhook, a feed, a partner portal, email, or
 * a person on the phone. Adapters declare what they can do; nothing is
 * assumed. Every result carries provenance, so a screen can always say where
 * a fact came from, how fresh it is, and how far it can be relied on.
 *
 * Product truth: an adapter that is not connected says so (credentials or an
 * agreement required). No adapter returns invented availability, prices or
 * confirmations.
 */
import type { IntegrationMethod } from "@/lib/domain/types";

export const SUPPLIER_CATEGORIES = [
  "hotel",
  "aviation",
  "yacht",
  "residence",
  "mobility",
  "experience",
  "dining",
  "wellness",
] as const;
export type SupplierCategory = (typeof SUPPLIER_CATEGORIES)[number];

export const CAPABILITIES = [
  "search",
  "availability",
  "quote",
  "rates",
  "benefits",
  "reservation",
  "confirmation",
  "cancellation",
  "refund",
  "change",
  "messaging",
  "documents",
  "webhooks",
] as const;
export type Capability = (typeof CAPABILITIES)[number];

/** Read operations may be cached and retried; the rest change state. */
export const READ_CAPABILITIES: readonly Capability[] = [
  "search",
  "availability",
  "rates",
  "benefits",
  "confirmation",
  "documents",
];

/**
 * How far a member-facing fact can be relied on, weakest to strongest.
 * - editorial: written by Biluxr; says nothing about a date.
 * - request: can be asked for; a concierge confirms with the supplier.
 * - indicative: a price or availability seen recently, not held.
 * - verified: confirmed by the supplier for these dates, not yet booked.
 * - member_benefit: a contracted benefit under a signed agreement.
 * - bookable: can be reserved through a connected, contracted integration.
 */
export const AVAILABILITY_CLASSES = [
  "editorial",
  "request",
  "indicative",
  "verified",
  "member_benefit",
  "bookable",
] as const;
export type AvailabilityClass = (typeof AVAILABILITY_CLASSES)[number];

export const ADAPTER_STATUSES = [
  "operational",
  "manual",
  "test_only",
  "credentials_required",
  "agreement_required",
  "not_started",
] as const;
export type AdapterStatus = (typeof ADAPTER_STATUSES)[number];

export interface AdapterDescriptor {
  id: string;
  name: string;
  categories: SupplierCategory[];
  method: IntegrationMethod;
  capabilities: Capability[];
  /** The status the code supports; the registry lowers it if credentials are missing. */
  status: AdapterStatus;
  /** What must exist before this adapter can operate, in plain words. */
  requirements: string[];
  /** Environment keys holding this adapter's credentials (names only). */
  credentialKeys: string[];
  /** The research record (research_ref) that documents the programme. */
  researchRef?: string;
  docsUrl?: string;
  /** A labelled test implementation: never available in production. */
  test: boolean;
  timeoutMs: number;
  rateLimitPerMinute: number;
  cacheTtlSeconds: number;
}

export interface Provenance {
  adapterId: string;
  method: IntegrationMethod;
  /** Who said so: "supplier API", "partner portal (staff-recorded)", "test fixture"… */
  source: string;
  retrievedAt: string;
  /** After this, the fact must be re-checked before it is shown as current. */
  expiresAt: string | null;
  availabilityClass: AvailabilityClass;
  test: boolean;
  cached?: boolean;
}

export const SUPPLIER_ERROR_CODES = [
  "not_supported",
  "credentials_required",
  "agreement_required",
  "not_authorized",
  "requires_human",
  "timeout",
  "rate_limited",
  "invalid_request",
  "upstream_error",
] as const;
export type SupplierErrorCode = (typeof SUPPLIER_ERROR_CODES)[number];

export interface SupplierError {
  code: SupplierErrorCode;
  message: string;
  retryable: boolean;
  requirements?: string[];
}

export type SupplierResult<T> =
  { ok: true; data: T; provenance: Provenance } | { ok: false; error: SupplierError };

export interface Money {
  /** Minor units (cents). */
  amountMinor: number;
  /** ISO 4217, upper case. */
  currency: string;
}

export interface SearchQuery {
  category: SupplierCategory;
  marketSlug?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  partySize?: number;
  text?: string;
}

export interface Offering {
  id: string;
  supplierRef: string;
  title: string;
  category: SupplierCategory;
  location?: string;
  summary?: string;
  availabilityClass: AvailabilityClass;
  price?: { money: Money; basis: "indicative" | "quoted" | "contracted" };
  benefits?: string[];
}

export interface AvailabilityQuery {
  offeringId: string;
  startDate: string;
  endDate?: string;
  partySize?: number;
}

export interface Availability {
  offeringId: string;
  status: "available" | "unavailable" | "on_request" | "unknown";
  checkedAt: string;
}

export interface QuoteRequest {
  offeringId: string;
  startDate: string;
  endDate?: string;
  partySize?: number;
  notes?: string;
  idempotencyKey: string;
}

export interface Quote {
  id: string;
  offeringId: string;
  total: Money;
  breakdown?: { label: string; money: Money }[];
  cancellationPolicy: string | null;
  validUntil: string | null;
  terms: string | null;
}

/**
 * Only what a supplier needs to fulfil the request. No date of birth,
 * passport, payment card or home address passes through this layer.
 */
export interface GuestDetails {
  name: string;
  partySize: number;
  arrival?: string;
  requests?: string;
}

export interface ReservationRequest {
  quoteId: string;
  idempotencyKey: string;
  guest: GuestDetails;
  /** The staff member who authorized the booking, and the member's approval reference. */
  authorizedBy: string;
  memberApprovalRef: string;
}

export interface Reservation {
  id: string;
  supplierRef: string;
  status: "pending" | "confirmed" | "declined" | "cancelled";
  confirmationNumber: string | null;
  total: Money | null;
  cancellationPolicy: string | null;
}

export interface CancellationRequest {
  reservationId: string;
  idempotencyKey: string;
  reason: string;
  authorizedBy: string;
}

export interface Cancellation {
  reservationId: string;
  status: "requested" | "cancelled" | "refused";
  fee: Money | null;
}

export interface RefundRequest {
  reservationId: string;
  idempotencyKey: string;
  amount: Money;
  authorizedBy: string;
}

export interface Refund {
  reservationId: string;
  status: "requested" | "refunded" | "refused";
  amount: Money;
}

export interface ChangeRequest {
  reservationId: string;
  idempotencyKey: string;
  changes: { startDate?: string; endDate?: string; partySize?: number; requests?: string };
  authorizedBy: string;
}

export interface SupplierMessage {
  reservationId?: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}

export interface SupplierDocument {
  id: string;
  kind: "confirmation" | "invoice" | "voucher" | "terms" | "other";
  name: string;
  url: string | null;
}

export interface WebhookEvent {
  kind: "reservation.updated" | "availability.changed" | "message.received" | "other";
  reference: string;
  occurredAt: string;
  payload: Record<string, unknown>;
}

export interface CallContext {
  actorId: string | null;
  env: "production" | "staging" | "development" | "test";
  signal?: AbortSignal;
}

/** A supplier integration. Implement only what the supplier really offers. */
export interface SupplierAdapter {
  descriptor: AdapterDescriptor;
  search?(q: SearchQuery, ctx: CallContext): Promise<SupplierResult<Offering[]>>;
  availability?(q: AvailabilityQuery, ctx: CallContext): Promise<SupplierResult<Availability>>;
  quote?(q: QuoteRequest, ctx: CallContext): Promise<SupplierResult<Quote>>;
  rates?(offeringId: string, ctx: CallContext): Promise<SupplierResult<Quote[]>>;
  benefits?(offeringId: string, ctx: CallContext): Promise<SupplierResult<string[]>>;
  reserve?(r: ReservationRequest, ctx: CallContext): Promise<SupplierResult<Reservation>>;
  confirmation?(reservationId: string, ctx: CallContext): Promise<SupplierResult<Reservation>>;
  cancel?(r: CancellationRequest, ctx: CallContext): Promise<SupplierResult<Cancellation>>;
  refund?(r: RefundRequest, ctx: CallContext): Promise<SupplierResult<Refund>>;
  change?(r: ChangeRequest, ctx: CallContext): Promise<SupplierResult<Reservation>>;
  message?(m: SupplierMessage, ctx: CallContext): Promise<SupplierResult<{ id: string }>>;
  documents?(reservationId: string, ctx: CallContext): Promise<SupplierResult<SupplierDocument[]>>;
  parseWebhook?(
    headers: Record<string, string>,
    body: string,
    ctx: CallContext,
  ): Promise<SupplierResult<WebhookEvent>>;
}

export const AVAILABILITY_LABEL: Record<AvailabilityClass, string> = {
  editorial: "Editorial",
  request: "On request",
  indicative: "Indicative",
  verified: "Confirmed for your dates",
  member_benefit: "Member benefit",
  bookable: "Bookable",
};

export const AVAILABILITY_DESCRIPTION: Record<AvailabilityClass, string> = {
  editorial: "Chosen by Biluxr. Nothing is held; your concierge checks dates.",
  request: "Available to request. Your concierge confirms with the provider.",
  indicative: "A recent price or availability. Not held, and may change.",
  verified: "The provider has confirmed it for your dates. Not yet booked.",
  member_benefit: "Included under a signed agreement, subject to its conditions.",
  bookable: "Can be reserved directly once you approve.",
};

export const ADAPTER_STATUS_LABEL: Record<AdapterStatus, string> = {
  operational: "Operational",
  manual: "Manual (staff)",
  test_only: "Test implementation",
  credentials_required: "Credentials required",
  agreement_required: "Agreement required",
  not_started: "Not started",
};

export const CAPABILITY_LABEL: Record<Capability, string> = {
  search: "Search",
  availability: "Availability",
  quote: "Quote",
  rates: "Rates",
  benefits: "Benefits",
  reservation: "Reservation",
  confirmation: "Confirmation",
  cancellation: "Cancellation",
  refund: "Refund",
  change: "Change",
  messaging: "Messaging",
  documents: "Documents",
  webhooks: "Webhooks",
};
