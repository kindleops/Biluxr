# Biluxr hosting research: Cloudflare Workers (OpenNext) vs Vercel Pro

All pages checked 2026-12-10/11. "Not stated" means the official page does not say it.
Repo facts were read locally: `next@16.3.6` is installed, `src/proxy.ts` uses `@supabase/ssr`, `src/app/app/actions.ts` uses `after()` for an AI call, and `src/lib/research/catalog.ts` and `src/lib/brand/candidates.ts` read files with `node:fs` + `process.cwd()` at request time.

## 0. Findings that change the decision

| # | Finding | Source |
|---|---|---|
| A | The latest `@opennextjs/cloudflare` is **1.20.20** (2026-12-04). Its peer range is **`next >=15.5.29 <16 \|\| >=16.4.5`**. Biluxr's Next **16.3.6 is outside that range**, so we must upgrade to ≥16.4.5 first (npm `latest` is 16.5.1). The minimum was raised in 1.20.16. | `npm view @opennextjs/cloudflare peerDependencies`; https://github.com/opennextjs/opennextjs-cloudflare/releases |
| B | Cloudflare now recommends **vinext** (a Vite reimplementation of Next) for new apps, not OpenNext: "Use this guide to maintain an existing OpenNext application. Migrate to vinext when compatibility allows." | https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/ (updated 2026-10-12); https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/ |
| C | Next.js does not list Cloudflare as a verified adapter. Only Vercel and Bun are verified: "Cloudflare and Netlify are working on verified adapters… feature support and compatibility may vary." | https://nextjs.org/docs/app/getting-started/deploying (lastUpdated 2026-08-06); same text in `node_modules/next/dist/docs/01-app/01-getting-started/*deploy*` |
| D | `after()` runs on `ctx.waitUntil`, which Workers caps at **30 s after the response, shared across all waitUntil calls**. A 60 s Anthropic call inside `after()` would be cancelled. On Vercel, waitUntil "shares the function's timeout" (300 s by default). | https://developers.cloudflare.com/workers/runtime-apis/context/ ; https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package |
| E | Runtime `readFileSync(process.cwd()/research/*.json)` relies on a real filesystem. Workers `node:fs` is a memory VFS: only bundled modules appear under read-only `/bundle`, and `/tmp` is per request. Whether OpenNext ships `outputFileTracingIncludes` files into the VFS is **not stated**. Plan to replace these reads with JSON imports or static-asset fetches. | https://developers.cloudflare.com/workers/runtime-apis/nodejs/fs/ |

## 1. OpenNext Cloudflare and Next 16

- **Version support.** opennext.js.org says: "All minor and patch versions of Next.js 16 and the latest minor of Next.js 15 are supported." The npm peer range above is the real gate: ≥16.4.5. Source: https://opennext.js.org/cloudflare
- **Features opennext.js.org lists as supported:** App/Pages Router, Route Handlers, SSG, SSR, Middleware, "Node Middleware (i.e. `proxy.ts` in Next.js 16) – **experimental** support since 1.20.3", Image optimization, PPR, ISR, `after`, Composable Caching (`'use cache'`), Turbopack. Server actions and streaming are not on that page.
- **Cloudflare's OpenNext page** lists Server Actions, response streaming, `next/after`, ISR, image optimization via Cloudflare Images, PPR and `"use cache"` as supported. It lists one unsupported feature: "Node.js middleware introduced in Next.js 15.2 is not yet supported." That conflicts with opennext.js.org, and the Cloudflare page looks older (updated 2026-10-12, while Node proxy support dates from 1.20.3). Treat proxy support as **experimental**.
- **`cacheComponents`.** The 1.20.18 changelog says: "Cache Components (`cacheComponents: true`) are not fully supported on Cloudflare yet." Biluxr does not enable it.
- **Edge runtime** is not supported. OpenNext says to remove `export const runtime = "edge"` and use the Node.js runtime. https://opennext.js.org/cloudflare/get-started
- **Next 16 proxy runtime.** "Proxy defaults to using the Node.js runtime. The `runtime` config option is not available in Proxy files." Platform support for Adapters is "Platform-specific". `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` (Next 16.3.6)
- **Recent Next 16 fixes.** 1.20.14 fixed concurrent-request failures on Next 16. 1.20.19 fixed Node-middleware 500s on requests with a Cookie header, a bug added in 1.20.18. 1.20.20 fixed Server Actions on dynamic routes, broken in 1.20.16–1.20.19. https://github.com/opennextjs/opennextjs-cloudflare/releases
- **Open issues relevant to Biluxr** (GitHub search, 2026-12-11): #1321 intermittent hydration mismatch, about 9% of loads, on Workers only; #1327 segment-prefetch 503s; #1381 SSR per-isolate state growing until exceededCpu; #1483 no backpressure on large streamed bodies (128 MB memory); plus many open `cacheComponents` bugs (#1450, #1518, #1225). https://github.com/opennextjs/opennextjs-cloudflare/issues
- **Caching.** "SSR route will work out of the box without any caching config." ISR needs an incremental cache, with R2 recommended and KV discouraged. `revalidatePath`/`revalidateTag` need a tag cache (D1 or Durable Objects). Time-based revalidation needs a DO queue. https://opennext.js.org/cloudflare/caching

