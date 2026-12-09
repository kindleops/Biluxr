import "server-only";
import type { AdapterDescriptor, AdapterStatus, SupplierCategory } from "./types";

/**
 * Every supplier connection Biluxr knows about, and what each needs. The
 * programme entries come from the research library (researchRef); none is
 * connected. Credentials are read by key name only — values never leave the
 * server and never appear in a descriptor.
 */

type Spec = Omit<
  AdapterDescriptor,
  "test" | "timeoutMs" | "rateLimitPerMinute" | "cacheTtlSeconds"
> &
  Partial<Pick<AdapterDescriptor, "timeoutMs" | "rateLimitPerMinute" | "cacheTtlSeconds">>;

const defaults = { timeoutMs: 8_000, rateLimitPerMinute: 60, cacheTtlSeconds: 300 };

const SIGNED = "A signed distribution or partner agreement with the supplier.";
const SANDBOX = "Sandbox access and the supplier's certification of Biluxr's integration.";
const MOR = "A decision on merchant of record and payment flow (counsel and payments partner).";

const PROGRAM_SPECS: Spec[] = [
  {
    id: "expedia-rapid",
    name: "Expedia Rapid API",
    categories: ["hotel"],
    method: "api",
    capabilities: [
      "search",
      "availability",
      "quote",
      "rates",
      "reservation",
      "confirmation",
      "cancellation",
      "change",
      "documents",
    ],
    status: "not_started",
    requirements: ["Approval as an Expedia Partner Solutions Rapid partner.", SANDBOX, MOR],
    credentialKeys: ["SUPPLIER_EXPEDIA_RAPID_KEY", "SUPPLIER_EXPEDIA_RAPID_SECRET"],
    researchRef: "hospitality-expedia-rapid-api",
    docsUrl:
      "https://partner.expediagroup.com/en-us/solutions/build-your-travel-experience/rapid-api",
  },
  {
    id: "hotelbeds",
    name: "HBX Group (Hotelbeds) APItude",
    categories: ["hotel"],
    method: "api",
    capabilities: [
      "search",
      "availability",
      "quote",
      "rates",
      "reservation",
      "confirmation",
      "cancellation",
    ],
    status: "not_started",
    requirements: ["A Hotelbeds commercial contract (evaluation key is test-only).", SANDBOX, MOR],
    credentialKeys: ["SUPPLIER_HOTELBEDS_KEY", "SUPPLIER_HOTELBEDS_SECRET"],
    researchRef: "hospitality-hbx-group-hotelbeds",
    docsUrl: "https://developer.hotelbeds.com/",
  },
  {
    id: "ratehawk",
    name: "RateHawk API",
    categories: ["hotel"],
    method: "api",
    capabilities: [
      "search",
      "availability",
      "quote",
      "reservation",
      "confirmation",
      "cancellation",
    ],
    status: "not_started",
    requirements: ["A RateHawk B2B account and API approval.", SANDBOX, MOR],
    credentialKeys: ["SUPPLIER_RATEHAWK_KEY"],
    researchRef: "hospitality-ratehawk-etg",
    docsUrl: "https://www.ratehawk.com/lp/en-us/API",
  },
  {
    id: "avinode",
    name: "Avinode (empty-leg and charter search)",
    categories: ["aviation"],
    method: "api",
    capabilities: ["search", "availability", "messaging", "webhooks"],
    status: "not_started",
    requirements: [
      "Avinode membership — research indicates eligibility is limited to certified operators and established brokers.",
      "Counsel's view on acting as an air charter broker under DOT Part 295 before any charter is arranged.",
      SANDBOX,
    ],
    credentialKeys: ["SUPPLIER_AVINODE_TOKEN"],
    researchRef: "aviation-yachts-avinode-empty-leg-api",
    docsUrl: "https://developer.avinodegroup.com/docs/sandbox",
  },
  {
    id: "avi-go",
    name: "Avi-Go empty-leg API",
    categories: ["aviation"],
    method: "api",
    capabilities: ["search", "availability"],
    status: "not_started",
    requirements: [
      "An Avi-Go API subscription.",
      "Counsel's view on DOT Part 295 broker obligations; empty legs stay staff-only until an operator confirms in writing.",
    ],
    credentialKeys: ["SUPPLIER_AVIGO_KEY"],
    researchRef: "aviation-yachts-avi-go-empty-leg-api",
    docsUrl: "https://avi-go.com/empty-leg-api",
  },
  {
    id: "viator",
    name: "Viator Partner API",
    categories: ["experience"],
    method: "api",
    capabilities: [
      "search",
      "availability",
      "quote",
      "reservation",
      "confirmation",
      "cancellation",
    ],
    status: "not_started",
    requirements: [
      "Acceptance into the Viator partner programme (merchant tier for booking).",
      SANDBOX,
    ],
    credentialKeys: ["SUPPLIER_VIATOR_KEY"],
    researchRef: "residences-mobility-experiences-dining-viator-partner-api",
    docsUrl: "https://partnerresources.viator.com/",
  },
  {
    id: "blacklane",
    name: "Blacklane travel-agency programme",
    categories: ["mobility"],
    method: "portal",
    capabilities: ["quote", "reservation", "confirmation", "cancellation"],
    status: "not_started",
    requirements: ["A Blacklane travel-agency account; API access is partner-only.", SIGNED],
    credentialKeys: ["SUPPLIER_BLACKLANE_KEY"],
    researchRef: "residences-mobility-experiences-dining-blacklane",
    docsUrl: "https://blacklane.com/en/travel-agencies",
  },
  {
    id: "opentable",
    name: "OpenTable",
    categories: ["dining"],
    method: "api",
    capabilities: ["availability", "reservation", "cancellation"],
    status: "not_started",
    requirements: [
      "OpenTable partner approval; research found no public booking API for third parties.",
      "Reservations are made on a member's behalf only as the platform's terms allow — never resold.",
    ],
    credentialKeys: ["SUPPLIER_OPENTABLE_KEY"],
    researchRef: "residences-mobility-experiences-dining-opentable",
    docsUrl: "https://dev.opentable.com",
  },
];

