import "server-only";
import type {
  CuratedItem,
  DiscoveryDivision,
  DiscoveryInput,
  ExperienceMemberRepository,
  ExperienceStaffRepository,
  MemberValueEntry,
  OperatorInput,
  PlanEvent,
  ProactivePreferences,
  RequestPlanStep,
  StepInput,
  StepMove,
  ValueRecordInput,
} from "@/lib/data/ops/experience";
import { DEFAULT_PROACTIVE } from "@/lib/data/ops/experience";
import type { UUID } from "@/lib/domain/types";
import type { StepState } from "@/lib/orchestration/plan";
import type { AvailabilityClass, SupplierCategory } from "@/lib/suppliers/types";
import type { ValueEntry } from "@/lib/economics/value";
import type { Database } from "../database.types";
import { fail, ok } from "../repository";
import type { BiluxrSupabase } from "../server";

type StepRow = Database["public"]["Tables"]["request_plan_steps"]["Row"];
type EventRow = Database["public"]["Tables"]["request_plan_events"]["Row"] & {
  profiles?: { full_name: string; preferred_name: string | null } | null;
};
type ValueRow = Database["public"]["Tables"]["member_value_entries"]["Row"];
type ItemRow = Database["public"]["Tables"]["discovery_items"]["Row"];
type PrefRow = Database["public"]["Tables"]["member_proactive_preferences"]["Row"];

const toStep = (r: StepRow): RequestPlanStep => ({
  id: r.id,
  requestId: r.request_id,
  category: r.category as SupplierCategory,
  title: r.title,
  detail: r.detail,
  startsAt: r.starts_at,
  endsAt: r.ends_at,
  dependsOn: r.depends_on,
  state: r.state as StepState,
  availabilityClass: r.availability_class as AvailabilityClass,
  provider: r.provider_label,
  estimate:
    r.estimate_minor !== null && r.currency
      ? { amountMinor: r.estimate_minor, currency: r.currency }
      : null,
  confirmationNumber: r.confirmation_number,
  memberApprovedAt: r.member_approved_at,
  shownAt: r.shown_at,
  needsReview: r.needs_review,
  reviewReason: r.review_reason,
  position: r.position,
  operator:
    r.operator_name && r.operator_certificate
      ? {
          name: r.operator_name,
          certificate: r.operator_certificate,
          verifiedAt: r.operator_verified_at,
        }
      : null,
  quoteExpiresAt: r.quote_expires_at,
});

const toEvent = (r: EventRow): PlanEvent => ({
  id: r.id,
  stepId: r.step_id,
  fromState: r.from_state as StepState | null,
  toState: r.to_state as StepState,
  actorName: r.profiles
    ? (r.profiles.preferred_name ?? r.profiles.full_name.split(" ")[0] ?? null)
    : null,
  note: r.note,
  createdAt: r.created_at,
});

const toValue = (r: ValueRow): MemberValueEntry => ({
  id: r.id,
  requestId: r.request_id,
  occurredOn: r.occurred_on,
  kind: r.kind as ValueEntry["kind"],
  description: r.description,
  amountMinor: r.amount_minor,
  currency: r.currency,
  basis: r.basis as ValueEntry["basis"],
  evidenceRef: r.evidence_ref,
  comparison: r.comparison,
  availabilityDependent: r.availability_dependent,
});

const toItem = (r: ItemRow): CuratedItem => ({
  id: r.id,
  title: r.title,
  summary: r.summary,
  division: r.division as DiscoveryDivision,
  place: r.place,
  availabilityClass: r.availability_class as AvailabilityClass,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  sourceLabel: r.source_label,
  verifiedAt: r.verified_at,
  expiresAt: r.expires_at,
  benefitId: r.benefit_id,
  eligibility: r.eligibility,
  status: r.status as CuratedItem["status"],
  publishedAt: r.published_at,
});