## 2. Workers runtime limits

Source: https://developers.cloudflare.com/workers/platform/limits/ and https://developers.cloudflare.com/workers/platform/pricing/

| Item | Free | Paid ($5/mo minimum per account) |
|---|---|---|
| Requests | 100,000/day | 10M/mo included, then $0.30 per million |
| CPU per HTTP request | 10 ms | default 30 s, max 5 min; 30M CPU-ms/mo included, then $0.02 per million ms |
| Wall clock (HTTP) | "No hard limit… As long as the client remains connected" | same |
| Waiting on fetch | "does **not** count toward CPU time" | same |
| Worker size | 64 MiB uncompressed | 64 MiB uncompressed. "There is no compressed size limit." The old 3 MB/10 MB compressed caps were removed on 2026-09-04 (https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/). opennext.js.org still says 3 MiB/10 MiB, which is out of date. |
| Startup (global scope) | 1 s | 1 s |
| Subrequests per request | 50 | 10,000 (up to 10M) |
| Simultaneous open connections | 6 | 6 |
| Memory per isolate | 128 MB | 128 MB |
| Static asset requests | "free and unlimited" | same |

- **Free plan fit.** The page does not say whether Next SSR fits in 10 ms of CPU, but in practice an SSR + Supabase app needs **Paid**. This is an inference, not a documented rule.
- **A 60 s Anthropic call** inside a request, server action or route handler is fine while the client stays connected, because I/O wait is not CPU. Inside `after()` it is **not** fine (30 s cap, item D).
- **`node:crypto`.** "All node:crypto APIs are fully supported in Workers with the following exceptions": DSA/DH keygen, argon2, randomUUIDv7, ed448/x448, FIPS toggle. So `createHash`, `createHmac` and `timingSafeEqual` are covered. They are not named individually. `nodejs_compat` is on by default for compatibility_date ≥ 2026-08-04. https://developers.cloudflare.com/workers/runtime-apis/nodejs/crypto/

## 3. Images

- **OpenNext.** next/image optimization requires the `IMAGES` binding (`"images": { "binding": "IMAGES" }`), backed by Cloudflare Images. `minimumCacheTTL` and `dangerouslyAllowLocalIP` are unsupported. Only PNG/JPEG/WEBP/AVIF/GIF/SVG are optimized. The page warns: "Image optimization can incur additional costs." A custom `/cdn-cgi/image/` loader is the alternative, and it ignores `remotePatterns`. https://opennext.js.org/cloudflare/howtos/image
- **Price.** Free plan: 5,000 unique transformations/month, after which requests error 9422 with no charge. Paid plan: first 5,000 included, then $0.50 per 1,000 unique transformations; binding usage is billed at the same rate. Whether the binding is available on the Free plan is not stated. https://developers.cloudflare.com/images/pricing/
- **`images.unoptimized: true`.** The OpenNext page does not mention it. This is a standard Next option. It serves originals with no binding and no cost, and it suits Biluxr, where only a few components use next/image and CSP is `img-src 'self' data: blob:`.