/** Human fulfilment: real today, for every category. */
const MANUAL_SPECS: Spec[] = (
  [
    ["hotel", "Hotels", "email"],
    ["aviation", "Private aviation (referral to licensed operators)", "email"],
    ["yacht", "Yachts", "email"],
    ["residence", "Residences", "portal"],
    ["mobility", "Chauffeur and mobility", "portal"],
    ["experience", "Experiences and events", "email"],
    ["dining", "Dining", "manual"],
    ["wellness", "Wellness", "manual"],
  ] as const
).map(([category, label, method]) => ({
  id: `desk-${category}`,
  name: `Concierge desk — ${label}`,
  categories: [category as SupplierCategory],
  method,
  capabilities: [
    "search",
    "quote",
    "reservation",
    "confirmation",
    "cancellation",
    "change",
    "messaging",
  ],
  status: "manual" as const,
  requirements: ["Staff work with the supplier directly and record each quote and confirmation."],
  credentialKeys: [],
  cacheTtlSeconds: 0,
}));

export function descriptors(): AdapterDescriptor[] {
  return [...MANUAL_SPECS, ...PROGRAM_SPECS].map((s) => ({ ...defaults, ...s, test: false }));
}

/** True when every credential key is set; the value itself is never read out. */
export function hasCredentials(
  d: AdapterDescriptor,
  env: Record<string, string | undefined> = process.env,
) {
  return d.credentialKeys.length > 0 && d.credentialKeys.every((k) => Boolean(env[k]?.trim()));
}

/** The status a screen may show: never stronger than what the code supports. */
export function effectiveStatus(
  d: AdapterDescriptor,
  env: Record<string, string | undefined> = process.env,
): AdapterStatus {
  if (d.status === "manual" || d.status === "test_only") return d.status;
  if (d.credentialKeys.length && !hasCredentials(d, env)) return "credentials_required";
  if (d.status === "not_started") return "agreement_required";
  return d.status;
}
