# Biluxr on Cloudflare Workers via OpenNext: local experiment

Date: 2026-12-11. Ran locally in an isolated worktree. Nothing was committed, deployed, logged in or created in the cloud.
Base commit: `850114b` (branch `claude/biluxr-product-foundation-nfdndh`). The worktree started on `main` (README only), so it was reset to that commit first.
Diff of all changes (package-lock.json excluded): `(not committed; the two host-neutral fixes — static research imports and the keyboard test wait — were merged in Phase VI)`

## Versions

| Package | Before | Experiment |
|---|---|---|
| next | 16.3.6 | **16.5.1** |
| eslint-config-next | 16.3.6 | 16.5.1 |
| @opennextjs/cloudflare | n/a | 1.20.20 (dev) |
| @opennextjs/aws (transitive) | n/a | 4.2.2 |
| wrangler | n/a | 4.173.1 (dev) |
| Node (host) | 22.23.5 | 22.23.5 |

## Step results (all observed locally)

1. **Next 16.3.6 to 16.5.1 upgrade:** `tsc --noEmit` passes, `vitest run` passes (24 files, 166 tests), `eslint .` is clean. On `next start` with the same build, the full Playwright e2e suite passes **136/136**. No code changes were needed for the upgrade.
2. **Config added:** `wrangler.jsonc` (as specified: name `biluxr-test`, compat date 2026-12-10, `nodejs_compat` and `global_fetch_strictly_public`, ASSETS, self service binding) and `open-next.config.ts` with `defineCloudflareConfig()` and no incremental cache. `images.unoptimized` was **not** needed. `.gitignore` now covers `.open-next`, `.wrangler` and `.dev.vars`.
3. **Build** (`BILUXR_ENV=test BILUXR_DEMO_MODE=true BILUXR_AGENT_API=true npx opennextjs-cloudflare build`): **succeeded in about 53 s**. Warnings:
   - `WARN Node.js middleware support is experimental in cloudflare, and not officially maintained by OpenNext maintainers.` (for `src/proxy.ts`)
   - Turbopack, 4 times: "Dynamic filesystem access causes tracing of the whole project", all from `src/lib/brand/candidates.ts`. The whole repo (src, docs, supabase, tests…) gets copied into `.open-next/server-functions/default`. This also affects a plain `next build`.
4. **Sizes:**
   - `.open-next/worker.js` is 2.2 KB (a thin entry). The real server bundle `.open-next/server-functions/default/handler.mjs` is 8.5 MB (9.9 MB after the JSON fix). The middleware handler is 677 KB.
   - `du -sh .open-next` is 53 MB (55 MB after the fix): server-functions 44 MB (19 MB of it node_modules), assets 3.4 MB, cache 2.6 MB, middleware 2.5 MB.
   - `wrangler deploy --dry-run`: **Total Upload 13,979 KiB / gzip 3,156 KiB**. After the JSON fix: **15,336 KiB / gzip 3,441 KiB**. Dry-run worker.js is 12.7 MB, plus resvg.wasm 1.4 MB (from `/opengraph-image`) and yoga.wasm. This is under the 64 MiB limit. It would also have fit the old 10 MiB compressed paid limit, but not the old 3 MiB free limit.
5. **Local run:** `npx opennextjs-cloudflare preview --port 8799 --ip 127.0.0.1` (workerd via wrangler dev). `.dev.vars` (gitignored, not in the diff) held:
   ```
   NEXTJS_ENV=development
   BILUXR_ENV=test
   BILUXR_DEMO_MODE=true
   BILUXR_AGENT_API=true
   ```
   It worked on the first try. No `NEXT_PUBLIC_SUPABASE_*` was set, so `proxy.ts` returns `NextResponse.next()` early, which still runs the Node middleware bundle. No worker exceptions appeared in either preview log.

## Route tests (curl, local worker, demo mode)

| Route | Status | Notes |
|---|---|---|
| `/` | 200 | 151 KB, 52 ms warm (2.4 s on the first, cold request) |
| `/membership` | 200 | |
| `/apply` (GET) | 200 | |
| `/login` | 200 | demo persona chooser |
| `/verify` | 200 | |
| `/invitation/unknown-code` | 200 | "reveals nothing" page |
| `/api/agent/v1` GET | 200 | JSON tool manifest (no crash) |
| `/api/agent/v1` POST (from e2e) | 503 | expected: the e2e test asserts 503 when no token is configured |
| `/command`, `/command/partnerships/*`, `/app`, `/studio/identity` (no cookie) | 307 to `/login?next=…` | layout-level demo auth redirect |
| `/legal/privacy` (SSG), `/concierge`, `/partners` | 200 | |
| `/robots.txt`, `/sitemap.xml`, `/icon.svg` | 200 | |
| `/opengraph-image` | 200 | 40 KB PNG; resvg/yoga wasm works in workerd |
| `/does-not-exist` | 404 | |

**Full existing e2e suite against the worker** (temporary `playwright.cf.config.ts`, which keeps the base config but drops webServer and points to port 8799):
- Fresh worker with the fix: **136/136 passed**. This covers server actions (apply form submit and validation, demo persona sign-in, concierge and partner flows, command palette, invitation, verify), axe a11y and mobile overflow.
- First run (stale worker, no fix): 135 passed, 1 failed. The failure was `keyboard › g-then-key jumps and j/k move through the queue`.

