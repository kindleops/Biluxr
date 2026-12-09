import "server-only";
import { randomUUID } from "node:crypto";
import type {
  CuratedItem,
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
import { DomainError, ForbiddenError, NotFoundError } from "@/lib/data/repository";
import { STAFF_ROLES, type UUID } from "@/lib/domain/types";
import { STEP_TRANSITIONS, sourcingBlock, type StepState } from "@/lib/orchestration/plan";
import { demoStore } from "../repository";

/**
 * Mirrors migration 20261212000100 in memory. The demo starts with no plans,
 * no value entries and no discovery items: staff create them, so nothing the
 * member sees is invented.
 */
interface ExperienceState {
  steps: (RequestPlanStep & { approvedBy: UUID | null })[];
  events: (Omit<PlanEvent, "actorName"> & { requestId: UUID; actorId: UUID | null })[];
  value: (MemberValueEntry & { memberId: UUID })[];
  items: (CuratedItem & { createdAt: string })[];
  proactive: Record<UUID, ProactivePreferences>;
}

const g = globalThis as unknown as { __biluxrDemoExperience?: ExperienceState };
const state = (): ExperienceState =>
  (g.__biluxrDemoExperience ??= { steps: [], events: [], value: [], items: [], proactive: {} });

const nowIso = () => new Date().toISOString();
const today = () => nowIso().slice(0, 10);
const AIRPORT = /^[A-Z]{3}$/;

function nameOf(id: UUID | null): string | null {
  if (!id) return null;
  const p = demoStore().profiles.find((x) => x.id === id);
  return p ? (p.preferredName ?? p.fullName.split(" ")[0] ?? p.fullName) : null;
}

function checkDependencies(requestId: UUID, id: UUID | null, dependsOn: UUID[]) {
  if (id && dependsOn.includes(id)) throw new DomainError("A step cannot depend on itself.");
  const st = state();
  if (dependsOn.some((d) => !st.steps.some((s) => s.id === d && s.requestId === requestId)))
    throw new DomainError("A step can depend only on steps of the same request.");
}

function checkTimes(startsAt: string | null | undefined, endsAt: string | null | undefined) {
  if (startsAt && endsAt && endsAt < startsAt)
    throw new DomainError("A step cannot end before it starts.");
}

function log(
  step: RequestPlanStep,
  from: StepState | null,
  to: StepState,
  actorId: UUID | null,
  note: string | null = null,
) {
  state().events.push({
    id: randomUUID(),
    stepId: step.id,
    requestId: step.requestId,
    fromState: from,
    toState: to,
    actorId,
    note,
    createdAt: nowIso(),
  });
}

function flagDependents(step: RequestPlanStep, reason: string) {
  for (const s of state().steps)
    if (s.dependsOn.includes(step.id) && s.state !== "cancelled") {
      s.needsReview = true;
      s.reviewReason = reason.slice(0, 300);
    }
}

function planFor(requestId: UUID, memberView: boolean) {
  const st = state();
  const steps = st.steps
    .filter((s) => s.requestId === requestId && (!memberView || s.shownAt))
    .sort((a, b) => a.position - b.position || (a.startsAt ?? "").localeCompare(b.startsAt ?? ""))
    .map(({ approvedBy: _a, ...s }) => ({ ...s }));
  const ids = new Set(steps.map((s) => s.id));
  const events = st.events
    .filter((e) => e.requestId === requestId && ids.has(e.stepId))
    .map(({ requestId: _r, actorId, ...e }) => ({ ...e, actorName: nameOf(actorId) }));
  return { steps, events };
}

function liveBenefit(benefitId: UUID | null, tier?: string) {
  if (!benefitId) return false;
  const s = demoStore();
  const t = today();
  const b = s.benefits.find((x) => x.id === benefitId);
  const a = b && s.agreements.find((x) => x.id === b.agreementId);
  return Boolean(
    b &&
    a &&
    b.status === "active" &&
    a.status === "signed" &&
    (!a.expiresOn || a.expiresOn >= t) &&
    (!b.validUntil || b.validUntil >= t) &&
    (tier === undefined || b.eligibility.length === 0 || b.eligibility.includes(tier)),
  );
}

function validateItem(input: DiscoveryInput) {
  const cls = input.availabilityClass;
  if (cls === "bookable")
    throw new DomainError("Nothing is bookable: no supplier booking connection exists.");
  if (
    cls === "verified" &&
    (!input.verifiedAt ||
      !input.expiresAt ||
      input.expiresAt <= input.verifiedAt ||
      !input.sourceLabel)
  )
    throw new DomainError(
      "Verified availability needs its source, when it was checked and when it expires.",
    );
  if (cls === "indicative" && !input.sourceLabel)
    throw new DomainError("Indicative inventory needs its source.");
  if (cls === "member_benefit" && !input.benefitId)
    throw new DomainError("A member benefit opportunity must name the benefit.");
  if (input.startsOn && input.endsOn && input.endsOn < input.startsOn)
    throw new DomainError("An opportunity cannot end before it starts.");
}

export class DemoExperienceStaff implements ExperienceStaffRepository {
  constructor(private viewerId: UUID) {
    const me = demoStore().profiles.find((p) => p.id === viewerId);
    if (!me || !STAFF_ROLES.includes(me.role)) throw new ForbiddenError();
  }
  private get isAdmin() {
    return demoStore().profiles.find((p) => p.id === this.viewerId)?.role === "admin";
  }
  private step(id: UUID) {
    const s = state().steps.find((x) => x.id === id);
    if (!s) throw new NotFoundError();
    return s;
  }

  async plan(requestId: UUID) {
    if (!demoStore().requests.some((r) => r.id === requestId)) throw new NotFoundError();
    return planFor(requestId, false);
  }

  async addStep(input: StepInput) {
    if (!demoStore().requests.some((r) => r.id === input.requestId)) throw new NotFoundError();
    const cls = input.availabilityClass ?? "request";
    if (cls === "verified" || cls === "bookable")
      throw new DomainError("Availability is verified only by a supplier confirmation.");
    checkDependencies(input.requestId, null, input.dependsOn ?? []);
    checkTimes(input.startsAt, input.endsAt);
    const st = state();
    const step: RequestPlanStep & { approvedBy: UUID | null } = {
      id: randomUUID(),
      requestId: input.requestId,
      category: input.category,
      title: input.title,
      detail: input.detail ?? null,
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      dependsOn: input.dependsOn ?? [],
      state: "proposed",
      availabilityClass: cls,
      provider: input.provider ?? null,
      estimate: input.estimate ?? null,
      confirmationNumber: null,
      memberApprovedAt: null,
      approvedBy: null,
      shownAt: null,
      needsReview: false,
      reviewReason: null,
      position: st.steps.filter((s) => s.requestId === input.requestId).length,
      operator: null,
      quoteExpiresAt: input.quoteExpiresAt ?? null,
    };
    st.steps.push(step);
    log(step, null, "proposed", this.viewerId);
    return step.id;
  }

  async editStep(id: UUID, input: Omit<StepInput, "requestId">) {
    const s = this.step(id);
    if (s.state !== "proposed" && s.state !== "declined")
      throw new DomainError("Return the step to a proposal before changing it.");
    checkDependencies(s.requestId, s.id, input.dependsOn ?? []);
    checkTimes(input.startsAt, input.endsAt);
    const timesChanged =
      (input.startsAt ?? null) !== s.startsAt ||
      (input.endsAt ?? null) !== s.endsAt ||
      (input.provider ?? null) !== s.provider;
    Object.assign(s, {
      category: input.category,
      title: input.title,
      detail: input.detail ?? null,
      startsAt: input.startsAt ?? null,
      endsAt: input.endsAt ?? null,
      dependsOn: input.dependsOn ?? [],
      provider: input.provider ?? null,
      estimate: input.estimate ?? null,
      quoteExpiresAt: input.quoteExpiresAt ?? null,
    });
    if (timesChanged) flagDependents(s, `${s.title} changed`);
  }

  async moveStep(id: UUID, move: StepMove) {
    const s = this.step(id);
    const from = s.state;
    const to = move.to;
    if (!STEP_TRANSITIONS[from].includes(to))
      throw new DomainError(`A step cannot move from ${from} to ${to}.`);
    if (
      to === "awaiting_member" ||
      to === "requested" ||
      (to === "confirmed" && s.category === "aviation")
    ) {
      const blocked = sourcingBlock(to === "confirmed" ? { ...s, quoteExpiresAt: null } : s);
      if (blocked) throw new DomainError(blocked);
    }
    if (to === "requested") {
      if (!s.memberApprovedAt) throw new DomainError("The member has not approved this step.");
      const waiting = state()
        .steps.filter((x) => s.dependsOn.includes(x.id) && x.state !== "confirmed")
        .map((x) => x.title);
      if (waiting.length) throw new DomainError(`Confirm ${waiting.join(", ")} first.`);
    }
    if (move.to === "confirmed") {
      const ref = move.confirmationNumber.trim();
      if (!ref) throw new DomainError("A confirmation needs the supplier's reference.");
      s.confirmationNumber = ref;
      s.availabilityClass = "verified";
    }
    if (to === "proposed") {
      s.memberApprovedAt = null;
      s.approvedBy = null;
    }
    if (to === "awaiting_member" && !s.shownAt) s.shownAt = nowIso();
    s.state = to;
    log(s, from, to, this.viewerId);
    if (to === "cancelled" || to === "declined") flagDependents(s, `${s.title} was ${to}`);
  }

  async verifyOperator(id: UUID, operator: OperatorInput) {
    const s = this.step(id);
    if (s.state !== "proposed" && s.state !== "declined")
      throw new DomainError("Return the step to a proposal before changing the operator or quote.");
    s.operator = { name: operator.name, certificate: operator.certificate, verifiedAt: nowIso() };
  }

  async clearReview(id: UUID) {
    const s = this.step(id);
    s.needsReview = false;
    s.reviewReason = null;
  }

  async memberValue(memberId: UUID) {
    return state()
      .value.filter((v) => v.memberId === memberId)
      .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
      .map(({ memberId: _m, ...v }) => v);
  }

  async recordValue(input: ValueRecordInput) {
    if (!Number.isInteger(input.amountMinor) || input.amountMinor <= 0)
      throw new DomainError("The amount must be a positive whole number of cents.");
    if (input.basis === "verified" && (!input.evidenceRef || input.availabilityDependent))
      throw new DomainError(
        "A verified value needs its document and cannot depend on availability.",
      );
    if (input.kind === "rate_saving" && !input.comparison)
      throw new DomainError("A saving needs what it was compared with.");
    const id = randomUUID();
    state().value.push({
      id,
      memberId: input.memberId,
      requestId: input.requestId ?? null,
      occurredOn: input.occurredOn,
      kind: input.kind,
      description: input.description,
      amountMinor: input.amountMinor,
      currency: input.currency,
      basis: input.basis,
      evidenceRef: input.evidenceRef ?? null,
      comparison: input.comparison ?? null,
      availabilityDependent: input.availabilityDependent,
    });
    return id;
  }

  async curated() {
    return [...state().items]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ createdAt: _c, ...i }) => i);
  }

  async createItem(input: DiscoveryInput) {
    validateItem(input);
    const id = randomUUID();
    state().items.push({
      id,
      title: input.title,
      summary: input.summary,
      division: input.division,
      place: input.place ?? null,
      availabilityClass: input.availabilityClass,
      startsOn: input.startsOn ?? null,
      endsOn: input.endsOn ?? null,
      sourceLabel: input.sourceLabel ?? null,
      verifiedAt: input.verifiedAt ?? null,
      expiresAt: input.expiresAt ?? null,
      benefitId: input.benefitId ?? null,
      eligibility: input.eligibility ?? [],
      status: "draft",
      publishedAt: null,
      createdAt: nowIso(),
    });
    return id;
  }

  async setItemStatus(id: UUID, status: CuratedItem["status"]) {
    const item = state().items.find((i) => i.id === id);
    if (!item) throw new NotFoundError();
    if (status === "published" && item.status !== "published") {
      if (item.availabilityClass === "verified" && (item.expiresAt ?? "") <= nowIso())
        throw new DomainError("This availability has already expired.");
      if (item.availabilityClass === "member_benefit" && !liveBenefit(item.benefitId))
        throw new DomainError("The benefit is not live under a signed agreement.");
      item.publishedAt = nowIso();
    }
    item.status = status;
    void this.isAdmin;
  }

  async proactive(memberId: UUID) {
    return state().proactive[memberId] ?? DEFAULT_PROACTIVE;
  }
}