## 4. Scheduled jobs

- **Cron Triggers.** Free plan: 5 per account. Paid plan: 1,000 per account. CPU per run: 10 ms on Free; on Paid, 30 s default and 5 min max for intervals under 1 h, 15 min for intervals of 1 h or more. Duration: 15 min. https://developers.cloudflare.com/workers/platform/limits/
- **Pricing.** No separate cron fee is listed; pricing Example 3 bills crons at the normal request and CPU rates. Crons run in UTC. They are configured with `triggers.crons`, can be set per environment, and take up to 15 min to propagate. Preview deployments do not run crons ("Routes and Cron Triggers target production"). https://developers.cloudflare.com/workers/configuration/cron-triggers/ ; https://developers.cloudflare.com/workers/previews/
- **Combining with OpenNext.** Write a custom worker that re-exports `handler.fetch` from `./.open-next/worker.js` and adds `scheduled()`, then set `main` to that file. https://opennext.js.org/cloudflare/howtos/custom-worker
- **Long background work.** Cloudflare recommends Queues for work that outlives the response. https://developers.cloudflare.com/workers/runtime-apis/context/

## 5. Secrets, environments, previews

- **Wrangler environments.** `env.staging` deploys a separate Worker named `<name>-staging`. "Bindings and environment variables are non-inheritable." Secrets are per environment. Deploy with `--env staging` or `CLOUDFLARE_ENV`. https://developers.cloudflare.com/workers/wrangler/environments/ . The OpenNext CLI accepts `--env` and `--config`. https://opennext.js.org/cloudflare/cli
- **Secrets.** `wrangler secret put` (deploys immediately) or `--secrets-file`. Code reads them from `env` or, with nodejs_compat, `process.env`. Never put secrets in `vars`. Local values go in `.dev.vars` or `.env`, including per-environment `.dev.vars.<env>` files. https://developers.cloudflare.com/workers/configuration/secrets/
- **OpenNext env vars.** Build-time vars (`NEXT_PUBLIC_*`, SSG) must be present when the Workers Build runs. Runtime vars go in the dashboard; use `deploy -- --keep-vars` so a deploy does not wipe them. `NEXTJS_ENV` selects which `.env` files load and defaults to production. https://opennext.js.org/cloudflare/howtos/env-vars
- **Previews (GA 2026-09-22).** `npx wrangler preview` creates a per-branch Preview with its own variables, secrets and bindings, configured in a `previews` block. It needs Wrangler ≥ 4.135.0. Preview URLs are public unless protected with Cloudflare Access. Limits: 100 Previews per Worker on Free, 500 on Paid. https://developers.cloudflare.com/workers/previews/
- **Version URLs** (`wrangler versions upload --preview-alias`) use production resources. Cloudflare now points branch testing to Previews instead. https://developers.cloudflare.com/workers/configuration/previews/
- **Workers Builds.** 3,000 build minutes/mo on Free and 6,000 on Paid (then $0.005/min). Builds time out at 20 min and get 8 GB of memory. https://developers.cloudflare.com/workers/ci-cd/builds/limits-and-pricing/
- **Biluxr-specific: build once per environment.** Static pages bake `BILUXR_ENV` at build time (CLAUDE.md), so staging and production each need their own `opennextjs-cloudflare build` with `BILUXR_ENV` set. A runtime `vars` entry alone is not enough.

## 6. Pages + next-on-pages

The repository says: "The `@cloudflare/next-on-pages` package is deprecated and this repository is archived" (archived 2026-10-01). It recommends vinext. https://github.com/cloudflare/next-on-pages . Cloudflare's Pages Next.js guide now points full-stack apps to vinext on Workers. https://developers.cloudflare.com/pages/framework-guides/nextjs/

## 7. Vercel