const toPrefs = (r: PrefRow | null): ProactivePreferences =>
  r
    ? {
        proactiveEnabled: r.proactive_enabled,
        emptyLegsEnabled: r.empty_legs_enabled,
        divisions: r.divisions as DiscoveryDivision[],
        homeAirports: r.home_airports,
        maxPerMonth: r.max_per_month,
        channel: r.channel as ProactivePreferences["channel"],
        updatedAt: r.updated_at,
      }
    : DEFAULT_PROACTIVE;

const stepFields = (input: Omit<StepInput, "requestId">) => ({
  category: input.category,
  title: input.title,
  detail: input.detail ?? null,
  starts_at: input.startsAt ?? null,
  ends_at: input.endsAt ?? null,
  depends_on: input.dependsOn ?? [],
  provider_label: input.provider ?? null,
  estimate_minor: input.estimate?.amountMinor ?? null,
  currency: input.estimate?.currency ?? null,
  quote_expires_at: input.quoteExpiresAt ?? null,
});

async function loadPlan(db: BiluxrSupabase, requestId: UUID) {
  const [steps, events] = await Promise.all([
    db
      .from("request_plan_steps")
      .select("*")
      .eq("request_id", requestId)
      .order("position")
      .order("starts_at", { nullsFirst: false }),
    db
      .from("request_plan_events")
      .select("*, profiles:actor_id(full_name, preferred_name)")
      .eq("request_id", requestId)
      .order("created_at"),
  ]);
  return {
    steps: ok(steps).map(toStep),
    events: ok(events).map((e) => toEvent(e as unknown as EventRow)),
  };
}

export class SupabaseExperienceStaff implements ExperienceStaffRepository {
  constructor(private db: BiluxrSupabase) {}

  plan(requestId: UUID) {
    return loadPlan(this.db, requestId);
  }

  async addStep(input: StepInput) {
    const { count } = await this.db
      .from("request_plan_steps")
      .select("id", { count: "exact", head: true })
      .eq("request_id", input.requestId);
    const row = ok(
      await this.db
        .from("request_plan_steps")
        .insert({
          request_id: input.requestId,
          ...stepFields(input),
          availability_class: input.availabilityClass ?? "request",
          position: count ?? 0,
        })
        .select("id")
        .single(),
    );
    return row.id;
  }

  async editStep(id: UUID, input: Omit<StepInput, "requestId">) {
    const { error } = await this.db
      .from("request_plan_steps")
      .update(stepFields(input))
      .eq("id", id);
    if (error) fail(error);
  }

  async moveStep(id: UUID, move: StepMove) {
    const { error } = await this.db
      .from("request_plan_steps")
      .update(
        move.to === "confirmed"
          ? { state: move.to, confirmation_number: move.confirmationNumber }
          : { state: move.to },
      )
      .eq("id", id);
    if (error) fail(error);
  }

  async verifyOperator(id: UUID, operator: OperatorInput) {
    const { error } = await this.db
      .from("request_plan_steps")
      .update({
        operator_name: operator.name,
        operator_certificate: operator.certificate,
        operator_verified_at: new Date().toISOString(),
      })
      .eq("id", id);
    if (error) fail(error);
  }

  async clearReview(id: UUID) {
    const { error } = await this.db
      .from("request_plan_steps")
      .update({ needs_review: false, review_reason: null })
      .eq("id", id);
    if (error) fail(error);
  }

  async memberValue(memberId: UUID) {
    return ok(
      await this.db
        .from("member_value_entries")
        .select("*")
        .eq("member_id", memberId)
        .order("occurred_on", { ascending: false }),
    ).map(toValue);
  }

  async recordValue(input: ValueRecordInput) {
    return ok(
      await this.db
        .from("member_value_entries")
        .insert({
          member_id: input.memberId,
          request_id: input.requestId ?? null,
          occurred_on: input.occurredOn,
          kind: input.kind,
          description: input.description,
          amount_minor: input.amountMinor,
          currency: input.currency,
          basis: input.basis,
          evidence_ref: input.evidenceRef ?? null,
          comparison: input.comparison ?? null,
          availability_dependent: input.availabilityDependent,
        })
        .select("id")
        .single(),
    ).id;
  }

