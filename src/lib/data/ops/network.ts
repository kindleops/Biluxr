import type {
  DocumentReviewInput,
  EngagementInput,
  InteractionInput,
  PartnerDocumentInput,
  PartnerResponseInput,
  ProspectInput,
  ProspectPatchInput,
  ProviderDocumentInput,
  ProviderPatchInput,
  ProviderTransitionInput,
  StageTransitionInput,
} from "@/lib/domain/schemas";
import type {
  CategoryRequirement,
  DraftKind,
  DraftSource,
  PartnerEngagement,
  PartnerProfile,
  PartnershipDraft,
  PartnershipEvent,
  PartnershipInteraction,
  PartnershipProspect,
  Provider,
  ProviderDocument,
  ProviderDocumentKind,
  ProviderEngagement,
  ProviderUser,
  UUID,
} from "@/lib/domain/types";
import type { PersonSummary } from "@/lib/data/repository";

/**
 * The Biluxr Network for Command: provider records and vetting, the
 * partnership pipeline, drafts and partner engagements. Nothing in this
 * interface sends a message or signs anything; it records what people did.
 */

export interface NetworkOverview {
  providers: (Provider & { gaps: ProviderDocumentKind[] })[];
  expiring: (ProviderDocument & { providerName: string })[];
  pendingDocuments: number;
  openEngagements: number;
}

export interface ProviderRecord {
  provider: Provider;
  documents: ProviderDocument[];
  requirements: CategoryRequirement[];
  gaps: ProviderDocumentKind[];
  engagements: ProviderEngagement[];
  portalUsers: (ProviderUser & { person: PersonSummary | null; email: string | null })[];
  prospect: Pick<PartnershipProspect, "id" | "stage"> | null;
}

export interface ProspectRow extends PartnershipProspect {
  owner: PersonSummary | null;
  lastInteractionAt: string | null;
}

export interface ProspectRecord {
  prospect: PartnershipProspect;
  owner: PersonSummary | null;
  interactions: (PartnershipInteraction & { actor: PersonSummary | null })[];
  events: PartnershipEvent[];
  drafts: PartnershipDraft[];
  provider: Provider | null;
  staff: PersonSummary[];
}

export interface DraftProposal {
  kind: DraftKind;
  body: string;
  sources: DraftSource[];
  generator: string;
}

export interface NetworkOpsRepository {
  overview(): Promise<NetworkOverview>;
  requirements(): Promise<CategoryRequirement[]>;
  providerRecord(id: UUID): Promise<ProviderRecord>;
  updateProvider(input: ProviderPatchInput): Promise<void>;
  transitionProvider(input: ProviderTransitionInput): Promise<void>;
  addDocument(input: ProviderDocumentInput): Promise<void>;
  reviewDocument(input: DocumentReviewInput): Promise<void>;
  grantPortalAccess(providerId: UUID, email: string, role: "owner" | "staff"): Promise<void>;
  revokePortalAccess(providerId: UUID, userId: UUID): Promise<void>;

  pipeline(): Promise<ProspectRow[]>;
  prospectRecord(id: UUID): Promise<ProspectRecord>;
  createProspect(input: ProspectInput): Promise<UUID>;
  updateProspect(input: ProspectPatchInput): Promise<void>;
  logInteraction(input: InteractionInput): Promise<void>;
  transitionProspect(input: StageTransitionInput): Promise<void>;
  convertProspect(id: UUID): Promise<UUID>;
  saveDraft(prospectId: UUID, draft: DraftProposal): Promise<void>;
  decideDraft(id: UUID, decision: "approved" | "discarded", body: string | null): Promise<void>;

  createEngagement(input: EngagementInput): Promise<string>;
  cancelEngagement(id: UUID): Promise<void>;
}

/** The partner portal. Only what the partner's own engagements need. */
export interface PartnerRepository {
  profile(): Promise<PartnerProfile | null>;
  engagements(): Promise<PartnerEngagement[]>;
  respond(input: PartnerResponseInput): Promise<void>;
  documents(): Promise<
    Pick<
      ProviderDocument,
      | "id"
      | "kind"
      | "title"
      | "issuer"
      | "issuedOn"
      | "expiresOn"
      | "status"
      | "rejectionReason"
      | "createdAt"
    >[]
  >;
  submitDocument(input: PartnerDocumentInput): Promise<void>;
}
