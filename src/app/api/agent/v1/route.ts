import { AGENT_TOOLS } from "@/lib/agents/tools";
import { agentGateway } from "@/lib/data";
import { env } from "@/lib/env";
import { takeRateLimit } from "@/lib/rate-limit";

/**
 * The agent API. An agent authenticates with its own bearer token (never a
 * staff session). GET lists the tools; POST {tool, args} calls one. All
 * authorization, scoping, rate limiting, audit and the emergency switch are
 * enforced by the backend (public.agent_call), not here.
 */

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Off unless the deployment opts in (BILUXR_AGENT_API=true); the database switch still gates every call. */
const off = () => json({ ok: false, error: "The agent API is not enabled." }, 404);

export async function GET() {
  if (!env.agentApiEnabled()) return off();
  return json({
    name: "biluxr-agent-api",
    version: 1,
    tools: AGENT_TOOLS,
    note: "Every call is audited. Proposals change nothing until a person approves them.",
  });
}

export async function POST(request: Request) {
  if (!env.agentApiEnabled()) return off();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const limit = await takeRateLimit(`agent:${ip}`, 120, 60_000);
  if (!limit.ok)
    return limit.reason === "unavailable"
      ? json({ ok: false, error: "Temporarily unavailable. Retry later." }, 503)
      : json({ ok: false, error: "Slow down." }, 429);

  const auth = request.headers.get("authorization") ?? "";
  const token = /^Bearer\s+(bxa_[0-9a-f]{64})$/i.exec(auth)?.[1];
  if (!token) return json({ ok: false, error: "A bearer token is required." }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "The body must be JSON." }, 400);
  }
  const { tool, args } = (body ?? {}) as { tool?: unknown; args?: unknown };
  if (typeof tool !== "string" || tool.length > 80)
    return json({ ok: false, error: "Name a tool." }, 400);
  if (args !== undefined && (typeof args !== "object" || args === null || Array.isArray(args)))
    return json({ ok: false, error: "args must be an object." }, 400);

  const gateway = await agentGateway();
  if (!gateway) return json({ ok: false, error: "The agent service is unavailable." }, 503);
  const result = await gateway.call(token, tool, (args ?? {}) as Record<string, unknown>);
  const status = result.ok
    ? 200
    : /token/i.test(result.error ?? "")
      ? 401
      : /disabled/i.test(result.error ?? "")
        ? 503
        : /Rate limit/i.test(result.error ?? "")
          ? 429
          : /may not/i.test(result.error ?? "")
            ? 403
            : 400;
  return json(result, status);
}