- **Hobby commercial use.** Terms §4: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." https://vercel.com/legal/terms (updated 2026-10-19). The Fair Use Guidelines page (updated 2026-11-12) renders its "Never fair use" list empty in the static/markdown output, so I could not quote it. A company that charges members is commercial, so it needs Pro. https://vercel.com/docs/limits/fair-use-guidelines
- **Pro price.** "$20/month Pro platform fee – 1 deploying team seat included – $20/month in usage credit". Extra deploying seats are $20/month each, and Viewer seats are free. Flat Rate CDN includes "1 million CDN requests and 1 TB of data transfer each month". The pricing page says "10M" CDN requests, so the two official pages disagree. Spend-management notifications default to $200. https://vercel.com/docs/plans/pro-plan (updated 2026-09-15); https://vercel.com/pricing
- **On-demand rates.** Invocations $0.60 per million, Active CPU from $0.128/h, provisioned memory from $0.0106/GB-h, image transformations $0.05 per 1K. I/O wait does not count as Active CPU. https://vercel.com/docs/limits/fair-use-guidelines ; https://vercel.com/docs/functions/limitations
- **Function duration.** Hobby: 300 s default and maximum. Pro: 300 s default, 800 s maximum, 1,800 s in beta. Memory: 2 GB default, 4 GB maximum on Pro. https://vercel.com/docs/functions/limitations (updated 2026-08-24)
- **Crons.** Pro: 100 per project, once per minute minimum, per-minute precision. Hobby: daily only. "Cron Jobs are a legacy feature and will be migrated to Schedules." https://vercel.com/docs/cron-jobs/usage-and-pricing
- **Staging.** Pro includes 1 custom environment per project (for example `staging`) with branch tracking, its own domain and its own variables. More cost $50/mo per pack of five. https://vercel.com/docs/deployments/environments
- **Next 16 caveats.** None stated. Vercel is a verified adapter. The Vercel Next.js page notes PPR is now part of `cacheComponents`. https://vercel.com/docs/frameworks/full-stack/nextjs (updated 2026-11-14)

## 8. Monthly cost estimate (<100k requests/month, hosting only)

Supabase, Anthropic and Stripe fees are excluded, and taxes are extra on both.

| Plan | Fixed | Usage at <100k req | Estimate |
|---|---|---|---|
| Cloudflare Workers Paid | $5 minimum | 10M requests and 30M CPU-ms included; static assets free; Images: first 5,000 transformations included; R2 within free allowance (10 GB-mo, 1M Class A, 10M Class B, listed in the Free column); builds within 6,000 min | **≈ $5/mo** |
| Vercel Pro, 1 seat | $20 platform fee | $20 credit covers usage from the first unit; 1M CDN requests / 1 TB included | **≈ $20/mo** |

## 9. Supabase and Stripe on Workers

- **@supabase/ssr + OpenNext.** No official Supabase, OpenNext or Cloudflare page covers this combination. GitHub has no open Supabase-specific issue. The related risk is the Node proxy itself: it is experimental, and 1.20.18 shipped a Cookie-header 500 regression that 1.20.19 fixed. Supabase docs also say to apply the `Cache-Control`/`Expires`/`Pragma` headers that `setAll` passes in, so CDNs do not cache auth responses. Biluxr's `setAll` ignores that headers argument today. https://supabase.com/docs/guides/auth/server-side/creating-a-client . OpenNext troubleshooting says to create DB clients per request, never globally. https://opennext.js.org/cloudflare/troubleshooting
- **Stripe raw body.** In a Route Handler, read `await request.text()` exactly once, then HMAC it with `node:crypto` (supported, section 2). Stripe requires the exact raw body. https://docs.stripe.com/webhooks/signature . Stripe's SDK `constructEvent` (sync) is reported not to work on Workers; `constructEventAsync` with a SubtleCrypto provider does. That report comes from community sources, not an official Cloudflare page. Biluxr's own HMAC avoids the problem.

## 10. Recommendation

**Use Vercel Pro (1 seat, ≈ $20/mo) now.** Revisit Cloudflare only after the blockers below are fixed.

