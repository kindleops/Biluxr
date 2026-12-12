import "server-only";
import type {
  AccessOffer,
  AiEvent,
  Application,
  ApplicationEvent,
  ApplicationNote,
  CardEvent,
  CardProgram,
  FeeRule,
  FoundingMember,
  FoundingProvider,
  Invitation,
  Journey,
  JourneyItem,
  Market,
  MemberCard,
  MemberPerson,
  MemberPreference,
  Membership,
  MembershipEvent,
  MembershipPerson,
  MembershipTier,
  NotificationTemplate,
  PartnerApplication,
  ContactInquiry,
  CategoryRequirement,
  PartnershipDraft,
  PartnershipEvent,
  PartnershipInteraction,
  PartnershipProspect,
  Privilege,
  Profile,
  Provider,
  ProviderDocument,
  ProviderEngagement,
  ProviderUser,
  RequestCategory,
  RequestEvent,
  RequestMessage,
  RequestOption,
  ServiceLevelTarget,
  ServiceRequest,
  MemberBenefit,
  OpportunityScores,
  OpportunityWeights,
  OutreachMessage,
  OutreachSuppression,
  PartnerAgreement,
  PartnerProgram,
  PartnerTerms,
  ReferralIntroduction,
  ResearchEvidence,
  SenderIdentity,
} from "@/lib/domain/types";

/**
 * DEMO FIXTURES — fictional people, fictional providers.
 *
 * Loaded only when BILUXR_DEMO_MODE=true on a non-production deployment and
 * Supabase is not configured (see `dataMode()`). No real individuals or
 * brands appear here; any resemblance is unintended.
 */

export interface DemoStore {
  markets: Market[];
  tiers: MembershipTier[];
  privileges: Privilege[];
  categories: RequestCategory[];
  slas: ServiceLevelTarget[];
  fees: FeeRule[];
  cardPrograms: CardProgram[];
  templates: NotificationTemplate[];
  profiles: Profile[];
  memberships: Membership[];
  membershipEvents: MembershipEvent[];
  membershipPeople: MembershipPerson[];
  cards: MemberCard[];
  cardEvents: CardEvent[];
  preferences: MemberPreference[];
  people: MemberPerson[];
  applications: Application[];
  applicationNotes: ApplicationNote[];
  applicationEvents: ApplicationEvent[];
  partnerApplications: PartnerApplication[];
  invitations: Invitation[];
  /** Demo only: plain invitation codes by invitation id (production stores hashes). */
  invitationCodes: Record<string, string>;
  /** Founding programme configuration. */
  founding: { capacity: number; marketSlug: string };
  providers: Provider[];
  requests: ServiceRequest[];
  messages: RequestMessage[];
  options: RequestOption[];
  events: RequestEvent[];
  journeys: Journey[];
  journeyItems: JourneyItem[];
  accessOffers: AccessOffer[];
  aiEvents: AiEvent[];
  foundingMembers: FoundingMember[];
  foundingProviders: FoundingProvider[];
  categoryRequirements: CategoryRequirement[];
  providerDocuments: ProviderDocument[];
  providerUsers: ProviderUser[];
  engagements: ProviderEngagement[];
  prospects: PartnershipProspect[];
  interactions: PartnershipInteraction[];
  partnershipEvents: PartnershipEvent[];
  drafts: PartnershipDraft[];
  evidence: ResearchEvidence[];
  programs: PartnerProgram[];
  terms: PartnerTerms[];
  agreements: (PartnerAgreement & { createdBy: string | null })[];
  benefits: MemberBenefit[];
  senders: SenderIdentity[];
  suppressions: OutreachSuppression[];
  outreach: OutreachMessage[];
  introductions: ReferralIntroduction[];
  commercialSettings: {
    weights: OpportunityWeights;
    outreachAuthorized: boolean;
    followUpDays: number;
    /** Phase VII: founder-led policy decisions, oldest first (none = not adopted). */
    policyDecisions?: {
      decision: "adopted" | "withdrawn";
      note: string;
      decidedAt: string;
      decidedBy: string | null;
    }[];
  };
  contact: {
    id: string;
    name: string;
    email: string;
    topic: ContactInquiry["topic"];
    message: string;
    handled: boolean;
    createdAt: string;
  }[];
}

/** A fictional founding invitation, so the invitation experience can be seen in demo mode. */
export const DEMO_FOUNDER_INVITATION_ID = "8d2c6b1a-4e3f-4a9b-b7c1-2f5e8d0a1c11";
export const DEMO_FOUNDER_INVITATION_CODE = "5E1F0C2A9D4B7E8F3A6C1D20";

export const DEMO_IDS = {
  member: "0b7e1c2a-1f4d-4c8e-9a51-6d2f0e3a7b01",
  concierge: "5c3a9e7d-2b6f-4a1c-8e0d-7f4b1a2c3d02",
  admin: "9d1f3b5a-7c2e-4e6d-b8a0-1c3e5f7a9b03",
  concierge2: "3e5a7c9b-1d3f-4b5d-9f7b-2e4c6a8d0f04",
  member2: "7a9c1e3f-5b7d-4f9b-a1c3-5d7f9b1d3f05",
  member3: "2c4e6a8c-0e2a-4c4e-b6d8-0a2c4e6a8c06",
  member4: "8e0a2c4e-6a8c-4e0a-92c4-6e8a0c2e4a07",
  partner: "4f6b8d0f-2a4c-4e6a-8c0e-2f4a6c8e0b08",
} as const;

function uuid(n: number): string {
  const hex = n.toString(16).padStart(12, "0");
  return `00000000-0000-4000-8000-${hex}`;
}

