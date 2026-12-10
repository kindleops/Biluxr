#!/usr/bin/env node
/**
 * Production preflight. Read-only: checks the environment variables and the
 * repository for the conditions a production deployment needs, prints a
 * checklist, and exits non-zero on any blocker. It never prints a secret's
 * value, never connects to a service and never changes anything.
 *
 *   node scripts/preflight.mjs            # checks process.env
 *   node scripts/preflight.mjs .env.prod  # checks a dotenv file instead
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function loadEnv(file) {
  if (!file) return process.env;
  const out = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = loadEnv(process.argv[2]);
const val = (k) => (env[k] ?? "").trim();
const has = (k) => val(k).length > 0;

const KNOWN_MODELS = [
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-haiku-5-5",
  "claude-fable-5-2",
  "claude-opus-5",
  "claude-sonnet-5",
];

/** @type {{level: "block" | "warn" | "ok", label: string, detail: string}[]} */
const results = [];
const check = (level, label, detail = "") => results.push({ level, label, detail });

// ── Environment ────────────────────────────────────────────────────────────
if (val("BILUXR_ENV") === "production") check("ok", "BILUXR_ENV is production");
else check("block", "BILUXR_ENV must be production", `found "${val("BILUXR_ENV") || "unset"}"`);

if (val("BILUXR_DEMO_MODE") === "true")
  check("block", "BILUXR_DEMO_MODE must not be true", "fictional fixtures would be requested");
else check("ok", "Demo mode off");

const site = val("NEXT_PUBLIC_SITE_URL");
if (/^https:\/\/[^/]+/.test(site) && !/localhost|127\.0\.0\.1/.test(site))
  check("ok", "Public site URL is https");
else check("block", "NEXT_PUBLIC_SITE_URL must be the https production origin", site || "unset");

for (const k of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
])
  check(has(k) ? "ok" : "block", `${k} ${has(k) ? "set" : "missing"}`);
if (
  has("NEXT_PUBLIC_SUPABASE_URL") &&
  !/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(val("NEXT_PUBLIC_SUPABASE_URL"))
)
  check("warn", "Supabase URL is not a hosted project URL", "expected https://<ref>.supabase.co");

if (has("BILUXR_ANALYTICS_SALT") && val("BILUXR_ANALYTICS_SALT").length >= 32)
  check("ok", "Analytics salt set (32+ characters)");
else
  check(
    "warn",
    "BILUXR_ANALYTICS_SALT missing or short",
    "events will be stored without a subject",
  );

// ── Payments ───────────────────────────────────────────────────────────────
const stripe = val("STRIPE_SECRET_KEY");
if (!stripe)
  check("warn", "Stripe not configured", "invoices can be issued; checkout stays unavailable");
else if (stripe.startsWith("sk_test_") || stripe.startsWith("rk_test_"))
  check("ok", "Stripe key is test mode");
else if (stripe.startsWith("sk_live_") || stripe.startsWith("rk_live_"))
  check(
    "warn",
    "Stripe key is LIVE",
    "checkout is refused unless the founder has authorized live payments in the database",
  );
else check("block", "STRIPE_SECRET_KEY is not a recognised Stripe key");
if (stripe && !has("STRIPE_WEBHOOK_SECRET"))
  check("block", "STRIPE_WEBHOOK_SECRET missing", "paid invoices would never be confirmed");
else if (has("STRIPE_WEBHOOK_SECRET") && !val("STRIPE_WEBHOOK_SECRET").startsWith("whsec_"))
  check("block", "STRIPE_WEBHOOK_SECRET is not a webhook signing secret");

// ── AI ─────────────────────────────────────────────────────────────────────
if (!has("ANTHROPIC_API_KEY"))
  check("warn", "ANTHROPIC_API_KEY not set", "AI drafting off; staff work by hand");
else check("ok", "AI key set", "the monthly cap in app_settings bounds spend");
if (has("BILUXR_AI_MODEL") && !KNOWN_MODELS.includes(val("BILUXR_AI_MODEL")))
  check("block", "BILUXR_AI_MODEL is not a known model id", val("BILUXR_AI_MODEL"));

// ── Agents ─────────────────────────────────────────────────────────────────
if (
  val("BILUXR_AGENT_API") === "true" &&
  !/^\d{4}-\d{2}-\d{2}$/.test(val("BILUXR_AGENT_API_AUTHORIZED_ON") ?? "")
)
  check(
    "block",
    "BILUXR_AGENT_API is on without a recorded authorization",
    "set BILUXR_AGENT_API_AUTHORIZED_ON to the date the founder authorized agents on the Activation Desk",
  );
else if (val("BILUXR_AGENT_API") === "true")
  check(
    "ok",
    "Agent API on",
    `authorized ${val("BILUXR_AGENT_API_AUTHORIZED_ON")}; app_settings.agents_enabled still gates every call`,
  );
else check("ok", "Agent API off", "GET and POST /api/agent/v1 return 404");

// ── Repository ─────────────────────────────────────────────────────────────
function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const supabaseCode = walk(path.join(root, "src/lib/supabase")).filter((f) => /\.tsx?$/.test(f));
const demoImports = supabaseCode.filter((f) =>
  /from ["'](@\/lib\/demo|\.\.\/\.\.\/demo|\.\.\/demo)/.test(readFileSync(f, "utf8")),
);
if (demoImports.length)
  check(
    "block",
    "Supabase code imports demo fixtures",
    demoImports.map((f) => path.relative(root, f)).join(", "),
  );
else check("ok", "No demo fixtures imported by Supabase code");

const migrations = readdirSync(path.join(root, "supabase/migrations")).filter((f) =>
  f.endsWith(".sql"),
);
check(
  "ok",
  `${migrations.length} migrations to apply`,
  `latest ${migrations.at(-1)}; apply with supabase db push, never seed.sql`,
);
if (existsSync(path.join(root, "supabase/seed.sql")))
  check(
    "warn",
    "Do not run supabase/seed.sql against production",
    "it inserts development reference data",
  );

// ── Report ─────────────────────────────────────────────────────────────────
const mark = { ok: "✓", warn: "!", block: "✗" };
for (const r of results)
  console.log(`${mark[r.level]} ${r.label}${r.detail ? ` — ${r.detail}` : ""}`);
const blockers = results.filter((r) => r.level === "block").length;
const warnings = results.filter((r) => r.level === "warn").length;
console.log(`\n${blockers} blocker(s), ${warnings} warning(s).`);
console.log("Founder actions that no script can check: see /command/activation.");
process.exit(blockers ? 1 : 0);