  async curated() {
    return ok(
      await this.db.from("discovery_items").select("*").order("created_at", { ascending: false }),
    ).map(toItem);
  }

  async createItem(input: DiscoveryInput) {
    return ok(
      await this.db
        .from("discovery_items")
        .insert({
          title: input.title,
          summary: input.summary,
          division: input.division,
          place: input.place ?? null,
          availability_class: input.availabilityClass,
          starts_on: input.startsOn ?? null,
          ends_on: input.endsOn ?? null,
          source_label: input.sourceLabel ?? null,
          verified_at: input.verifiedAt ?? null,
          expires_at: input.expiresAt ?? null,
          benefit_id: input.benefitId ?? null,
          eligibility: input.eligibility ?? [],
        })
        .select("id")
        .single(),
    ).id;
  }

  async setItemStatus(id: UUID, status: CuratedItem["status"]) {
    const { error } = await this.db.from("discovery_items").update({ status }).eq("id", id);
    if (error) fail(error);
  }

  async proactive(memberId: UUID) {
    const res = await this.db
      .from("member_proactive_preferences")
      .select("*")
      .eq("member_id", memberId)
      .maybeSingle();
    if (res.error) fail(res.error);
    return toPrefs(res.data);
  }
}

export class SupabaseExperienceMember implements ExperienceMemberRepository {
  constructor(
    private db: BiluxrSupabase,
    private viewerId: UUID,
  ) {}

  plan(requestId: UUID) {
    return loadPlan(this.db, requestId);
  }

  async decide(stepId: UUID, decision: "approve" | "revise", note?: string | null) {
    const { error } = await this.db.rpc("member_decide_plan_step", {
      step: stepId,
      decision,
      decision_note: note ?? undefined,
    });
    if (error) fail(error);
  }

  async value() {
    const [entries, membership] = await Promise.all([
      this.db
        .from("member_value_entries")
        .select("*")
        .eq("member_id", this.viewerId)
        .order("occurred_on", { ascending: false }),
      this.db
        .from("memberships")
        .select("annual_fee_minor, membership_tiers(annual_fee_minor, currency)")
        .eq("member_id", this.viewerId)
        .maybeSingle(),
    ]);
    const m = membership.data as unknown as {
      annual_fee_minor: number | null;
      membership_tiers: { annual_fee_minor: number | null; currency: string } | null;
    } | null;
    const currency = m?.membership_tiers?.currency ?? "USD";
    const minor = m?.annual_fee_minor ?? m?.membership_tiers?.annual_fee_minor ?? null;
    return {
      entries: ok(entries).map(toValue),
      fee: minor !== null ? { amountMinor: minor, currency } : null,
    };
  }

  async discover() {
    return ok(await this.db.rpc("my_discovery")).map((r) => ({
      id: r.id,
      title: r.title,
      summary: r.summary,
      division: r.division as DiscoveryDivision,
      place: r.place,
      availabilityClass: r.availability_class as AvailabilityClass,
      startsOn: r.starts_on,
      endsOn: r.ends_on,
      sourceLabel: r.source_label,
      verifiedAt: r.verified_at,
      expiresAt: r.expires_at,
    }));
  }

  async proactive() {
    const res = await this.db
      .from("member_proactive_preferences")
      .select("*")
      .eq("member_id", this.viewerId)
      .maybeSingle();
    if (res.error) fail(res.error);
    return toPrefs(res.data);
  }

  async saveProactive(prefs: Omit<ProactivePreferences, "updatedAt">) {
    const { error } = await this.db.from("member_proactive_preferences").upsert({
      member_id: this.viewerId,
      proactive_enabled: prefs.proactiveEnabled,
      empty_legs_enabled: prefs.emptyLegsEnabled,
      divisions: prefs.divisions,
      home_airports: prefs.homeAirports,
      max_per_month: prefs.maxPerMonth,
      channel: prefs.channel,
    });
    if (error) fail(error);
  }
}
