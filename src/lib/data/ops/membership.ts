import type {
  ApplicationTransitionInput,
  HouseholdPersonInput,
  MembershipPatchInput,
  StaffInvitationInput,
  TierPatchInput,
} from "@/lib/domain/schemas";
import type {
  Application,
  ApplicationEvent,
  ApplicationNote,
  CardEvent,
  CardFinish,
  CardStatus,
  Invitation,
  MemberCard,
  Membership,
  MembershipEvent,
  MembershipPerson,
  MembershipStatus,
  MembershipTier,
  Profile,
  UUID,
} from "@/lib/domain/types";
import type { PersonSummary, TierWithPrivileges } from "@/lib/data/repository";

/**
 * Membership operations for Biluxr Command: the pricing model, each member's
 * membership record, the founding programme, cards, invitations and the
 * application workflow. Every write is validated by the same lifecycle graphs
 * the database enforces.
 */

export interface PricingModelRow {
  tier: TierWithPrivileges;
  memberships: number;
  active: number;
}

export interface MembershipRecord {
  profile: Profile;
  membership: Membership;
  tier: MembershipTier;
  tiers: MembershipTier[];
  owner: PersonSummary | null;
  events: MembershipEvent[];
  people: MembershipPerson[];
  cards: MemberCard[];
  cardEvents: CardEvent[];
  foundingCapacity: number;
  foundingTaken: number;
}

export interface FoundingView {
  capacity: number;
  taken: number;
  marketName: string | null;
  members: { profile: Profile; membership: Membership }[];
  invitations: Invitation[];
}

export interface ApplicationDetail {
  application: Application;
  notes: (ApplicationNote & { author: PersonSummary | null })[];
  events: ApplicationEvent[];
  owner: PersonSummary | null;
  invitation: Invitation | null;
  staff: PersonSummary[];
}

export interface CardAdvance {
  carrier?: string | null;
  tracking?: string | null;
  reason?: string | null;
}

export interface MembershipOpsRepository {
  pricingModel(): Promise<PricingModelRow[]>;
  updateTier(input: TierPatchInput): Promise<void>;

  membershipRecord(memberId: UUID): Promise<MembershipRecord>;
  updateMembership(memberId: UUID, input: MembershipPatchInput): Promise<void>;
  transitionMembership(memberId: UUID, to: MembershipStatus, reason: string | null): Promise<void>;
  renewMembership(memberId: UUID): Promise<void>;
  designateFounding(memberId: UUID): Promise<number>;
  addPerson(memberId: UUID, input: HouseholdPersonInput): Promise<void>;
  revokePerson(personId: UUID): Promise<void>;

  issueCard(memberId: UUID, finish: CardFinish, replaces: UUID | null): Promise<void>;
  advanceCard(cardId: UUID, to: CardStatus, detail: CardAdvance): Promise<void>;

  founding(): Promise<FoundingView>;
  listInvitations(): Promise<Invitation[]>;
  issueInvitation(input: StaffInvitationInput): Promise<{ code: string }>;
  revokeInvitation(id: UUID): Promise<void>;

  applicationDetail(id: UUID): Promise<ApplicationDetail>;
  transitionApplication(input: ApplicationTransitionInput): Promise<void>;
  assignApplicationOwner(id: UUID, ownerId: UUID | null): Promise<void>;
  addApplicationNote(id: UUID, body: string): Promise<void>;
}