Why:
- Vercel is a verified Next adapter. On Cloudflare, Node `proxy.ts` is experimental.
- `after()` plus a 60 s AI call works within 300 s on Vercel but breaks at Workers' 30 s waitUntil cap.
- Runtime `fs` reads work on Vercel's Node functions.
- Vercel gives a custom `staging` environment and per-minute crons.
- Commercial use is allowed on Pro.

Vercel risks: usage overage beyond the $20 credit (set a spend limit), single-region functions by default (iad1), and Hobby cannot be used.

Cloudflare (≈ $5/mo) is viable only after we:
1. Upgrade Next to ≥16.4.5.
2. Move the `after()` AI analysis to a Queue or cron consumer.
3. Replace the `fs` reads with imports or static assets.
4. Accept experimental proxy support and the open Next 16 issues (#1321, #1327, #1381).
5. Note that Cloudflare itself steers new apps to vinext, which is beta and under active development.

### Minimal OpenNext Cloudflare file set (as documented 2026-12-11)

Sources: https://opennext.js.org/cloudflare/get-started , https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/ , https://opennext.js.org/cloudflare/howtos/custom-worker

Dev dependencies: `@opennextjs/cloudflare@^1.20.20` and `wrangler@^4.148.0` (from its peer range; Previews need ≥4.135). Get-started states Wrangler ≥3.99.0 as the absolute minimum. Remove any `runtime = "edge"`.

`wrangler.jsonc`
```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "biluxr",
  "main": "./custom-worker.ts",            // ".open-next/worker.js" if no cron
  "compatibility_date": "2026-12-10",      // must be >= 2024-09-23
  "compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
  "assets": { "directory": ".open-next/assets", "binding": "ASSETS" },
  "services": [{ "binding": "WORKER_SELF_REFERENCE", "service": "biluxr" }],
  "r2_buckets": [{ "binding": "NEXT_INC_CACHE_R2_BUCKET", "bucket_name": "biluxr-cache" }],
  // "images": { "binding": "IMAGES" },    // omit if images.unoptimized = true
  "observability": { "enabled": true },
  "upload_source_maps": true,
  "vars": { "BILUXR_ENV": "production" },
  "triggers": { "crons": ["*/15 * * * *"] },
  "env": {
    "staging": {                            // deploys as Worker "biluxr-staging"
      "vars": { "BILUXR_ENV": "staging" },
      "services": [{ "binding": "WORKER_SELF_REFERENCE", "service": "biluxr-staging" }],
      "r2_buckets": [{ "binding": "NEXT_INC_CACHE_R2_BUCKET", "bucket_name": "biluxr-cache-staging" }],
      "triggers": { "crons": ["*/15 * * * *"] }
    }
  }
}
```

`open-next.config.ts`
```ts
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
export default defineCloudflareConfig({ incrementalCache: r2IncrementalCache });
```

`custom-worker.ts`
```ts
// @ts-ignore generated at build time
import { default as handler } from "./.open-next/worker.js";
export default {
  fetch: handler.fetch,
  async scheduled(controller, env, ctx) { /* expire AI reservations, reminders */ },
} satisfies ExportedHandler<CloudflareEnv>;
```

`next.config.ts` (append)
```ts
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
```

`package.json` scripts
```json
"preview": "opennextjs-cloudflare build && opennextjs-cloudflare preview",
"deploy": "BILUXR_ENV=production opennextjs-cloudflare build && opennextjs-cloudflare deploy",
"deploy:staging": "BILUXR_ENV=staging opennextjs-cloudflare build --env=staging && opennextjs-cloudflare deploy --env=staging",
"upload": "opennextjs-cloudflare build && opennextjs-cloudflare upload",
"cf-typegen": "wrangler types --env-interface CloudflareEnv cloudflare-env.d.ts"
```

Other files:
- `.dev.vars` containing `NEXTJS_ENV=development`.
- `public/_headers` with a `/_next/static/*` immutable Cache-Control rule.
- `.open-next` added to `.gitignore`.
- Secrets set with `wrangler secret put KEY` and `wrangler secret put KEY --env staging`.

Note: if `revalidatePath` must invalidate cached ISR data, also add a D1 or DO tag cache. https://opennext.js.org/cloudflare/caching