export function createDemoStore(now: Date = new Date()): DemoStore {
  let seq = 1;
  const id = () => uuid(seq++);
  const at = (hoursFromNow: number) =>
    new Date(now.getTime() + hoursFromNow * 3_600_000).toISOString();
  const day = (daysFromNow: number) =>
    new Date(now.getTime() + daysFromNow * 86_400_000).toISOString().slice(0, 10);

  const markets: Market[] = [
    ["miami", "Miami & South Florida", "North America", "America/New_York", "USD", "preparing"],
    ["new-york", "New York", "North America", "America/New_York", "USD", "planned"],
    ["los-angeles", "Los Angeles", "North America", "America/Los_Angeles", "USD", "planned"],
    ["aspen", "Aspen", "North America", "America/Denver", "USD", "planned"],
    ["st-barts", "St. Barthélemy", "Caribbean", "America/St_Barthelemy", "EUR", "planned"],
    ["london", "London", "Europe", "Europe/London", "GBP", "planned"],
    ["paris", "Paris", "Europe", "Europe/Paris", "EUR", "planned"],
    ["milan", "Milan", "Europe", "Europe/Rome", "EUR", "planned"],
    ["monaco", "Monaco", "Europe", "Europe/Monaco", "EUR", "planned"],
    ["ibiza", "Ibiza", "Europe", "Europe/Madrid", "EUR", "planned"],
    ["mykonos", "Mykonos", "Europe", "Europe/Athens", "EUR", "planned"],
    ["dubai", "Dubai", "Middle East", "Asia/Dubai", "AED", "planned"],
    ["tokyo", "Tokyo", "Asia", "Asia/Tokyo", "JPY", "planned"],
    ["singapore", "Singapore", "Asia", "Asia/Singapore", "SGD", "planned"],
  ].map(([slug, name, region, timezone, currency, status], i) => ({
    id: id(),
    slug: slug!,
    name: name!,
    region: region!,
    timezone: timezone!,
    currency: currency!,
    status: status as Market["status"],
    sortOrder: (i + 1) * 10,
  }));
  const market = (slug: string) => markets.find((m) => m.slug === slug)!.id;

  const tierId = id();
  const tierBase = {
    annualFee: null,
    initiationFee: null,
    isActive: true,
    isPublic: true,
    isHypothesis: false,
    dedicatedLifestyleManager: false,
    responsePriority: "standard" as const,
  };
  const usd = (major: number) => ({ amountMinor: major * 100, currency: "USD" });
  const tiers: MembershipTier[] = [
    {
      ...tierBase,
      id: tierId,
      slug: "membership",
      name: "Membership",
      description: "One relationship for every part of life that moves.",
      positioning: "The founding membership: one relationship for every part of life that moves.",
      invitationAllowance: 3,
      sortOrder: 10,
      maxHouseholdMembers: 1,
      maxDelegates: 1,
      serviceDepth: [
        { label: "Relationship", value: "A named concierge, supported by a small team" },
        { label: "First response", value: "Within the published targets for each priority" },
        { label: "Household", value: "The member, with up to one household member" },
        { label: "Journeys", value: "Multi-leg travel held together in one itinerary" },
      ],
    },
    {
      ...tierBase,
      id: id(),
      slug: "select",
      name: "Biluxr Select",
      description: "Pricing hypothesis.",
      positioning: "An exceptional relationship for one life that moves often.",
      annualFee: usd(25_000),
      initiationFee: usd(5_000),
      invitationAllowance: 2,
      isPublic: false,
      isHypothesis: true,
      sortOrder: 110,
      maxHouseholdMembers: 1,
      maxDelegates: 0,
      serviceDepth: [
        { label: "Relationship", value: "A named concierge, supported by the team" },
        { label: "First response", value: "Standard targets; priority when time-sensitive" },
        { label: "Household", value: "The member and one household member" },
        { label: "Planning", value: "Single and multi-leg journeys" },
      ],
    },
    {
      ...tierBase,
      id: id(),
      slug: "reserve",
      name: "Biluxr Reserve",
      description: "Pricing hypothesis. Working name.",
      positioning: "Deeper planning, faster answers, more of the household.",
      annualFee: usd(50_000),
      initiationFee: usd(10_000),
      invitationAllowance: 3,
      isPublic: false,
      isHypothesis: true,
      sortOrder: 120,
      maxHouseholdMembers: 2,
      maxDelegates: 1,
      responsePriority: "priority",
      serviceDepth: [
        { label: "Relationship", value: "A dedicated relationship lead" },
        { label: "First response", value: "Priority targets on every request" },
        { label: "Household", value: "Two household members and one delegate" },
        { label: "Planning", value: "Multi-destination journeys and seasonal stays" },
      ],
    },
    {
      ...tierBase,
      id: id(),
      slug: "black",
      name: "Biluxr Black",
      description: "Pricing hypothesis.",
      positioning: "A lifestyle manager who knows the whole picture.",
      annualFee: usd(100_000),
      initiationFee: usd(25_000),
      invitationAllowance: 5,
      isPublic: false,
      isHypothesis: true,
      sortOrder: 130,
      maxHouseholdMembers: 4,
      maxDelegates: 2,
      dedicatedLifestyleManager: true,
      responsePriority: "urgent",
      serviceDepth: [
        { label: "Relationship", value: "A dedicated lifestyle manager" },
        { label: "First response", value: "Urgent targets at all times" },
        { label: "Household", value: "Four household members and two delegates" },
        { label: "Planning", value: "Complex itineraries, aviation and residence coordination" },
      ],
    },
    {
      ...tierBase,
      id: id(),
      slug: "private",
      name: "Biluxr Private",
      description: "A dedicated team for households and family offices.",
      positioning:
        "A dedicated relationship team for households, family offices and multi-residence lives.",
      annualFee: usd(250_000),
      initiationFee: usd(50_000),
      invitationAllowance: 5,
      isPublic: false,
      isHypothesis: true,
      sortOrder: 140,
      maxHouseholdMembers: 8,
      maxDelegates: 4,
      dedicatedLifestyleManager: true,
      responsePriority: "urgent",
      serviceDepth: [
        { label: "Relationship", value: "A dedicated team: lead, deputy and specialists" },
        { label: "First response", value: "Urgent targets on every request" },
        { label: "Household", value: "The whole household, with staff delegates" },
        { label: "Reporting", value: "Private office reporting on every arrangement" },
      ],
    },
  ];

  const privileges: Privilege[] = [
    [
      "A single relationship",
      "One concierge who knows your life, supported by a team that keeps it moving.",
    ],
    [
      "Considered options",
      "Every request returns a short, reasoned set of options — never a search result.",
    ],
    [
      "Remembered preferences",
      "Seats, rooms, tables, allergies, the people you travel with. Said once.",
    ],
    [
      "Journeys, held together",
      "Flights, stays, tables and transfers gathered into one living itinerary.",
    ],
    [
      "Invitations to extend",
      "A small number of invitations to share Biluxr with people you trust.",
    ],
  ].map(([title, description], i) => ({
    id: id(),
    tierId,
    title: title!,
    description: description!,
    sortOrder: (i + 1) * 10,
  }));

  const categories: RequestCategory[] = [
    ["travel", "Travel", "concierge"],
    ["stays", "Stays", "concierge"],
    ["dining", "Dining", "concierge"],
    ["aviation", "Private aviation", "aviation"],
    ["ground", "Ground transport", "concierge"],
    ["access", "Events & access", "concierge"],
    ["wellness", "Wellness", "concierge"],
    ["residences", "Residences", "residences"],
    ["gifting", "Gifting", "concierge"],
    ["household", "Household & errands", "concierge"],
    ["other", "Something else", "concierge"],
  ].map(([slug, name, vertical], i) => ({
    id: id(),
    slug: slug!,
    name: name!,
    vertical: vertical as RequestCategory["vertical"],
    isActive: true,
    sortOrder: (i + 1) * 10,
  }));

  const slas: ServiceLevelTarget[] = [
    { priority: "urgent", firstResponseMinutes: 15, optionsWithinHours: 4 },
    { priority: "priority", firstResponseMinutes: 60, optionsWithinHours: 12 },
    { priority: "standard", firstResponseMinutes: 240, optionsWithinHours: 48 },
  ];

  const fees: FeeRule[] = [
    ["service_fee", "Service fee on arranged bookings", "percentage", "all"],
    ["partner_commission", "Partner commission", "percentage", "all"],
    ["premium_sourcing", "Premium sourcing fee", "fixed", "concierge"],
    ["aviation_margin", "Aviation margin", "percentage", "aviation"],
  ].map(([key, label, kind, appliesTo]) => ({
    id: id(),
    key: key!,
    label: label!,
    kind: kind as FeeRule["kind"],
    basisPoints: kind === "percentage" ? 0 : null,
    amount: kind === "fixed" ? { amountMinor: 0, currency: "USD" } : null,
    appliesTo: appliesTo as FeeRule["appliesTo"],
    isActive: false,
  }));

  const cardProgramId = id();
  const cardPrograms: CardProgram[] = [
    {
      id: cardProgramId,
      slug: "member-card",
      name: "Member card",
      description: "A physical credential identifying a Biluxr member to partners.",
      isActive: false,
    },
  ];

  const templates: NotificationTemplate[] = [
    [
      "application_received",
      "Your application to Biluxr",
      "Thank you, {{first_name}}. Your application has been received.",
    ],
    ["application_approved", "Welcome to Biluxr", "{{first_name}}, we would be glad to have you."],
    ["request_received", "Received: {{request_title}}", "Your request is with {{concierge_name}}."],
    [
      "options_ready",
      "Options for {{request_title}}",
      "A considered set of options is ready for you.",
    ],
  ].map(([key, subject, body]) => ({
    id: id(),
    key: key!,
    channel: "email",
    subject: subject!,
    body: body!,
    isActive: true,
  }));

  const person = (
    pid: string,
    fullName: string,
    preferredName: string | null,
    role: Profile["role"],
    email: string,
    timezone = "America/New_York",
  ): Profile => ({
    id: pid,
    email,
    fullName,
    preferredName,
    phone: null,
    role,
    timezone,
    homeMarketId: market("miami"),
    avatarInitials: fullName
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2),
    createdAt: at(-24 * 60),
  });

  const profiles: Profile[] = [
    person(DEMO_IDS.member, "Elena Voss", "Elena", "member", "elena.voss@example.com"),
    person(DEMO_IDS.member2, "Marcus Hale", null, "member", "marcus.hale@example.com"),
    person(
      DEMO_IDS.member3,
      "Priya Anand",
      null,
      "member",
      "priya.anand@example.com",
      "Europe/London",
    ),
    person(DEMO_IDS.member4, "Theo Castellane", "Theo", "member", "theo.c@example.com"),
    person(DEMO_IDS.concierge, "Isabel Moreau", "Isabel", "concierge", "isabel@biluxr.example"),
    person(DEMO_IDS.concierge2, "Daniel Okafor", "Daniel", "concierge", "daniel@biluxr.example"),
    person(DEMO_IDS.admin, "Rhea Linden", "Rhea", "admin", "rhea@biluxr.example"),
    person(DEMO_IDS.partner, "Jonah Mercer", "Jonah", "provider", "ops@northline.example"),
  ];

  const memberships: Membership[] = [
    [DEMO_IDS.member, "0007", "active", DEMO_IDS.concierge, true, -140],
    [DEMO_IDS.member2, "0012", "active", DEMO_IDS.concierge2, true, -60],
    [DEMO_IDS.member3, "0015", "active", DEMO_IDS.concierge, true, -30],
    [DEMO_IDS.member4, "0019", "pending_activation", null, true, -2],
  ].map(([memberId, memberNumber, status, owner, founding, startedDays]) => ({
    id: id(),
    memberId: memberId as string,
    tierId,
    status: status as Membership["status"],
    memberNumber: memberNumber as string,
    startedAt: status === "active" ? at((startedDays as number) * 24) : null,
    renewsAt: status === "active" ? at(((startedDays as number) + 365) * 24) : null,
    relationshipOwnerId: owner as string | null,
    isFounding: founding as boolean,
    createdAt: at((startedDays as number) * 24),
    kind: memberId === DEMO_IDS.member ? ("household" as const) : ("individual" as const),
    annualFee: null,
    initiationFee: null,
    pricingNote: null,
    invitationAllowance: null,
    foundingNumber:
      memberId === DEMO_IDS.member
        ? 7
        : memberId === DEMO_IDS.member2
          ? 12
          : memberId === DEMO_IDS.member3
            ? 15
            : null,
    autoRenew: true,
    suspendedAt: null,
    suspensionReason: null,
    terminatedAt: null,
    terminationReason: null,
  }));

  const membershipEvents: MembershipEvent[] = memberships.flatMap((m) => [
    {
      id: id(),
      membershipId: m.id,
      kind: "created" as const,
      detail: { tier: "membership" },
      note: null,
      actorId: null,
      createdAt: m.createdAt,
    },
    ...(m.status === "active"
      ? [
          {
            id: id(),
            membershipId: m.id,
            kind: "activated" as const,
            detail: {},
            note: null,
            actorId: DEMO_IDS.admin,
            createdAt: m.startedAt ?? m.createdAt,
          },
        ]
      : []),
    ...(m.foundingNumber
      ? [
          {
            id: id(),
            membershipId: m.id,
            kind: "founding_assigned" as const,
            detail: { number: m.foundingNumber },
            note: null,
            actorId: DEMO_IDS.admin,
            createdAt: m.startedAt ?? m.createdAt,
          },
        ]
      : []),
  ]);

  const membershipPeople: MembershipPerson[] = [
    {
      id: id(),
      membershipId: memberships[0]!.id,
      profileId: null,
      fullName: "Julien Voss",
      email: null,
      relationship: "Husband",
      role: "household",
      status: "active",
      canRequest: true,
      canViewRequests: true,
      canViewJourneys: true,
      canApprove: false,
      approvalLimitMinor: 0,
      createdAt: at(-24 * 120),
      revokedAt: null,
    },
  ];

  const cardId = id();
  const cards: MemberCard[] = [
    {
      id: cardId,
      memberId: DEMO_IDS.member,
      programId: cardProgramId,
      status: "shipped",
      lastFour: null,
      requestedAt: at(-24 * 12),
      issuedAt: null,
      serial: "BX-0007-K4T9",
      finish: "obsidian",
      activatedAt: null,
      shippingCarrier: "Private courier",
      trackingReference: "PC-41022",
      shippedAt: at(-24 * 2),
      deliveredAt: null,
      expiresAt: at(24 * 365 * 5),
      revokedAt: null,
      revocationReason: null,
      replacesCardId: null,
      createdAt: at(-24 * 12),
    },
  ];
  const cardEvents: CardEvent[] = [
    {
      id: id(),
      cardId,
      fromStatus: null,
      toStatus: "in_production",
      note: null,
      actorId: DEMO_IDS.admin,
      createdAt: at(-24 * 12),
    },
    {
      id: id(),
      cardId,
      fromStatus: "in_production",
      toStatus: "shipped",
      note: null,
      actorId: DEMO_IDS.admin,
      createdAt: at(-24 * 2),
    },
  ];

  const preferences: MemberPreference[] = [
    ["travel", "Seating", "Window, forward cabin. Never the last row."],
    ["stays", "Rooms", "High floor, away from the elevator. Feather-free bedding."],
    ["dining", "Allergies", "Shellfish — severe. Always flag to the kitchen in advance."],
    ["dining", "Tables", "Corner or banquette. Quiet over scene."],
    ["family", "Children", "Sofia (9) and Luca (6) travel with a nanny on longer trips."],
    [
      "communication",
      "Contact",
      "Messages over calls before 10am. Assistant (Maren) cc'd on travel.",
    ],
  ].map(([domain, label, value], i) => ({
    id: id(),
    memberId: DEMO_IDS.member,
    domain: domain as MemberPreference["domain"],
    label: label!,
    value: value!,
    source: i === 2 ? "concierge" : "member",
    updatedAt: at(-24 * (20 - i)),
  }));

  const people: MemberPerson[] = [
    {
      id: id(),
      memberId: DEMO_IDS.member,
      name: "Sofia Voss",
      relationship: "Daughter",
      notes: "Loves horses and anything botanical.",
      birthday: day(19),
    },
    {
      id: id(),
      memberId: DEMO_IDS.member,
      name: "Luca Voss",
      relationship: "Son",
      notes: null,
      birthday: null,
    },
    {
      id: id(),
      memberId: DEMO_IDS.member,
      name: "Maren Holt",
      relationship: "Executive assistant",
      notes: "Copy on all travel confirmations.",
      birthday: null,
    },
  ];

  const providers: Provider[] = [
    ["Northline Air Partners", "aviation", "miami", "approved", true, "passed", 88],
    ["Maison Ardent", "dining", "miami", "preferred", true, "passed", 94],
    ["Casa Palmera Villas", "stays", "miami", "vetting", true, "scheduled", null],
    ["Keel & Tide Charters", "travel", "miami", "prospect", false, "not_started", null],
    ["Blackwater Chauffeured", "ground", "miami", "approved", true, "passed", 81],
    ["Atelier Solenne", "gifting", "miami", "approved", false, "passed", 90],
    ["Hollow Pine Lodge", "stays", "aspen", "vetting", false, "not_started", null],
  ].map(([name, cat, mkt, status, founding, test, score]) => ({
    id: id(),
    name: name as string,
    categorySlug: cat as string,
    marketId: market(mkt as string),
    status: status as Provider["status"],
    isFounding: founding as boolean,
    website: null,
    contactName: null,
    contactEmail: null,
    contactPhone: null,
    termsSummary:
      status === "approved" || status === "preferred" ? "Net 30. Member rate on request." : null,
    notes: null,
    testRequestStatus: test as Provider["testRequestStatus"],
    performanceScore: score as number | null,
    createdAt: at(-24 * 90),
    legalName: null,
    serviceAreas: [],
    capabilities: [],
    contracted: status === "approved" || status === "preferred",
    agreementReference:
      status === "approved" || status === "preferred" ? `AGR-2026-0${String(name).length}` : null,
    vettedAt: status === "approved" || status === "preferred" ? at(-24 * 60) : null,
    pausedReason: null,
  }));
  const provider = (name: string) => providers.find((p) => p.name === name)!.id;

  // Journeys
  const aspenJourney = id();
  const parisJourney = id();
  const journeys: Journey[] = [
    {
      id: parisJourney,
      memberId: DEMO_IDS.member,
      title: "Paris, autumn",
      summary: "Four nights. Gallery opening on the second evening.",
      status: "confirmed",
      startsOn: day(12),
      endsOn: day(16),
      primaryMarketId: market("paris"),
      createdAt: at(-24 * 20),
    },
    {
      id: aspenJourney,
      memberId: DEMO_IDS.member,
      title: "Aspen with the children",
      summary: "Ski week. Lessons for Sofia and Luca, a quiet chalet.",
      status: "planning",
      startsOn: day(74),
      endsOn: day(81),
      primaryMarketId: market("aspen"),
      createdAt: at(-24 * 3),
    },
  ];

  // Requests
  const req = (
    partial: Partial<ServiceRequest> &
      Pick<ServiceRequest, "title" | "brief" | "status" | "memberId">,
    createdHoursAgo: number,
  ): ServiceRequest => {
    const rid = id();
    const created = at(-createdHoursAgo);
    return {
      id: rid,
      reference: `BX-${rid.slice(-6).toUpperCase()}`,
      categorySlug: null,
      vertical: "concierge",
      priority: "standard",
      marketId: market("miami"),
      assigneeId: DEMO_IDS.concierge,
      startsAt: null,
      endsAt: null,
      timezone: "America/New_York",
      partySize: null,
      budget: null,
      location: null,
      firstResponseDueAt: new Date(new Date(created).getTime() + 240 * 60_000).toISOString(),
      firstRespondedAt: new Date(new Date(created).getTime() + 22 * 60_000).toISOString(),
      journeyId: null,
      details: {},
      createdAt: created,
      updatedAt: created,
      ...partial,
    };
  };

  const dinner = req(
    {
      memberId: DEMO_IDS.member,
      title: "Dinner for six, guests from Zurich",
      brief:
        "Dinner for six later this week — two of them are clients visiting from Zurich. Somewhere quiet enough to talk, excellent wine list. Around 8.",
      status: "options_ready",
      categorySlug: "dining",
      priority: "priority",
      partySize: 6,
      startsAt: at(76),
      location: "Miami",
      firstResponseDueAt: at(-28 + 1),
    },
    28,
  );
  const aspen = req(
    {
      memberId: DEMO_IDS.member,
      title: "Chalet and ski school, Aspen",
      brief:
        "Looking at the Aspen week in February with the kids. A chalet close to the lifts, private lessons for both children, and a car from the airport.",
      status: "sourcing",
      categorySlug: "stays",
      marketId: market("aspen"),
      timezone: "America/Denver",
      partySize: 4,
      startsAt: `${day(74)}T15:00:00.000Z`,
      endsAt: `${day(81)}T11:00:00.000Z`,
      journeyId: aspenJourney,
      location: "Aspen, Colorado",
    },
    70,
  );
  const gift = req(
    {
      memberId: DEMO_IDS.member,
      title: "Birthday gift for Sofia",
      brief:
        "Sofia turns ten next month. Something she will remember — not a thing that sits on a shelf.",
      status: "clarifying",
      categorySlug: "gifting",
    },
    5,
  );
  const car = req(
    {
      memberId: DEMO_IDS.member,
      title: "Car to MIA, early flight",
      brief: "Car to the airport Tuesday for the 7:10 to New York.",
      status: "completed",
      categorySlug: "ground",
      startsAt: at(-24 * 6),
    },
    24 * 8,
  );
  const marcusReq = req(
    {
      memberId: DEMO_IDS.member2,
      title: "Charter to Nassau, Saturday",
      brief: "Four passengers to Nassau Saturday morning, back Sunday evening. Light jet is fine.",
      status: "received",
      categorySlug: "aviation",
      vertical: "aviation",
      priority: "urgent",
      assigneeId: null,
      partySize: 4,
      firstResponseDueAt: at(0.15),
      firstRespondedAt: null,
    },
    0.05,
  );
  const priyaReq = req(
    {
      memberId: DEMO_IDS.member3,
      title: "Table at the chef's counter",
      brief: "Any chance of two seats at a chef's counter in London next Thursday?",
      status: "received",
      categorySlug: "dining",
      marketId: market("london"),
      timezone: "Europe/London",
      assigneeId: null,
      firstResponseDueAt: at(3),
      firstRespondedAt: null,
    },
    1,
  );
  const requests = [dinner, gift, aspen, car, marcusReq, priyaReq];

  const msg = (
    requestId: string,
    kind: RequestMessage["authorKind"],
    body: string,
    hoursAgo: number,
    visibility: RequestMessage["visibility"] = "member",
  ): RequestMessage => {
    const author =
      kind === "member"
        ? profiles.find((p) => p.id === requests.find((r) => r.id === requestId)!.memberId)!
        : kind === "concierge"
          ? profiles.find((p) => p.id === DEMO_IDS.concierge)!
          : null;
    return {
      id: id(),
      requestId,
      authorId: author?.id ?? null,
      authorKind: kind,
      authorName: author ? (author.preferredName ?? author.fullName) : "Biluxr",
      body,
      visibility,
      createdAt: at(-hoursAgo),
    };
  };

  const messages: RequestMessage[] = [
    msg(dinner.id, "member", dinner.brief, 28),
    msg(
      dinner.id,
      "concierge",
      "Lovely. I'll hold two rooms in mind — one with a private room, one at the bar-side banquette. Back to you this afternoon.",
      27.6,
    ),
    msg(
      dinner.id,
      "concierge",
      "Zurich guests: one is a sommelier by training (per their assistant). Lean on the list.",
      27.5,
      "internal",
    ),
    msg(
      dinner.id,
      "concierge",
      "Two options below. Both can hold the table until tomorrow at noon.",
      20,
    ),
    msg(gift.id, "member", gift.brief, 5),
    msg(
      gift.id,
      "concierge",
      "What a good age. Two directions I'd love your view on: an experience (a morning riding at a stable she can return to), or something botanical she grows herself. Is she more of a doer or a keeper?",
      4.6,
    ),
    msg(aspen.id, "member", aspen.brief, 70),
    msg(
      aspen.id,
      "concierge",
      "Understood. I'm speaking with two chalets directly this week and holding lesson slots with an instructor we trust.",
      69,
    ),
    msg(car.id, "member", car.brief, 24 * 8),
    msg(
      car.id,
      "concierge",
      "Confirmed for 5:15am from home. Driver details will arrive the night before.",
      24 * 8 - 0.3,
    ),
    msg(car.id, "system", "Completed.", 24 * 6 - 3),
    msg(marcusReq.id, "member", marcusReq.brief, 0.05),
    msg(priyaReq.id, "member", priyaReq.brief, 1),
  ];

  const options: RequestOption[] = [
    {
      id: id(),
      requestId: dinner.id,
      providerId: provider("Maison Ardent"),
      title: "Maison Ardent — the private salon",
      summary:
        "A walled room for six off the main floor. The cellar list runs deep in Burgundy; the sommelier will pre-select three bottles if you share a range.",
      price: { amountMinor: 180000, currency: "USD" },
      status: "presented",
      expiresAt: at(22),
      respondedAt: null,
      sortOrder: 1,
      createdAt: at(-20),
    },
    {
      id: id(),
      requestId: dinner.id,
      providerId: null,
      title: "Chef's table, bar-side banquette",
      summary:
        "Livelier, still conversational. A fixed seasonal menu for the table; wine by pairing or by the bottle.",
      price: null,
      status: "presented",
      expiresAt: at(22),
      respondedAt: null,
      sortOrder: 2,
      createdAt: at(-20),
    },
  ];

  const events: RequestEvent[] = requests.flatMap((r) => {
    const out: RequestEvent[] = [
      {
        id: id(),
        requestId: r.id,
        kind: "created",
        fromStatus: null,
        toStatus: "received",
        actorId: r.memberId,
        note: null,
        createdAt: r.createdAt,
      },
    ];
    if (r.status !== "received") {
      out.push({
        id: id(),
        requestId: r.id,
        kind: "status_changed",
        fromStatus: "received",
        toStatus: r.status === "completed" ? "confirmed" : r.status,
        actorId: DEMO_IDS.concierge,
        note: null,
        createdAt: new Date(new Date(r.createdAt).getTime() + 30 * 60_000).toISOString(),
      });
    }
    if (r.status === "completed") {
      out.push({
        id: id(),
        requestId: r.id,
        kind: "status_changed",
        fromStatus: "confirmed",
        toStatus: "completed",
        actorId: DEMO_IDS.concierge,
        note: null,
        createdAt: at(-24 * 6 + 3),
      });
    }
    return out;
  });

  const journeyItems: JourneyItem[] = [
    {
      journeyId: parisJourney,
      kind: "flight",
      title: "MIA → CDG",
      detail: "Overnight, seats 2A / 2F",
      location: "Miami International",
      startsAt: `${day(12)}T23:30:00.000Z`,
      endsAt: `${day(13)}T13:05:00.000Z`,
      timezone: "America/New_York",
      status: "confirmed",
    },
    {
      journeyId: parisJourney,
      kind: "transfer",
      title: "Car to the hotel",
      detail: "Driver will meet at arrivals with a name card.",
      location: "Charles de Gaulle, Terminal 2",
      startsAt: `${day(13)}T13:40:00.000Z`,
      endsAt: null,
      timezone: "Europe/Paris",
      status: "confirmed",
    },
    {
      journeyId: parisJourney,
      kind: "stay",
      title: "Four nights, Left Bank",
      detail: "Courtyard-facing suite, high floor.",
      location: "Saint-Germain-des-Prés",
      startsAt: `${day(13)}T14:00:00.000Z`,
      endsAt: `${day(16)}T10:00:00.000Z`,
      timezone: "Europe/Paris",
      status: "confirmed",
    },
    {
      journeyId: parisJourney,
      kind: "event",
      title: "Gallery opening",
      detail: "Guest list confirmed for two.",
      location: "Le Marais",
      startsAt: `${day(14)}T17:30:00.000Z`,
      endsAt: null,
      timezone: "Europe/Paris",
      status: "confirmed",
    },
    {
      journeyId: parisJourney,
      kind: "dining",
      title: "Dinner after the opening",
      detail: "Holding a table for four at 9:30pm.",
      location: "Le Marais",
      startsAt: `${day(14)}T19:30:00.000Z`,
      endsAt: null,
      timezone: "Europe/Paris",
      status: "tentative",
    },
    {
      journeyId: aspenJourney,
      kind: "stay",
      title: "Chalet near the lifts",
      detail: "Two properties under discussion.",
      location: "Aspen",
      startsAt: null,
      endsAt: null,
      timezone: "America/Denver",
      status: "tentative",
      requestId: aspen.id,
    },
    {
      journeyId: aspenJourney,
      kind: "experience",
      title: "Private ski lessons",
      detail: "Mornings, both children.",
      location: "Aspen Highlands",
      startsAt: null,
      endsAt: null,
      timezone: "America/Denver",
      status: "tentative",
      requestId: aspen.id,
    },
  ].map((item, i) => ({ id: id(), requestId: null, sortOrder: i, ...item }) as JourneyItem);

  const accessOffers: AccessOffer[] = [
    {
      id: id(),
      title: "A morning in the cellar",
      summary:
        "A private tasting with the head sommelier at Maison Ardent, before service. Up to four guests.",
      detail: "Arranged on request, weekday mornings.",
      providerId: provider("Maison Ardent"),
      marketId: market("miami"),
      minimumTierSlug: null,
      availableFrom: at(-24 * 10),
      availableUntil: at(24 * 60),
      status: "published",
    },
  ];

  const invitations: Invitation[] = [
    {
      id: id(),
      inviterId: DEMO_IDS.member,
      email: "a.friend@example.com",
      inviteeName: "Camille Durand",
      code: "••••7Q2K",
      status: "issued",
      applicationId: null,
      expiresAt: at(24 * 45),
      createdAt: at(-24 * 15),
      kind: "member",
      personalMessage: null,
      senderDisplay: "Elena",
      openedAt: null,
      acceptedAt: null,
    },
    {
      id: DEMO_FOUNDER_INVITATION_ID,
      inviterId: DEMO_IDS.admin,
      email: "s.ashworth@example.com",
      inviteeName: "Sebastian Ashworth",
      code: "••••1D20",
      status: "issued",
      applicationId: null,
      expiresAt: at(24 * 28),
      createdAt: at(-24 * 2),
      kind: "founder",
      personalMessage:
        "We are opening Biluxr to a small number of people in Miami this season, and you were the first name on our list. There is no form to fill in until you would like there to be.",
      senderDisplay: "Rhea Linden",
      openedAt: null,
      acceptedAt: null,
    },
  ];
  const invitationCodes: Record<string, string> = {
    [DEMO_FOUNDER_INVITATION_ID]: DEMO_FOUNDER_INVITATION_CODE,
  };

  const applications: Application[] = [
    [
      "Jonah Whitcombe",
      "jonah.w@example.com",
      "Miami",
      "miami",
      "Private equity",
      "Referred by a member",
      "submitted",
      6,
    ],
    [
      "Amara Osei",
      "amara.osei@example.com",
      "New York",
      "new-york",
      "Architecture practice founder",
      "Invitation",
      "in_review",
      30,
    ],
    [
      "Lucien Faure",
      "l.faure@example.com",
      "Miami",
      "miami",
      "Family office principal",
      "Heard through a friend",
      "introduction_scheduled",
      72,
    ],
  ].map(([fullName, email, city, marketSlug, occupation, referral, status, hoursAgo]) => ({
    id: id(),
    fullName: fullName as string,
    email: email as string,
    phone: null,
    city: city as string,
    marketSlug: marketSlug as string,
    occupation: occupation as string,
    referralSource: referral as string,
    invitationCode: referral === "Invitation" ? "••••H8M3" : null,
    answers: {
      lifeInMotion:
        "Two homes, a young family, and a calendar that changes weekly. Travel most months.",
      whatWouldHelp:
        "One person who knows how we like things done, and can simply make them happen.",
    },
    status: status as Application["status"],
    reviewerId: status === "submitted" ? null : DEMO_IDS.concierge,
    decisionNote: null,
    submittedAt: at(-(hoursAgo as number)),
    decidedAt: null,
    destinations: city === "Miami" ? ["Paris", "Aspen", "St. Barts"] : ["London", "Mykonos"],
    interests: ["Private dining", "Travel", "Celebrations"],
    membershipIntent: city === "Miami" ? ("household" as const) : ("individual" as const),
    preferredContact: "phone" as const,
    introduction: null,
    referralName: referral === "Referred by a member" ? "A founding member" : null,
    ownerId: status === "submitted" ? null : DEMO_IDS.concierge,
    introductionAt: status === "introduction_scheduled" ? at(48) : null,
    infoRequest: null,
    foundingCandidate: status !== "submitted",
  }));
  const applicationNotes: ApplicationNote[] = [];
  const applicationEvents: ApplicationEvent[] = applications.map((a) => ({
    id: id(),
    applicationId: a.id,
    kind: "submitted" as const,
    fromStatus: null,
    toStatus: "submitted" as const,
    note: null,
    actorId: null,
    createdAt: a.submittedAt,
  }));

  const partnerApplications: PartnerApplication[] = [
    {
      id: id(),
      organization: "Salt & Cedar Yachting",
      contactName: "Reid Calloway",
      email: "reid@saltcedar.example",
      phone: null,
      categorySlug: "travel",
      city: "Fort Lauderdale",
      website: null,
      message:
        "Three crewed motor yachts, 70–110ft. Interested in a preferred arrangement for day charters.",
      status: "submitted",
      submittedAt: at(-40),
    },
  ];

  const aiEvents: AiEvent[] = [
    {
      id: id(),
      kind: "intent_extraction",
      requestId: priyaReq.id,
      memberId: DEMO_IDS.member3,
      model: "demo-heuristic",
      promptVersion: "intent.v1",
      output: {
        title: "Chef's counter for two, London",
        category: "dining",
        priority: "standard",
        partySize: 2,
        location: "London",
        timing: "Next Thursday, evening",
        budget: null,
        constraints: [],
        missingInformation: ["Preferred time", "Any dietary requirements"],
        clarifyingQuestions: ["What time suits you on Thursday — early or late seating?"],
        confidence: 0.72,
      },
      status: "proposed",
      reviewedBy: null,
      reviewedAt: null,
      latencyMs: 4,
      inputTokens: null,
      outputTokens: null,
      error: null,
      createdAt: at(-1),
    },
  ];

  const foundingMembers: FoundingMember[] = [
    [
      DEMO_IDS.member,
      "Elena Voss",
      "Personal introduction",
      DEMO_IDS.concierge,
      "established",
      true,
      at(-24 * 120),
      5,
      "high",
    ],
    [
      DEMO_IDS.member2,
      "Marcus Hale",
      "Member referral",
      DEMO_IDS.concierge2,
      "first_request",
      true,
      at(-0.05),
      null,
      "medium",
    ],
    [
      DEMO_IDS.member3,
      "Priya Anand",
      "Personal introduction",
      DEMO_IDS.concierge,
      "preferences",
      false,
      at(-1),
      null,
      "high",
    ],
    [
      DEMO_IDS.member4,
      "Theo Castellane",
      "Event introduction",
      null,
      "welcome_call",
      false,
      null,
      null,
      null,
    ],
  ].map(([memberId, displayName, referral, owner, onboarding, prefs, first, sat, potential]) => ({
    id: id(),
    memberId: memberId as string,
    applicationId: null,
    displayName: displayName as string,
    referralSource: referral as string,
    relationshipOwnerId: owner as string | null,
    onboardingStatus: onboarding as FoundingMember["onboardingStatus"],
    preferencesCompleted: prefs as boolean,
    firstRequestAt: first as string | null,
    satisfaction: sat as number | null,
    referralPotential: potential as FoundingMember["referralPotential"],
    notes: null,
  }));

  const foundingProviders: FoundingProvider[] = providers
    .filter((p) => p.isFounding)
    .map((p) => ({
      id: id(),
      providerId: p.id,
      vettingStatus: p.status === "vetting" ? "in_progress" : "passed",
      termsStatus: p.termsSummary ? "agreed" : "negotiating",
      testRequestStatus: p.testRequestStatus,
      performanceNote:
        p.performanceScore && p.performanceScore > 90 ? "Exceptional on short notice." : null,
      preferredStatus: p.status === "preferred",
    }));

  // --- The Biluxr Network (fictional) --------------------------------------
  const categoryRequirements: CategoryRequirement[] = (
    [
      ["aviation", "operating_certificate", "The charter operator's air operator certificate."],
      ["aviation", "insurance", "Aviation liability cover naming the operator."],
      ["aviation", "safety_audit", "A current independent safety audit of the operator."],
      ["ground", "license", "Commercial passenger transport licence for the market."],
      ["ground", "insurance", "Commercial auto liability cover."],
      ["wellness", "license", "Practitioner or facility licence where the market requires one."],
      ["wellness", "insurance", "Professional liability cover."],
      ["residences", "agreement", "Signed management or owner agreement."],
      ["residences", "insurance", "Property and liability cover."],
      ["household", "insurance", "General liability cover for in-home services."],
      ["stays", "agreement", "Signed partnership terms."],
    ] as const
  ).map(([categorySlug, documentKind, note]) => ({ categorySlug, documentKind, note }));

  const northline = provider("Northline Air Partners");
  const blackwater = provider("Blackwater Chauffeured");
  const palmera = provider("Casa Palmera Villas");
  const doc = (
    providerId: string,
    kind: ProviderDocument["kind"],
    title: string,
    issuer: string,
    expiresInDays: number | null,
    status: ProviderDocument["status"] = "verified",
  ): ProviderDocument => ({
    id: id(),
    providerId,
    kind,
    title,
    reference: `vault/providers/${providerId}/${kind}.pdf`,
    issuer,
    issuedOn: day(-300),
    expiresOn: expiresInDays === null ? null : day(expiresInDays),
    status,
    verifiedBy: status === "verified" ? DEMO_IDS.admin : null,
    verifiedAt: status === "verified" ? at(-24 * 60) : null,
    rejectionReason: null,
    uploadedBy: DEMO_IDS.admin,
    createdAt: at(-24 * 62),
  });
  const providerDocuments: ProviderDocument[] = [
    doc(
      northline,
      "operating_certificate",
      "Air operator certificate",
      "Civil aviation authority",
      420,
    ),
    doc(northline, "insurance", "Aviation liability 2026", "Fictional Mutual", 41),
    doc(northline, "safety_audit", "Operator safety audit", "Independent auditor", 200),
    doc(blackwater, "license", "Passenger transport licence", "County licensing office", 300),
    doc(blackwater, "insurance", "Commercial auto liability", "Fictional Mutual", 160),
    doc(palmera, "agreement", "Partnership terms (draft)", "Casa Palmera", null, "pending"),
  ];

  const providerUsers: ProviderUser[] = [
    {
      providerId: northline,
      userId: DEMO_IDS.partner,
      role: "owner",
      createdAt: at(-24 * 50),
      revokedAt: null,
    },
  ];

  const engagement = (
    providerId: string,
    requestId: string | null,
    brief: string,
    serviceInDays: number,
    status: ProviderEngagement["status"],
    extra: Partial<ProviderEngagement> = {},
  ): ProviderEngagement => ({
    id: id(),
    providerId,
    requestId,
    reference: `EN-${(seq * 7919).toString(16).slice(-6).toUpperCase().padStart(6, "0")}`,
    brief,
    serviceDate: day(serviceInDays),
    serviceWindow: null,
    partySize: null,
    guestDisplay: "A Biluxr member",
    status,
    quote: null,
    partnerNote: null,
    confirmationReference: null,
    respondedAt: null,
    createdBy: DEMO_IDS.concierge,
    createdAt: at(-24 * 2),
    ...extra,
  });
  const engagements: ProviderEngagement[] = [
    engagement(
      northline,
      aspen.id,
      "Light or midsize jet, Miami (OPF) to Aspen (ASE), one way. Two adults, two children, ski luggage for four. Morning departure preferred.",
      74,
      "requested",
      { partySize: 4, serviceWindow: "Morning, 08:00–11:00" },
    ),
    engagement(
      northline,
      null,
      "Return positioning, Teterboro (TEB) to Miami (OPF). One adult, carry-on only.",
      -12,
      "completed",
      {
        partySize: 1,
        quote: { amountMinor: 1_240_000, currency: "USD" },
        confirmationReference: "NL-40417",
        respondedAt: at(-24 * 20),
        createdAt: at(-24 * 22),
      },
    ),
    engagement(
      blackwater,
      aspen.id,
      "Airport transfer on arrival in Aspen: SUV with two child seats and a ski rack.",
      74,
      "confirmed",
      {
        partySize: 4,
        quote: { amountMinor: 38_000, currency: "USD" },
        confirmationReference: "BW-2291",
        respondedAt: at(-24),
      },
    ),
  ];

  const prospect = (
    organization: string,
    categorySlug: string,
    mkt: string,
    stage: PartnershipProspect["stage"],
    extra: Partial<PartnershipProspect> = {},
  ): PartnershipProspect => ({
    id: id(),
    organization,
    categorySlug,
    marketId: market(mkt),
    stage,
    ownerId: DEMO_IDS.admin,
    priority: 2,
    source: null,
    website: null,
    contactName: null,
    contactRole: null,
    contactEmail: null,
    contactPhone: null,
    valueHypothesis: null,
    nextStep: null,
    nextStepDue: null,
    providerId: null,
    agreementReference: null,
    signedAt: null,
    activatedAt: null,
    declinedReason: null,
    pausedReason: null,
    kind: "supplier",
    tier: null,
    division: null,
    coverage: null,
    recommendedPathway: null,
    pursueAt: null,
    scores: {},
    inactiveReason: null,
    terminatedReason: null,
    researchRef: null,
    createdAt: at(-24 * 40),
    updatedAt: at(-24 * 3),
    ...extra,
  });
  const scored = (values: number[], basis: "evidence" | "inference"): OpportunityScores => ({
    member_value: { value: values[0]!, basis },
    commercial_accessibility: { value: values[1]!, basis },
    brand_alignment: { value: values[2]!, basis },
    coverage: { value: values[3]!, basis: "inference" },
    revenue_potential: { value: values[4]!, basis: "inference" },
    integration_feasibility: { value: values[5]!, basis: "inference" },
    operational_reliability: { value: values[6]!, basis },
  });
  const prospects: PartnershipProspect[] = [
    prospect("Meridian Yacht Charters", "access", "miami", "discussion", {
      priority: 1,
      contactName: "A. Costa",
      contactRole: "Charter director",
      source: "Introduced by a founding member",
      valueHypothesis:
        "Day and week charters out of Miami Beach Marina; members ask for these weekly in season.",
      nextStep: "Send a proposal outline with the member-rate structure",
      nextStepDue: day(4),
      tier: "preferred",
      division: "yachts",
      coverage: "Miami Beach and the Keys",
      recommendedPathway: "Direct referral agreement with the charter director.",
      pursueAt: "direct",
      scores: scored([4, 4, 3, 2, 3, 2, 4], "evidence"),
    }),
    prospect("Stillwater Spa & Clinic", "wellness", "miami", "contacted", {
      contactName: "Front office",
      valueHypothesis: "Recovery and in-residence treatments for travelling members.",
      nextStep: "Arrange a site visit",
      nextStepDue: day(9),
      tier: "preferred",
      division: "wellness",
      recommendedPathway: "Direct relationship with the clinic director.",
      pursueAt: "direct",
      scores: scored([3, 4, 3, 2, 2, 2, 3], "inference"),
    }),
    prospect("Ridgeline Residences", "residences", "aspen", "researched", {
      priority: 1,
      source: "Research — Aspen managed homes",
      valueHypothesis: "Managed chalets near the lifts; the Aspen week requests need this.",
      tier: "preferred",
      division: "residences",
      coverage: "Aspen and Snowmass",
    }),
    prospect("Casa Palmera Villas", "stays", "miami", "integration", {
      providerId: palmera,
      agreementReference: "AGR-2026-011",
      signedAt: at(-24 * 10),
      contactName: "Reservations lead",
      nextStep: "Complete the test stay so the relationship can go live",
      nextStepDue: day(2),
      tier: "preferred",
      division: "residences",
      recommendedPathway: "Direct preferred-partner terms with the owner.",
      pursueAt: "direct",
      scores: scored([4, 5, 3, 2, 3, 3, 3], "evidence"),
    }),
    prospect("Orchid Table Group", "dining", "miami", "declined", {
      declinedReason: "Not able to hold tables for third parties.",
      tier: "preferred",
      division: "dining",
      recommendedPathway: "Direct relationship with the group's events team.",
      scores: scored([3, 2, 3, 2, 1, 1, 3], "inference"),
    }),
    prospect("Harbourline Realty", "access", "miami", "discussion", {
      kind: "referral",
      tier: "preferred",
      division: "private",
      contactRole: "Managing broker",
      source: "Research — Miami Beach brokerages",
      valueHypothesis: "Relocating buyers often need a single trusted relationship on arrival.",
      recommendedPathway:
        "An introduction relationship; compensation only under a signed referral agreement.",
      pursueAt: "direct",
      scores: scored([3, 4, 3, 3, 3, 4, 3], "inference"),
    }),
  ];
  const [meridian, stillwater, ridgeline, casaProspect, orchid, harbourline] = prospects;
  const interaction = (
    prospectId: string,
    kind: PartnershipInteraction["kind"],
    summary: string,
    hoursAgo: number,
  ): PartnershipInteraction => ({
    id: id(),
    prospectId,
    kind,
    summary,
    occurredAt: at(-hoursAgo),
    actorId: DEMO_IDS.admin,
  });
  const interactions: PartnershipInteraction[] = [
    interaction(
      meridian!.id,
      "email_logged",
      "Introduction sent from Rhea's own mailbox.",
      24 * 21,
    ),
    interaction(
      meridian!.id,
      "call",
      "30 minutes with the charter director. Open to a member rate; wants volume expectations.",
      24 * 14,
    ),
    interaction(
      meridian!.id,
      "note",
      "They can hold two boats on 48 hours' notice in season.",
      24 * 13,
    ),
    interaction(
      stillwater!.id,
      "email_logged",
      "First note sent; reply from the front office.",
      24 * 6,
    ),
    interaction(casaProspect!.id, "call", "Walked through terms.", 24 * 30),
    interaction(casaProspect!.id, "proposal_shared", "Shared the partnership outline.", 24 * 25),
    interaction(casaProspect!.id, "agreement_shared", "Sent terms for signature.", 24 * 14),
    interaction(orchid!.id, "email_logged", "Sent: An introduction from Biluxr", 24 * 24),
    interaction(orchid!.id, "call", "Declined politely; policy is no third-party holds.", 24 * 18),
    interaction(harbourline!.id, "email_logged", "Sent: An introduction from Biluxr", 24 * 12),
    interaction(
      harbourline!.id,
      "meeting",
      "Coffee with the managing broker; open to introductions.",
      24 * 5,
    ),
  ];
  const opening: PartnershipProspect["stage"][] = [
    "discovered",
    "researched",
    "qualified",
    "outreach_prepared",
    "contacted",
  ];
  const stagePath: Record<string, PartnershipProspect["stage"][]> = {
    [meridian!.id]: [...opening, "discussion"],
    [stillwater!.id]: opening,
    [ridgeline!.id]: ["discovered", "researched"],
    [casaProspect!.id]: [
      ...opening,
      "discussion",
      "negotiation",
      "vetting",
      "agreement",
      "integration",
    ],
    [orchid!.id]: [...opening, "declined"],
    [harbourline!.id]: [...opening, "discussion"],
  };
  let eventSeq = 1;
  const partnershipEvents: PartnershipEvent[] = prospects.flatMap((pr) =>
    (stagePath[pr.id] ?? ["discovered"]).map((to, i, arr) => ({
      id: eventSeq++,
      prospectId: pr.id,
      fromStage: i === 0 ? null : arr[i - 1]!,
      toStage: to,
      actorId: DEMO_IDS.admin,
      createdAt: at(-24 * (40 - i * 3)),
    })),
  );
  const drafts: PartnershipDraft[] = [];

  // Fictional commercial records, consistent with each relationship's stage.
  const evidence: ResearchEvidence[] = prospects.map((pr) => ({
    id: id(),
    prospectId: pr.id,
    claim: `${pr.organization} works with independent concierge partners (fictional demo record).`,
    sourceUrl: "https://example.com/demo-research",
    basis: "stated",
    retrievedOn: day(-30),
    createdAt: at(-24 * 38),
  }));
  const programs: PartnerProgram[] = [];
  const senderRhea: SenderIdentity = {
    id: id(),
    displayName: "Rhea Linden",
    title: "Founder",
    email: "rhea@biluxr.example",
    status: "approved",
    approvedAt: at(-24 * 45),
    postalAddress: "100 Example Way, Suite 1, Miami, FL 33131 (fictional demo address)",
  };
  const senders: SenderIdentity[] = [
    senderRhea,
    {
      id: id(),
      displayName: "Partnerships desk",
      title: null,
      email: "partners@biluxr.example",
      status: "pending",
      approvedAt: null,
    },
  ];
  const sentIntro = (pr: PartnershipProspect, hoursAgo: number): OutreachMessage => ({
    id: id(),
    prospectId: pr.id,
    draftId: null,
    purpose: "introduction",
    senderId: senderRhea.id,
    recipientEmail: null,
    recipientChannel: "Published partnerships contact form",
    subject: "An introduction from Biluxr",
    body: `A short introduction to ${pr.organization} (fictional demo record).`,
    status: "sent",
    approvedBy: DEMO_IDS.concierge,
    approvedAt: at(-hoursAgo - 24),
    sentAt: at(-hoursAgo),
    sentBy: DEMO_IDS.admin,
    followUpDue: null,
    cancelledReason: null,
    createdBy: DEMO_IDS.admin,
    createdAt: at(-hoursAgo - 48),
  });
  const outreach: OutreachMessage[] = [
    sentIntro(meridian!, 24 * 21),
    sentIntro(stillwater!, 24 * 6),
    sentIntro(casaProspect!, 24 * 32),
    sentIntro(orchid!, 24 * 24),
    sentIntro(harbourline!, 24 * 12),
  ];
  const terms: PartnerTerms[] = [
    {
      id: id(),
      prospectId: casaProspect!.id,
      version: 1,
      origin: "biluxr",
      status: "superseded",
      commission: "12% of nightly rate",
      memberBenefits: "Welcome provisioning; early check-in subject to availability",
      pricing: "Published nightly rates",
      paymentTerms: "Owner collects; commission invoiced monthly",
      cancellation: "Owner's published policy",
      exclusivity: null,
      marketing: "No use of the owner's name before launch",
      dataHandling: "Guest name and arrival time only",
      termLength: "12 months",
      memberValue: 4,
      memberValueNote:
        "Provisioning saves a first-evening errand; early check-in is not guaranteed.",
      notes: null,
      decidedAt: null,
      createdAt: at(-24 * 26),
    },
    {
      id: id(),
      prospectId: casaProspect!.id,
      version: 2,
      origin: "partner",
      status: "accepted",
      commission: "10% of nightly rate",
      memberBenefits: "Welcome provisioning; early check-in subject to availability",
      pricing: "Published nightly rates",
      paymentTerms: "Owner collects; commission invoiced monthly",
      cancellation: "Owner's published policy",
      exclusivity: null,
      marketing: "No use of the owner's name before launch",
      dataHandling: "Guest name and arrival time only",
      termLength: "12 months",
      memberValue: 4,
      memberValueNote: "Benefits unchanged at the lower rate.",
      notes: "Accepted on the call of the 14th.",
      decidedAt: at(-24 * 15),
      createdAt: at(-24 * 20),
    },
    {
      id: id(),
      prospectId: meridian!.id,
      version: 1,
      origin: "biluxr",
      status: "draft",
      commission: "Requires direct discussion",
      memberBenefits: "Complimentary fuel on half-day charters; flexible start time",
      pricing: "Published charter rates",
      paymentTerms: null,
      cancellation: null,
      exclusivity: null,
      marketing: null,
      dataHandling: "Party size and preferences only",
      termLength: null,
      memberValue: 3,
      memberValueNote: "Useful but modest; the start-time flexibility matters more than fuel.",
      notes: null,
      decidedAt: null,
      createdAt: at(-24 * 2),
    },
  ];
  const casaAgreement = {
    id: id(),
    prospectId: casaProspect!.id,
    kind: "preferred_partner" as const,
    title: "Casa Palmera preferred partner terms",
    status: "signed" as const,
    reference: "AGR-2026-011",
    legalReviewNote: "Fictional demo record: reviewed by counsel.",
    effectiveOn: day(-10),
    expiresOn: day(355),
    signedOn: day(-10),
    counterpartySignatory: "Owner",
    authorizedBy: DEMO_IDS.admin,
    authorizedAt: at(-24 * 10),
    terminatedReason: null,
    createdAt: at(-24 * 16),
    createdBy: DEMO_IDS.admin,
  };
  const agreements = [
    casaAgreement,
    {
      id: id(),
      prospectId: harbourline!.id,
      kind: "referral" as const,
      title: "Harbourline introduction terms",
      status: "draft" as const,
      reference: null,
      legalReviewNote: null,
      effectiveOn: null,
      expiresOn: null,
      signedOn: null,
      counterpartySignatory: null,
      authorizedBy: null,
      authorizedAt: null,
      terminatedReason: null,
      createdAt: at(-24 * 3),
      createdBy: DEMO_IDS.admin,
    },
  ];
  const benefits: MemberBenefit[] = [
    {
      id: id(),
      prospectId: casaProspect!.id,
      agreementId: casaAgreement.id,
      title: "Welcome provisioning",
      description: "The kitchen stocked to your preferences before arrival.",
      eligibility: [],
      restrictions: "Stays of three nights or more.",
      validFrom: day(-10),
      validUntil: day(355),
      availabilityDependent: false,
      confirmationRequired: true,
      status: "active",
      createdAt: at(-24 * 9),
      redemptionInstructions: "Your concierge sends your preferences with the booking.",
      evidenceRef: "Agreement clause 3.1 (demo)",
      verifiedAt: at(-24 * 9),
    },
    {
      id: id(),
      prospectId: casaProspect!.id,
      agreementId: casaAgreement.id,
      title: "Early check-in",
      description: "From noon, when the villa is ready.",
      eligibility: [],
      restrictions: null,
      validFrom: day(-10),
      validUntil: day(355),
      availabilityDependent: true,
      confirmationRequired: true,
      status: "active",
      createdAt: at(-24 * 9),
      redemptionInstructions: "Ask your concierge; confirmed the day before arrival.",
      evidenceRef: "Agreement clause 3.2 (demo)",
      verifiedAt: at(-24 * 9),
    },
  ];
  const suppressions: OutreachSuppression[] = [
    {
      id: id(),
      kind: "organization",
      value: "Orchid Table Group",
      reason: "do_not_contact",
      note: "Declined; asked not to be contacted again.",
      createdAt: at(-24 * 18),
    },
  ];
  const introductions: ReferralIntroduction[] = [];

  return {
    markets,
    tiers,
    privileges,
    categories,
    slas,
    fees,
    cardPrograms,
    templates,
    profiles,
    memberships,
    membershipEvents,
    membershipPeople,
    cards,
    cardEvents,
    preferences,
    people,
    applications,
    applicationNotes,
    applicationEvents,
    partnerApplications,
    invitations,
    invitationCodes,
    founding: { capacity: 25, marketSlug: "miami" },
    evidence,
    programs,
    terms,
    agreements,
    benefits,
    senders,
    suppressions,
    outreach,
    introductions,
    commercialSettings: {
      weights: {
        member_value: 25,
        commercial_accessibility: 20,
        brand_alignment: 15,
        coverage: 15,
        revenue_potential: 10,
        integration_feasibility: 10,
        operational_reliability: 5,
      },
      outreachAuthorized: false,
      followUpDays: 5,
    },
    providers,
    requests,
    messages,
    options,
    events,
    journeys,
    journeyItems,
    accessOffers,
    aiEvents,
    foundingMembers,
    foundingProviders,
    categoryRequirements,
    providerDocuments,
    providerUsers,
    engagements,
    prospects,
    interactions,
    partnershipEvents,
    drafts,
    contact: [],
  };
}
