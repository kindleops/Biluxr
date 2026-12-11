import "server-only";
import { cache } from "react";
import { dataMode } from "@/lib/env";
import type { Identity } from "@/lib/auth/session";
import type { MembershipOpsRepository } from "./ops/membership";
import type { NetworkOpsRepository, PartnerRepository } from "./ops/network";
import type { CommercialOpsRepository, MemberBenefitsRepository } from "./ops/commercial";
import type { AgentGateway, AgentOpsRepository } from "./ops/agents";
import type { ExperienceMemberRepository, ExperienceStaffRepository } from "./ops/experience";
import type {
  AiLedgerRepository,
  LaunchOpsRepository,
  MemberCredentialRepository,
  PartnerCredentialRepository,
} from "./ops/launch";
import {
  ForbiddenError,
  type MemberRepository,
  type PublicRepository,
  type StaffRepository,
} from "./repository";

/**
 * Repository factory. Returns the implementation for the configured data
 * mode, or null when no backend is available (callers render an honest
 * "not yet available" state).
 */

export const publicRepository = cache(async (): Promise<PublicRepository | null> => {
  const mode = dataMode();
  if (mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabasePublicRepository } = await import("@/lib/supabase/repository");
    return new SupabasePublicRepository(await supabaseServer());
  }
  if (mode === "demo") {
    const { DemoPublicRepository } = await import("@/lib/demo/repository");
    return new DemoPublicRepository();
  }
  return null;
});

export async function memberRepository(identity: Identity): Promise<MemberRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseMemberRepository } = await import("@/lib/supabase/repository");
    return new SupabaseMemberRepository(await supabaseServer(), identity.userId);
  }
  const { DemoMemberRepository } = await import("@/lib/demo/repository");
  return new DemoMemberRepository(identity.userId);
}

export async function staffRepository(identity: Identity): Promise<StaffRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseStaffRepository } = await import("@/lib/supabase/repository");
    return new SupabaseStaffRepository(await supabaseServer(), identity.userId);
  }
  const { DemoStaffRepository } = await import("@/lib/demo/repository");
  return new DemoStaffRepository(identity.userId);
}

export async function membershipOps(identity: Identity): Promise<MembershipOpsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseMembershipOps } = await import("@/lib/supabase/ops/membership");
    return new SupabaseMembershipOps(await supabaseServer(), identity.userId);
  }
  const { DemoMembershipOps } = await import("@/lib/demo/ops/membership");
  return new DemoMembershipOps(identity.userId);
}

export async function networkOps(identity: Identity): Promise<NetworkOpsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseNetworkOps } = await import("@/lib/supabase/ops/network");
    return new SupabaseNetworkOps(await supabaseServer(), identity.userId);
  }
  const { DemoNetworkOps } = await import("@/lib/demo/ops/network");
  return new DemoNetworkOps(identity.userId);
}

/** The partner portal. Throws if the identity is not a partner. */
export async function partnerRepository(identity: Identity): Promise<PartnerRepository> {
  if (identity.role !== "provider") throw new ForbiddenError();
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabasePartnerRepository } = await import("@/lib/supabase/ops/network");
    return new SupabasePartnerRepository(await supabaseServer());
  }
  const { DemoPartnerRepository } = await import("@/lib/demo/ops/network");
  return new DemoPartnerRepository(identity.userId);
}

/** Partnership Command. Staff only; the constructors refuse anyone else. */
export async function commercialOps(identity: Identity): Promise<CommercialOpsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseCommercialOps } = await import("@/lib/supabase/ops/commercial");
    return new SupabaseCommercialOps(await supabaseServer(), identity.userId);
  }
  const { DemoCommercialOps } = await import("@/lib/demo/ops/commercial");
  return new DemoCommercialOps(identity.userId);
}

/** A member's own active benefits. */
export async function memberBenefits(identity: Identity): Promise<MemberBenefitsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseMemberBenefits } = await import("@/lib/supabase/ops/commercial");
    return new SupabaseMemberBenefits(await supabaseServer());
  }
  const { DemoMemberBenefits } = await import("@/lib/demo/ops/commercial");
  return new DemoMemberBenefits(identity.userId);
}