export class DemoExperienceMember implements ExperienceMemberRepository {
  constructor(private viewerId: UUID) {}

  private ownRequest(requestId: UUID) {
    const r = demoStore().requests.find((x) => x.id === requestId);
    if (!r || r.memberId !== this.viewerId) throw new NotFoundError();
    return r;
  }

  async plan(requestId: UUID) {
    this.ownRequest(requestId);
    return planFor(requestId, true);
  }

  async decide(stepId: UUID, decision: "approve" | "revise", note?: string | null) {
    const s = state().steps.find((x) => x.id === stepId);
    if (!s) throw new NotFoundError("Step not found.");
    this.ownRequest(s.requestId);
    if (s.state !== "awaiting_member") throw new DomainError("This step is not waiting for you.");
    const to = decision === "approve" ? "approved" : "proposed";
    if (to === "approved" && s.quoteExpiresAt && new Date(s.quoteExpiresAt) <= new Date())
      throw new DomainError("This quote expired; your concierge will ask for a fresh one.");
    if (to === "approved") {
      s.memberApprovedAt = nowIso();
      s.approvedBy = this.viewerId;
    } else {
      s.memberApprovedAt = null;
      s.approvedBy = null;
    }
    s.state = to;
    log(s, "awaiting_member", to, this.viewerId, note?.trim() ? note.trim().slice(0, 1000) : null);
  }

