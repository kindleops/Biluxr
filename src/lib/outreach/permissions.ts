/**
 * The six permissions the founder grants separately (Phase VI §02, §07).
 * Granting one never implies another: authorizing a batch of information
 * requests does not authorize a follow-up, an application, terms, spending
 * or a signature. Levels match the agent authorization ladder: agents work
 * at L1 (research) and L2 (internal proposals) only.
 */

export const PERMISSION_KINDS = [
  {
    id: "informational",
    label: "Approve informational outreach",
    level: "L3",
    covers: "Sending a first message that asks for information and commits Biluxr to nothing.",
    grantedBy:
      "A second person approves each message; the founder then authorizes the batch with a note.",
    recordedIn:
      "Outreach batch: per-message approval, then batch authorization (database-enforced).",
  },
  {
    id: "follow_up",
    label: "Approve a follow-up",
    level: "L3",
    covers: "One follow-up to a message already sent. Batch authorization does not cover it.",
    grantedBy: "A second person approves it; the founder authorizes that follow-up with a note.",
    recordedIn: "The follow-up message: authorize_follow_up (database-enforced).",
  },
  {
    id: "application",
    label: "Submit an application",
    level: "L4",
    covers:
      "Applying to a host agency, opening a trade or agency account, joining a partner programme.",
    grantedBy: "The founder, on the Activation Desk item for that account.",
    recordedIn: "Activation Desk: the item's status and note.",
  },
  {
    id: "terms",
    label: "Accept commercial terms",
    level: "L4",
    covers: "Agreeing to commission, fees, exclusivity, ownership or content terms.",
    grantedBy: "The founder, after counsel where the item says so.",
    recordedIn: "Activation Desk and the agreement record on the relationship.",
  },
  {
    id: "spending",
    label: "Authorize spending",
    level: "L5",
    covers: "Any fee, subscription, deposit, premium or paid service.",
    grantedBy: "The founder.",
    recordedIn: "Activation Desk: items marked as costing money.",
  },
  {
    id: "signature",
    label: "Sign an agreement",
    level: "L5",
    covers: "Signing a contract, a membership agreement template or a registration.",
    grantedBy: "The founder (or the entity's authorized signatory once it exists).",
    recordedIn: "Agreement record with the signed copy; never by software.",
  },
] as const;

export type PermissionKind = (typeof PERMISSION_KINDS)[number]["id"];

/**
 * The permissions each Activation Desk item needs. An item that needs none
 * is an internal decision (a choice of name, offer or scope).
 */
export const ITEM_PERMISSIONS: Record<string, PermissionKind[]> = {
  "brand-mark": [],
  "founding-offer": [],
  "launch-scope": [],
  "hospitality-route": [],
  "second-reviewer": [],
  "sender-identity": [],
  "legal-entity": ["spending", "signature"],
  "business-bank": ["application", "signature"],
  "counsel-review": ["spending", "terms"],
  "seller-of-travel": ["application", "spending"],
  "membership-agreement": ["spending", "terms"],
  insurance: ["application", "spending", "signature"],
  "business-tax-receipt": ["application", "spending"],
  "host-agency": ["application", "terms", "spending", "signature"],
  "transport-partner": ["application", "terms"],
  "aviation-partner": ["application", "terms", "signature"],
  "villa-partner": ["application", "terms"],
  "first-benefit": ["terms"],
  "production-database": ["spending"],
  "service-role": [],
  "production-hosting": ["spending", "terms"],
  "email-delivery": ["application", "terms"],
  "backups-monitoring": [],
  "payments-test": ["application", "terms"],
  "payments-live": ["terms", "signature"],
  "agents-activation": [],
  "ai-key": ["spending", "terms"],
  "hotel-sandbox": ["application", "terms"],
  "batch-distribution": ["informational"],
  "batch-providers": ["informational"],
  "batch-referrals": ["informational"],
  "sales-kit": [],
  rehearsal: [],
  "first-prospects": [],
  "first-payment": [],
};

export function permissionsFor(itemId: string): PermissionKind[] {
  const p = ITEM_PERMISSIONS[itemId];
  if (!p) throw new Error(`No permission mapping for activation item ${itemId}`);
  return p;
}

export function permissionLabel(id: PermissionKind): string {
  return PERMISSION_KINDS.find((k) => k.id === id)!.label;
}