/** The agent workforce, as staff control it. */
export async function agentOps(identity: Identity): Promise<AgentOpsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseAgentOps } = await import("@/lib/supabase/ops/agents");
    return new SupabaseAgentOps(await supabaseServer());
  }
  const { DemoAgentOps } = await import("@/lib/demo/ops/agents");
  return new DemoAgentOps(identity.userId);
}

/** The agents' own door: a token, never a session. Null without a backend. */
export async function agentGateway(): Promise<AgentGateway | null> {
  const mode = dataMode();
  if (mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseAgentGateway } = await import("@/lib/supabase/ops/agents");
    return new SupabaseAgentGateway(await supabaseServer());
  }
  if (mode === "demo") {
    const { DemoAgentGateway } = await import("@/lib/demo/ops/agents");
    return new DemoAgentGateway();
  }
  return null;
}

/** Request plans, member value, discovery curation: the concierge side. */
export async function experienceStaff(identity: Identity): Promise<ExperienceStaffRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseExperienceStaff } = await import("@/lib/supabase/ops/experience");
    return new SupabaseExperienceStaff(await supabaseServer());
  }
  const { DemoExperienceStaff } = await import("@/lib/demo/ops/experience");
  return new DemoExperienceStaff(identity.userId);
}

/** A member's own plans, value, discovery and proactive preferences. */
export async function experienceMember(identity: Identity): Promise<ExperienceMemberRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseExperienceMember } = await import("@/lib/supabase/ops/experience");
    return new SupabaseExperienceMember(await supabaseServer(), identity.userId);
  }
  const { DemoExperienceMember } = await import("@/lib/demo/ops/experience");
  return new DemoExperienceMember(identity.userId);
}

/** Phase IV: Activation Desk, outreach batches, payments, AI budget. Staff only. */
export async function launchOps(identity: Identity): Promise<LaunchOpsRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseLaunchOps } = await import("@/lib/supabase/ops/launch");
    return new SupabaseLaunchOps(await supabaseServer());
  }
  const { DemoLaunchOps } = await import("@/lib/demo/ops/launch");
  return new DemoLaunchOps(identity.userId);
}

/** A member's one-time credential codes and their own invoices. */
export async function memberCredentials(identity: Identity): Promise<MemberCredentialRepository> {
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseMemberCredentials } = await import("@/lib/supabase/ops/launch");
    return new SupabaseMemberCredentials(await supabaseServer(), identity.userId);
  }
  const { DemoMemberCredentials } = await import("@/lib/demo/ops/launch");
  return new DemoMemberCredentials(identity.userId);
}

/** A signed-in partner redeeming a member's one-time code. */
export async function partnerCredentials(identity: Identity): Promise<PartnerCredentialRepository> {
  if (identity.role !== "provider") throw new ForbiddenError();
  if (identity.mode === "supabase") {
    const { supabaseServer } = await import("@/lib/supabase/server");
    const { SupabasePartnerCredentials } = await import("@/lib/supabase/ops/launch");
    return new SupabasePartnerCredentials(await supabaseServer());
  }
  const { DemoPartnerCredentials } = await import("@/lib/demo/ops/launch");
  return new DemoPartnerCredentials(identity.userId);
}

/**
 * The AI spend ledger for whoever is signed in (the database records the
 * actor). Null when there is no backend.
 */
export async function aiLedger(): Promise<AiLedgerRepository | null> {
  const mode = dataMode();
  if (mode === "supabase") {
    const { supabaseAdmin, supabaseServer } = await import("@/lib/supabase/server");
    const { SupabaseAiLedger } = await import("@/lib/supabase/ops/launch");
    const session = await supabaseServer();
    // Reservations are made by the server for the verified person, never by
    // the person's own client (see migration 20261215000100).
    const { data } = await session.auth.getUser();
    return new SupabaseAiLedger(session, supabaseAdmin(), data.user?.id ?? null);
  }
  if (mode === "demo") {
    const { DemoAiLedger } = await import("@/lib/demo/ops/launch");
    return new DemoAiLedger();
  }
  return null;
}