## Problems found

1. **Runtime `node:fs` reads silently return empty (observed).** `src/lib/research/catalog.ts` uses `existsSync`/`readFileSync(process.cwd()/research/*.json)` and returns `[]` when a file is missing. On the worker, no page crashed (200), but the data was gone. I compared admin-signed-in pages against `next start` on the same build:

   | Page | next start | worker (before fix) | worker (after fix) |
   |---|---|---|---|
   | `/command/partnerships/intelligence` (main text chars; competitor and regulatory markers) | 38,145; 1 / 6 | **1,425; 0 / 0** | 38,145; 1 / 6 |
   | `/command/partnerships/coverage` (chars; "Zurich" marker) | 7,126; 1 | **1,776; 0** | 7,126; 1 |
   | `/command/partnerships`, `/command/discovery` (research-seeded demo prospects) | 2,582 | 2,488 | matches (state-dependent) |

   The research files *are* copied into `.open-next/server-functions/default/research/`, but they cannot be read at runtime in workerd. Also affected by inference, not tested: `/app/journeys/[id]` (`marketResearch()`), `src/lib/demo/research.ts`, and `/apply` (passes markets to the form, and the page renders).
   **Fix applied (in the diff):** `catalog.ts` now uses static JSON imports in a lookup map. No other code changed. tsc, vitest, eslint and prettier pass. The bundle grows by about 1.4 MB raw / 0.3 MB gzip.
2. **`src/lib/brand/candidates.ts` (`/studio/identity`)** scans `design/candidates/` at runtime. The manifest is empty (`{"candidates":[]}`), so the page looks the same either way. On Workers it would always show "no candidates". `/studio` is refused in production anyway. This file is also the cause of the whole-project tracing warning. **Not fixed.** Options: exclude the studio from Workers builds, use a `/*turbopackIgnore: true*/` comment, or switch to static imports.
3. **Keyboard e2e timing (observed, worker-specific frequency).** After the client navigation `g q` to `/command`, the URL changes and the network goes idle *before* the queue rows render.
   - Probe on the worker: 4/4 runs had 0 rows when `j` was pressed (7 rows 1.5 s later).
   - Probe on `next start`: 1/4.
   - `--repeat-each 6` on that test: worker 5 failed / 1 passed, `next start` 6/6 passed.
   - It passed in the full fresh-worker run.

   The test is racy, and the worker's slower RSC navigation commit exposes the race. The feature works once rendered. This is possibly related to the open OpenNext issues on hydration and prefetch (#1321, #1327). That link is unverified.
4. **In-memory demo store persists per isolate.** Locally, a single isolate kept e2e state across runs: 7 queue rows instead of 5 after earlier runs. On real Workers, multiple isolates would hold divergent demo stores, so demo mode cannot be trusted there. Supabase mode is unaffected.

## Not tested / unverified (needs a real Cloudflare deploy or credentials)

- **Supabase mode:** `proxy.ts` calling `createServerClient` and `auth.getUser()` with cookies on the experimental Node middleware. Locally the proxy short-circuits because the Supabase env vars are not set.
- **`after()` AI call in `src/app/app/actions.ts`:** not exercised (no Anthropic key). The 30 s `waitUntil` cap is documented, not observed.
- **Real limits:** CPU time per request on the Paid plan, cold-start or startup time under the 1 s limit (the first local request took 2.4 s, but local workerd is not production), 128 MB memory, and multi-isolate behaviour.
- **Stripe webhook raw-body HMAC** on Workers.
- **Environment baking:** whether `BILUXR_ENV` baked at build time and runtime vars interact correctly with `NEXTJS_ENV`.
- **Real upload:** the actual upload accepted by the Cloudflare API (dry run only).
- **ISR/revalidation:** no incremental cache was configured (SSR only).

## Changes needed for production on Workers

1. Upgrade Next to ≥16.4.5. Done here (16.5.1) with no regressions.
2. Replace the runtime fs reads with static imports. Done for `catalog.ts`. `candidates.ts` still needs it (or exclude the studio).
3. Move the `after()` AI analysis to a Queue or cron consumer (30 s waitUntil cap).
4. Accept the experimental Node `proxy.ts` support and test Supabase auth cookies on a real deploy.
5. Do not use demo mode on Workers beyond a single-isolate preview (in-memory store).
6. Make the e2e keyboard test wait for rows (for example, `await expect(rows.first()).toBeVisible()` before pressing `j`). This is a test fix, not an app fix.
7. Build once per environment (`BILUXR_ENV` is baked at build time), set secrets with `wrangler secret put`, and add `.dev.vars` and `.open-next` to `.gitignore` (done).

## Verdict

**Works locally with 2 changes:** the Next upgrade and the static-import fix for the research library. On the fixed build, the whole existing e2e suite (136 tests, including server actions) passes on local workerd.

For production, at least 3 more items are needed and are **unverified**: Supabase auth through the experimental Node proxy, moving `after()` work off waitUntil, and the `candidates.ts` and studio handling. Treat this as "works with changes, pending a real-deploy check of the Supabase proxy and AI background work", not as production-proven.
