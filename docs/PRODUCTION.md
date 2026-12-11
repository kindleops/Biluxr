# Production activation runbook

Prepared 2026-12-10; updated 2026-12-11 in Phase VI (accounts that already exist, the hosting
decision, the end of the founder's approval exemption). This is the exact path from no production environment to one that can accept
a first member. It creates no fictional data and moves no real money. Nothing in it has been done
yet: each step needs the founder's own accounts.

`npm run preflight` is the check. Today it reports **5 blockers**, all missing configuration:

| #   | Blocker (preflight line)                                   | Remedy                                                                                               | Where                                               |
| --- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | `BILUXR_ENV must be production — found "unset"`            | Set `BILUXR_ENV=production` for the Production environment only. Preview gets `staging`.             | Vercel → Project → Settings → Environment Variables |
| 2   | `NEXT_PUBLIC_SITE_URL must be the https production origin` | Set it to `https://<domain>`, with no trailing slash, after the domain is attached.                  | Vercel env                                          |
| 3   | `NEXT_PUBLIC_SUPABASE_URL missing`                         | Create the production Supabase project (§2), then copy its URL.                                      | Supabase → Project Settings → API                   |
| 4   | `NEXT_PUBLIC_SUPABASE_ANON_KEY missing`                    | Copy the anon (publishable) key.                                                                     | Same                                                |
| 5   | `SUPABASE_SERVICE_ROLE_KEY missing`                        | Copy the service-role key into **server-only** env. It also powers the shared rate limits (Phase V). | Same; never prefix it with `NEXT_PUBLIC_`           |

The 4 warnings are not blockers, but launch needs two of them:

- `BILUXR_ANALYTICS_SALT`: needed before launch. Generate with `openssl rand -hex 32`.
- Stripe: needed before the first invoice. Use test keys first (§7).
- AI key: optional.
- The `seed.sql` reminder: a standing rule, nothing to fix.

## 1. Accounts the founder opens (and what they cost)

| Account           | Plan                                  | Why this plan                                                                                            | Cost                                    |
| ----------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Supabase          | Pro, one organization                 | Daily backups and no project pausing. The free tier gives neither, so real member data does not go there | $25 a month                             |
| Vercel            | Pro, one seat                         | Hobby is limited to non-commercial use, and Biluxr charges members                                       | $20 a month                             |
| Domain            | Existing registrar, or Vercel Domains | DNS for the site and email authentication                                                                | about $12 a year for a `.com`           |
| Resend            | Free tier (3,000 emails a month)      | Sign-in links and notifications with domain authentication                                               | $0 until volume                         |
| Google Workspace  | Business Starter, one seat            | A business mailbox; outreach is sent from the founder's own mailbox                                      | about $7–8 a month                      |
| Stripe            | Standard account, **test mode**       | Hosted checkout; Biluxr never handles card data                                                          | $0; fees only on live payments          |
| Anthropic Console | Pay as you go                         | Optional AI drafting, capped by the database                                                             | Within the cap ($50 a month by default) |

No other subscription is needed. Sentry, point-in-time recovery, Avinode and CLIA are deferred until
there is a reason for them.

### Accounts that already exist (checked read-only on 2026-12-11)

| Service    | What exists                                                         | Recommendation                                                                                                                                                                                                                                                                                                           |
| ---------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Supabase   | An existing organization on **Pro** (another business), one project | **Staging** can be a new project in this organization now: it holds no member data and costs compute only. **Production** belongs in a separate "Biluxr" organization ($25 a month) owned by the Biluxr entity once it exists, so billing, access and member data are not shared with another business. Founder decides. |
| Vercel     | An existing team with no projects; plan not visible                 | If the team is already on Pro, add the Biluxr project there (no new subscription). If it is on Hobby, upgrade it or create a Biluxr Pro team; Hobby is non-commercial.                                                                                                                                                   |
| Cloudflare | An account with 8 Workers for other projects; plan not visible      | Keep for DNS if the domain lives there. Do not host Biluxr on it yet (§3).                                                                                                                                                                                                                                               |

No account was created, changed or upgraded.

## 2. Production database

1. Create the Supabase organization **"Biluxr"**, separate from any other company, on the Pro plan.
   Region `us-east-1`, the nearest to Miami. Use a strong generated database password and store it
   in the password manager.
2. Link and push the migrations (this applies only the schema):
   ```sh
   supabase link --project-ref <ref>
   supabase db push          # applies supabase/migrations in order: 20 files today
   ```
   **Never** run `supabase/seed.sql` against production; it inserts development reference data.
   Demo fixtures live in `src/lib/demo`. The Supabase code never imports them, and the preflight
   checks that.
3. Authentication (Supabase → Authentication):
   - Site URL `https://<domain>`. Redirect URLs `https://<domain>/auth/callback`, plus the Vercel
     preview pattern for staging only.
   - Email provider: enable custom SMTP with Resend (§5). Turn off sign-ups that do not come from an
     invitation. The app already refuses self sign-up, so this adds a second layer.
   - Minimum password length is not needed: sign-in is by email link.
4. Settings to confirm in SQL after the push (read-only checks):
   ```sql
   select key, value from public.app_settings
    where key in ('agents_enabled','live_payments_authorized','ai_monthly_budget_usd');
   -- expected: agents_enabled false, live payments not authorized, cap as decided
   ```
5. The first administrator: the founder signs in once by email link. Then, in the SQL editor,
   promote the founder's profile to `admin`. This is the only manual role change. Every later staff
   role is granted from `/command/settings`.

## 3. Hosting

**Decision: Vercel Pro now; Cloudflare Workers later only if a real deployment proves it.** Evidence
is in `research/phase6/hosting-research.md` and `research/phase6/opennext-experiment.md`:

- Cloudflare (about $5 a month) was preferred if technically appropriate. A local experiment ran
  the full e2e suite (136 tests) on workerd through OpenNext, but only after upgrading Next (16.3.6
  is outside OpenNext's supported range) and replacing runtime file reads. Three production risks
  are unverified and need a live deploy: Supabase auth through OpenNext's experimental Node proxy,
  the `after()` AI work against the 30-second background limit, and Workers CPU and memory limits.
  The demo store also splits across isolates. Next.js lists Vercel as a verified adapter; OpenNext
  is community-maintained.
- Vercel Pro (about $20 a month) runs the current build unchanged and its staging environment is
  included. The $15 a month difference does not justify migrating working infrastructure on
  unverified evidence.
- The host-neutral fixes from the experiment are merged: research files load through static
  imports, and the racy keyboard test waits for rows.
- Revisit Cloudflare after: Next ≥ 16.4.5, a staging deploy on Workers with Supabase auth tested,
  AI analysis moved off `after()`, and `/studio` excluded from Workers builds.

**Separation.** Production: `BILUXR_ENV=production`, production Supabase, no demo mode. Staging: a
Vercel custom environment (`staging`, one included with Pro) with `BILUXR_ENV=staging` and the
staging Supabase project; it never holds member data. Demo: `BILUXR_DEMO_MODE=true` on preview
builds only, fictional data in memory; production refuses demo mode and `/studio`.

1. Create the Vercel project from `kindleops/biluxr` on the production branch, with framework Next.js.
2. Environment variables. Production gets the real values; Preview gets a separate staging Supabase
   project or no keys at all.

   | Variable                                                    | Production                              | Scope                 |
   | ----------------------------------------------------------- | --------------------------------------- | --------------------- |
   | `BILUXR_ENV`                                                | `production`                            | Production            |
   | `NEXT_PUBLIC_SITE_URL`                                      | `https://<domain>`                      | Production            |
   | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from §2                                 | Production            |
   | `SUPABASE_SERVICE_ROLE_KEY`                                 | from §2                                 | Production, sensitive |
   | `BILUXR_ANALYTICS_SALT`                                     | 64 hex characters                       | Production, sensitive |
   | `STRIPE_SECRET_KEY`                                         | `sk_test_…` until live is authorized    | Production, sensitive |
   | `STRIPE_WEBHOOK_SECRET`                                     | `whsec_…` from §7                       | Production, sensitive |
   | `ANTHROPIC_API_KEY`                                         | optional                                | Production, sensitive |
   | `BILUXR_AI_MODEL`                                           | leave unset (default `claude-opus-5-5`) | —                     |
   | `BILUXR_DEMO_MODE`                                          | **unset**                               | —                     |
   | `BILUXR_AGENT_API`                                          | **unset** until agents are authorized   | —                     |

3. Attach the domain and let Vercel issue the certificate. Static pages bake the environment at
   build time, so redeploy after changing any variable.
4. Run `npm run preflight` with the production variables loaded (`vercel env pull`, then run it).
   It must report 0 blockers before anyone is invited.

## 4. Staff access

- Founder: Supabase owner, Vercel owner, Stripe owner, and the only `admin` in the app.
- A second staff member gets the `concierge` role in the app, with no Supabase, Vercel or Stripe
  dashboard access. **Outreach needs a second person's approval, and since Phase VI nobody is
  exempt, the founder included**: the database refuses approval by the person who drafted or
  imported the message. Before the first message can go, the founder names one trusted person as
  the second reviewer and invites them as staff. Follow-ups need a separate founder authorization.
- Two-factor authentication is on for every dashboard. The founder keeps recovery codes offline.

## 5. Email: business mailbox, sender authentication, transactional notifications

1. Google Workspace on the domain for the founder's mailbox. Outreach batches are sent by a person
   from this mailbox after authorization. The app never sends outreach.
2. Resend: add the domain and publish the DNS records it gives:
   - SPF, the `include:` for Resend, merged with Google's into a single SPF record;
   - DKIM, the CNAME or TXT records Resend shows;
   - DMARC: `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:<founder mailbox>`, moving to `quarantine`
     after two clean weeks.
3. Point Supabase custom SMTP at Resend (`smtp.resend.com`, port 465, user `resend`, the API key as
   the password) with sender `Biluxr <concierge@<domain>>`.
4. Test: send an invitation to the founder's own second address, open the link and sign in. Check
   the message headers for `spf=pass dkim=pass dmarc=pass`.

## 6. Monitoring, backups and recovery

- **Errors:** Vercel runtime logs plus Supabase logs. The founder checks them daily during the
  founding period. Add Sentry only if errors outgrow that.
- **Uptime:** a free external check on `https://<domain>/` and `/api/agent/v1` (GET), alerting the
  founder by email.
- **Backups:** Supabase Pro takes daily backups and keeps 7 days. Point-in-time recovery ($100 a
  month) waits until there are paying members whose same-day changes matter.
- **Restore drill (once, before the first invitation):** restore the latest backup into a scratch
  project, confirm a test invitation row survived, then delete the scratch project. Record the date
  on the Activation Desk (`backups-monitoring`) as evidence.
- **Recovery playbook:** if a deploy breaks, roll back with Vercel "Instant Rollback". If data is
  damaged, stop writes by pausing the project's sign-ins, restore to a new project, repoint the env
  and redeploy. Never edit production data by hand except the one admin promotion in §2.

## 7. Stripe in test mode

1. Create the Stripe account in the operating company's name once it exists.
2. Developers → API keys: copy the **test** secret key to `STRIPE_SECRET_KEY`.
3. Developers → Webhooks: add endpoint `https://<domain>/api/payments/stripe` for
   `checkout.session.completed`, `checkout.session.expired` and `charge.refunded`. Copy the signing
   secret to `STRIPE_WEBHOOK_SECRET`.
4. Issue a test invoice to the founder's own member account from `/command/payments`, pay with
   Stripe's test card, and confirm it shows as **paid · test**. It must never appear in cash
   collected.
5. Live mode is a separate authorization (Activation Desk `payments-live`). The database refuses it
   until the bank account, membership agreement, Seller of Travel position, a test payment and the
   approved offer are recorded.

## 8. AI provider

Optional. Create a Console key restricted to this project and set a matching monthly spend limit in
the Anthropic Console as a second wall. The database cap (`ai_monthly_budget_usd`) is the first:
each call reserves its worst-case cost atomically before it is made.

## What production must never contain

Demo members, demo providers, test bookings or seeded relationships. The production database starts
empty except for the reference rows the migrations create. The first member is a real person who
paid, as confirmed by Stripe.
