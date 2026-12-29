# Deployment server

## Current verified configuration
The public demo runs on Vercel Hobby with a separate Neon PostgreSQL database. Local development uses the same API. pnpm dev starts both services and closes them together. Vite binds 127.0.0.1:5180 and proxies /api to Hono
127.0.0.1:8787. Without DATABASE_URL, the API uses an ignored embedded PGlite
database and applies committed SQL migrations locally. No Docker needed.
With DATABASE_URL it uses ordinary node-postgres and Drizzle. Startup checks
that the external connection and expected tables are available without altering
records. pnpm dev:local explicitly chooses the local database instead. Remote migrations
are never implicit. Node 24 and pnpm are required. See README.md.

A Neon development database was migrated and verified on December 25, 2026
using certificate and hostname verification (sslmode=verify-full). The seven
application tables and Drizzle migration metadata are present. Day 2 adds the passing_attempts column in drizzle/0001_practice_streak.sql and tutor voice plus expanded exercise choices in drizzle/0002_tutor_and_swar_patterns.sql. Local PGlite and upgrade tests cover both; Neon has not yet received either migration. Run pnpm dev:local for review, or explicitly apply pnpm db:migrate to the verified development database before pnpm dev. Keep database
credentials out of the repository. Public deployment remains separate.

## Proposed zero-cost hosting
- Cloudflare Workers with built dist assets for same-origin frontend and API,
  or Cloudflare Pages behind an equivalent same-origin routing arrangement.
- Neon free PostgreSQL, connected through Hyperdrive when using Workers.
- Better Auth uses the app-owned database. Production defaults to no public signup. Only explicitly enable ALLOW_PUBLIC_SIGN_UP=true for approved and monitored demo onboarding; the global Sarvam cap remains in force.
- Resend can be added later behind an email adapter. No email service installed.
- Google Analytics 4 is optional, consent-gated and disabled in Vite development.

The Worker adapter is in server/worker.ts. The actual cloud bindings, origin,
production database deployment bindings and public DNS are not configured or tested yet. Verify runtime
limits (including password hashing and database queries) before declaring
a free-tier public deployment. If necessary use a free Node-compatible host
for the demo or a self-hosted Node server, leaving application logic unchanged.

## Environment
Local: .env.local is ignored. See .env.example.
Server secrets: DATABASE_URL or Hyperdrive binding, BETTER_AUTH_SECRET,
SARVAM_API_KEY. APP_ORIGIN must match the actual HTTPS origin in production.
Public build variables: PUBLIC_SITE_URL (HTTPS origin), optional
VITE_GA_MEASUREMENT_ID (G-... from the GA4 web data stream). Never use VITE_ for secrets.
The Google tag loads only in production after explicit consent. Disable enhanced
measurement, Google Signals, advertising personalization, and unwanted connected
destinations in the GA4 property; the app reports sanitized page views only.
Verify the opted-in production build with Google Tag Assistant or DebugView, and
confirm no Google tag request before consent or after choosing Necessary only.
Generate SQL with pnpm db:generate; apply explicitly with pnpm db:migrate
only after verifying the target database and obtaining approval.

## Release checklist
- Verify secrets excluded, database access scoped, cookies secure, quotas active.
- Confirm Sarvam credits and three actual calls without paid fallback.
- Review privacy/terms prototype text and configure analytics only if approved.
- Build with real PUBLIC_SITE_URL; generated sitemap/canonicals use that origin.
- Serve generated privacy, terms, thanks, and custom 404 routes.
- Test mobile and desktop entry points; validate sign-in and account isolation.
- Publish only the fresh repo after explicit approval; never push old history.

## Portable Node deployment (prepared locally, not deployed)

Build with the real HTTPS PUBLIC_SITE_URL and use pnpm start from the repo root.
Set DATABASE_URL, BETTER_AUTH_SECRET and APP_ORIGIN (exact HTTPS origin without
a trailing slash), SARVAM_API_KEY, and optional PORT (default 8787).
HOST defaults to 127.0.0.1 for a trusted reverse proxy; use 0.0.0.0 only when
the hosting platform provides the TLS proxy. Apply verified SQL migrations
explicitly before startup. No migration runs automatically. The server serves
static assets, privacy/terms pages, real HTTP 404 and the API on one origin.
Set ALLOW_PUBLIC_SIGN_UP=true only after explicitly approving the demo's
onboarding and abuse controls. Keep the global 30 turns/day and per-user 10
turns/day limit unless intentionally changing the credit budget. Guest practice
works with signup disabled; actual Sarvam guidance needs an account.

The standalone Node adapter has a local test. No standalone Node host, DNS, hosted DB upgrade,
or production TLS/auth/load verification has occurred.

## Workspace and adaptive plan migrations

0003_adaptive_plan adds a plan reason and an attempt's target Sa. 0004_labs_workspace adds seven portable owner-scoped workspace tables for songs, collections, their ordered associations, events, event setlists and notes. The migration is generated and verified against a fresh local embedded PostgreSQL database. Startup verifies the expected schema; never auto-migrate a hosted database. Day 2 through Day 4 migrations are applied to the isolated demo database only; the existing Neon development database remains unchanged. The Labs API shares Better Auth with Guru. Each account receives a one-time fictional sample workspace; no existing Labs/Supabase data, external credentials or personal entries are imported.

Before demo deployment, verify a cold signed-out mobile browser. Guest repertoire and instruments work without an account; full real voice requires sign-in. Keep signup off by default and use an explicitly approved demo access path (or an accessible recording of the real voice, measured retry and next lesson). Never publish working credentials or disable API quotas for judging.

## Vercel deployment

The Vite build statically generates named pages. Vercel's Node.js function in api/index.ts uses the same Hono API, Better Auth, PostgreSQL and Sarvam adapters as the standalone Node server. vercel.json maps /api routes into this function; the original routes are validated and reconstructed without exposing secrets. The adapter accepts only the explicit HTTPS APP_ORIGIN and Vercel-assigned production/deployment origins, and uses a small instance-local PostgreSQL pool. API routes retain no-store headers and the existing request/voice quota checks.

Deploy the public repository on a free personal Hobby project for the non-commercial hackathon. Use a fresh demo database and dedicated login, not the existing development or Swaram Labs database. Configure DATABASE_URL, BETTER_AUTH_SECRET and SARVAM_API_KEY as server-only environment secrets, APP_ORIGIN and PUBLIC_SITE_URL for the selected HTTPS domain, and ALLOW_PUBLIC_SIGN_UP only if explicitly authorized. Do not put credentials in git, client build variables or the demo recording. Validate the default Vercel URL first, then add the desired subdomain using the exact CNAME Vercel supplies; leave the apex and other DNS records unchanged. Deployed on Dec 28 from cf4c513 on Vercel Hobby (swaram-guru, main). The canonical app is https://swaramlabs.raseshradadiya.com; https://swaram-guru.vercel.app redirects to the canonical domain (HTTP 307), preserving one authentication origin. Cloudflare DNS-only CNAME points to the exact Vercel target. TLS is issued and API status, mobile signin, separate seeded workspace, confirmed goal persistence and logout passed. Signup temporarily enabled for judging with 10 per-account and 30 global daily Guru turns. The dedicated Neon database swaram_guru_demo and role swaram_guru_demo_app are isolated from the original development database; all five migrations were applied and 14 tables verified. Original Swaram Labs/Supabase is unchanged. Real Gujarati coaching and Bulbul playback passed on the canonical production domain. Review signup after judging.
