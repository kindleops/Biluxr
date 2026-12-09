import type { PlanStep, StepState } from "@/lib/orchestration/plan";
import type { ValueEntry } from "@/lib/economics/value";
import type { AvailabilityClass, SupplierCategory } from "@/lib/suppliers/types";
import type { Division, Money, UUID } from "@/lib/domain/types";

/**
 * The member experience behind the commercial layer: request plans, member
 * value, discovery and proactive preferences. The database enforces every
 * rule (migration 20261212000100); the demo store mirrors it.
 */

export interface RequestPlanStep extends PlanStep {
  requestId: UUID;
  detail: string | null;
  estimate: Money | null;
  shownAt: string | null;
  position: number;
}

export interface PlanEvent {
  id: UUID;
  stepId: UUID;
  fromState: StepState | null;
  toState: StepState;
  actorName: string | null;
  note: string | null;
  createdAt: string;
}

export interface StepInput {
  requestId: UUID;
  category: SupplierCategory;
  title: string;
  detail?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  dependsOn?: UUID[];
  availabilityClass?: AvailabilityClass;
  provider?: string | null;
  estimate?: Money | null;
  quoteExpiresAt?: string | null;
}

export interface OperatorInput {
  name: string;
  certificate: string;
}

export type StepMove =
  | { to: "awaiting_member" | "requested" | "declined" | "cancelled" | "proposed" }
  | { to: "confirmed"; confirmationNumber: string };

export interface ValueRecordInput {
  memberId: UUID;
  requestId?: UUID | null;
  occurredOn: string;
  kind: ValueEntry["kind"];
  description: string;
  amountMinor: number;
  currency: string;
  basis: ValueEntry["basis"];
  evidenceRef?: string | null;
  comparison?: string | null;
  availabilityDependent: boolean;
}

export interface MemberValueEntry extends ValueEntry {
  comparison: string | null;
  requestId: UUID | null;
}

export const DISCOVERY_DIVISIONS = [
  "hospitality",
  "aviation",
  "residences",
  "yachts",
  "mobility",
  "experiences",
  "dining",
  "wellness",
  "private",
] as const satisfies readonly Division[];
export type DiscoveryDivision = (typeof DISCOVERY_DIVISIONS)[number];

export interface DiscoveryItem {
  id: UUID;
  title: string;
  summary: string;
  division: DiscoveryDivision;
  place: string | null;
  availabilityClass: AvailabilityClass;
  startsOn: string | null;
  endsOn: string | null;
  sourceLabel: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
}

export interface CuratedItem extends DiscoveryItem {
  status: "draft" | "published" | "retired";
  benefitId: UUID | null;
  eligibility: string[];
  publishedAt: string | null;
}

export interface DiscoveryInput {
  title: string;
  summary: string;
  division: DiscoveryDivision;
  place?: string | null;
  availabilityClass: AvailabilityClass;
  startsOn?: string | null;
  endsOn?: string | null;
  sourceLabel?: string | null;
  verifiedAt?: string | null;
  expiresAt?: string | null;
  benefitId?: UUID | null;
  eligibility?: string[];
}

export interface ProactivePreferences {
  proactiveEnabled: boolean;
  emptyLegsEnabled: boolean;
  divisions: DiscoveryDivision[];
  homeAirports: string[];
  maxPerMonth: number;
  channel: "in_app" | "email";
  updatedAt: string | null;
}

export const DEFAULT_PROACTIVE: ProactivePreferences = {
  proactiveEnabled: false,
  emptyLegsEnabled: false,
  divisions: [],
  homeAirports: [],
  maxPerMonth: 2,
  channel: "in_app",
  updatedAt: null,
};

/** The concierge side. */
export interface ExperienceStaffRepository {
  plan(requestId: UUID): Promise<{ steps: RequestPlanStep[]; events: PlanEvent[] }>;
  addStep(input: StepInput): Promise<UUID>;
  /** Details change only while a step is a proposal (or was declined). */
  editStep(id: UUID, input: Omit<StepInput, "requestId">): Promise<void>;
  moveStep(id: UUID, move: StepMove): Promise<void>;
  /** Records the operating carrier as checked now, by the signed-in staff member. */
  verifyOperator(id: UUID, operator: OperatorInput): Promise<void>;
  clearReview(id: UUID): Promise<void>;

  memberValue(memberId: UUID): Promise<MemberValueEntry[]>;
  recordValue(input: ValueRecordInput): Promise<UUID>;

  curated(): Promise<CuratedItem[]>;
  createItem(input: DiscoveryInput): Promise<UUID>;
  setItemStatus(id: UUID, status: CuratedItem["status"]): Promise<void>;

  proactive(memberId: UUID): Promise<ProactivePreferences>;
}

/** The member side: only their own records, only what was shown to them. */
export interface ExperienceMemberRepository {
  plan(requestId: UUID): Promise<{ steps: RequestPlanStep[]; events: PlanEvent[] }>;
  decide(stepId: UUID, decision: "approve" | "revise", note?: string | null): Promise<void>;
  value(): Promise<{ entries: MemberValueEntry[]; fee: Money | null }>;
  discover(): Promise<DiscoveryItem[]>;
  proactive(): Promise<ProactivePreferences>;
  saveProactive(prefs: Omit<ProactivePreferences, "updatedAt">): Promise<void>;
}