  async value() {
    const s = demoStore();
    const entries = state()
      .value.filter((v) => v.memberId === this.viewerId)
      .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
      .map(({ memberId: _m, ...v }) => v);
    const m = s.memberships.find((x) => x.memberId === this.viewerId);
    const tier = m && s.tiers.find((t) => t.id === m.tierId);
    return { entries, fee: m?.annualFee ?? tier?.annualFee ?? null };
  }

  async discover() {
    const s = demoStore();
    const m = s.memberships.find((x) => x.memberId === this.viewerId && x.status === "active");
    if (!m) return [];
    const tier = s.tiers.find((t) => t.id === m.tierId)?.slug ?? "";
    const t = today();
    const now = nowIso();
    return state()
      .items.filter(
        (i) =>
          i.status === "published" &&
          (!i.endsOn || i.endsOn >= t) &&
          (i.availabilityClass !== "verified" || (i.expiresAt ?? "") > now) &&
          (i.eligibility.length === 0 || i.eligibility.includes(tier)) &&
          (i.availabilityClass !== "member_benefit" || liveBenefit(i.benefitId, tier)),
      )
      .sort((a, b) =>
        (a.startsOn ?? a.publishedAt ?? "").localeCompare(b.startsOn ?? b.publishedAt ?? ""),
      )
      .map((i) => ({
        id: i.id,
        title: i.title,
        summary: i.summary,
        division: i.division,
        place: i.place,
        availabilityClass: i.availabilityClass,
        startsOn: i.startsOn,
        endsOn: i.endsOn,
        sourceLabel: i.sourceLabel,
        verifiedAt: i.verifiedAt,
        expiresAt: i.expiresAt,
      }));
  }

  async proactive() {
    return state().proactive[this.viewerId] ?? DEFAULT_PROACTIVE;
  }

  async saveProactive(prefs: Omit<ProactivePreferences, "updatedAt">) {
    if (prefs.emptyLegsEnabled && !prefs.proactiveEnabled)
      throw new DomainError("Empty-leg suggestions need suggestions to be on.");
    if (prefs.homeAirports.length > 6 || prefs.homeAirports.some((a) => !AIRPORT.test(a)))
      throw new DomainError("Airports are three-letter codes, up to six.");
    if (prefs.maxPerMonth < 1 || prefs.maxPerMonth > 8)
      throw new DomainError("Choose between one and eight a month.");
    state().proactive[this.viewerId] = { ...prefs, updatedAt: nowIso() };
  }
}
