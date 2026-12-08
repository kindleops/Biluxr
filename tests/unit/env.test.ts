import { afterEach, describe, expect, it, vi } from "vitest";
import { appEnvironment, dataMode, studioEnabled } from "@/lib/env";

afterEach(() => vi.unstubAllEnvs());

describe("data mode", () => {
  it("is unavailable without configuration", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    vi.stubEnv("BILUXR_DEMO_MODE", "");
    expect(dataMode()).toBe("unavailable");
  });

  it("refuses demo fixtures on a production deployment", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("BILUXR_DEMO_MODE", "true");
    vi.stubEnv("BILUXR_ENV", "");
    vi.stubEnv("VERCEL_ENV", "production");
    expect(dataMode()).toBe("unavailable");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(dataMode()).toBe("demo");
  });

  it("treats an undeclared production build as production", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("BILUXR_DEMO_MODE", "true");
    vi.stubEnv("BILUXR_ENV", "");
    vi.stubEnv("VERCEL_ENV", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(appEnvironment()).toBe("production");
    expect(dataMode()).toBe("unavailable");
    expect(studioEnabled()).toBe(false);
    vi.stubEnv("BILUXR_ENV", "test");
    expect(dataMode()).toBe("demo");
    expect(studioEnabled()).toBe(true);
  });

  it("lets an explicit production declaration override everything", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("BILUXR_DEMO_MODE", "true");
    vi.stubEnv("BILUXR_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(dataMode()).toBe("unavailable");
    expect(studioEnabled()).toBe(false);
  });

  it("prefers Supabase whenever it is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("BILUXR_DEMO_MODE", "true");
    expect(dataMode()).toBe("supabase");
  });
});
