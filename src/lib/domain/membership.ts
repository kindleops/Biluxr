import type {
  ApplicationStatus,
  CardStatus,
  Membership,
  MembershipKind,
  MembershipPersonRole,
  MembershipStatus,
  MembershipTier,
  Money,
} from "./types";

/**
 * Membership, application and card lifecycles. The database enforces the same
 * graphs in triggers (`membership_transition_allowed`,
 * `application_transition_allowed`, `card_transition_allowed`); unit tests
 * parse the migration and fail if TypeScript and SQL drift apart.
 */

export const MEMBERSHIP_TRANSITIONS: Record<MembershipStatus, readonly MembershipStatus[]> = {
  pending_activation: ["active", "cancelled"],
  active: ["paused", "lapsed", "cancelled"],
  paused: ["active", "cancelled"],
  lapsed: ["active", "cancelled"],
  cancelled: [],
};

export const APPLICATION_TRANSITIONS: Record<ApplicationStatus, readonly ApplicationStatus[]> = {
  submitted: ["in_review", "declined", "withdrawn"],
  in_review: [
    "info_requested",
    "introduction_scheduled",
    "conversation",
    "approved",
    "waitlisted",
    "declined",
    "withdrawn",
  ],
  info_requested: ["in_review", "declined", "withdrawn"],
  introduction_scheduled: ["in_review", "approved", "waitlisted", "declined", "withdrawn"],
  conversation: ["in_review", "approved", "waitlisted", "declined", "withdrawn"],
  waitlisted: ["in_review", "approved", "declined", "withdrawn"],
  approved: [],
  declined: [],
  withdrawn: [],
};

export const CARD_TRANSITIONS: Record<CardStatus, readonly CardStatus[]> = {
  not_issued: ["requested", "in_production"],
  requested: ["in_production", "revoked"],
  in_production: ["shipped", "revoked"],
  issued: ["shipped", "active", "revoked"],
  shipped: ["delivered", "active", "revoked", "replaced"],
  delivered: ["active", "revoked", "replaced"],
  active: ["suspended", "replaced", "revoked", "expired"],
  suspended: ["active", "replaced", "revoked"],
  replaced: [],
  revoked: [],
  expired: [],
};

export const canTransitionMembership = (from: MembershipStatus, to: MembershipStatus) =>
  MEMBERSHIP_TRANSITIONS[from].includes(to);
export const canTransitionApplication = (from: ApplicationStatus, to: ApplicationStatus) =>
  APPLICATION_TRANSITIONS[from].includes(to);
export const canTransitionCard = (from: CardStatus, to: CardStatus) =>
  CARD_TRANSITIONS[from].includes(to);

export const MEMBERSHIP_STATUS_LABEL: Record<MembershipStatus, string> = {
  pending_activation: "Awaiting activation",
  active: "Active",
  paused: "Suspended",
  lapsed: "Lapsed",
  cancelled: "Ended",
};

export const MEMBERSHIP_KIND_LABEL: Record<MembershipKind, string> = {
  individual: "Individual",
  household: "Household",
  family: "Family",
  private_office: "Private office",
};

export const PERSON_ROLE_LABEL: Record<MembershipPersonRole, string> = {
  household: "Household member",
  delegate: "Delegate",
  assistant: "Executive assistant",
  representative: "Authorized representative",
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  in_review: "In review",
  info_requested: "Information requested",
  introduction_scheduled: "Introduction scheduled",
  conversation: "In conversation",
  approved: "Approved",
  waitlisted: "Waitlisted",
  declined: "Declined",
  withdrawn: "Withdrawn",
};

export const CARD_STATUS_LABEL: Record<CardStatus, string> = {
  not_issued: "Not issued",
  requested: "Requested",
  in_production: "In production",
  issued: "Issued",
  shipped: "On its way",
  delivered: "Delivered",
  active: "Active",
  suspended: "Suspended",
  replaced: "Replaced",
  revoked: "Revoked",
  expired: "Expired",
};

/** The fee that applies: negotiated if set, otherwise the tier's (which may be unpublished). */
export function effectiveAnnualFee(m: Membership, tier: MembershipTier | null): Money | null {
  return m.annualFee ?? tier?.annualFee ?? null;
}

export function effectiveInitiationFee(m: Membership, tier: MembershipTier | null): Money | null {
  return m.initiationFee ?? tier?.initiationFee ?? null;
}

export function effectiveInvitationAllowance(m: Membership, tier: MembershipTier | null): number {
  return m.invitationAllowance ?? tier?.invitationAllowance ?? 0;
}

/** "Founding member № 0007" — the founding number, not the member number, when there is one. */
export function foundingDesignation(m: Pick<Membership, "foundingNumber">): string | null {
  return m.foundingNumber ? `Founding member № ${String(m.foundingNumber).padStart(4, "0")}` : null;
}

/** Card serials are printed on the card: BX-<member number>-<four characters>. */
export const CARD_SERIAL = /^BX-\d{4}-[A-Z0-9]{4}$/;
export function normalizeSerial(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

type Tone = "neutral" | "attention" | "active" | "positive" | "muted" | "negative";

export const APPLICATION_TONE: Record<ApplicationStatus, Tone> = {
  submitted: "attention",
  in_review: "active",
  info_requested: "neutral",
  introduction_scheduled: "active",
  conversation: "active",
  approved: "positive",
  waitlisted: "muted",
  declined: "negative",
  withdrawn: "muted",
};

export const MEMBERSHIP_TONE: Record<MembershipStatus, Tone> = {
  pending_activation: "attention",
  active: "positive",
  paused: "muted",
  lapsed: "negative",
  cancelled: "muted",
};

export const CARD_TONE: Record<CardStatus, Tone> = {
  not_issued: "muted",
  requested: "neutral",
  in_production: "active",
  issued: "active",
  shipped: "active",
  delivered: "neutral",
  active: "positive",
  suspended: "attention",
  replaced: "muted",
  revoked: "negative",
  expired: "muted",
};

export const OPEN_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  "submitted",
  "in_review",
  "info_requested",
  "introduction_scheduled",
  "conversation",
];
