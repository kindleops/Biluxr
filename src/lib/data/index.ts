import "server-only";
import { cache } from "react";
import { dataMode } from "@/lib/env";
import type { Identity } from "@/lib/auth/session";
import type { MembershipOpsRepository } from "./ops/membership";
import type { NetworkOpsRepository, PartnerRepository } from "./ops/network";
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
