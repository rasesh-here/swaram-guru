# Deployment server

## Current verified configuration
Local development remains the only running environment. pnpm dev starts both services and closes them together. Vite binds 127.0.0.1:5180 and proxies /api to Hono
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

The static/API routing has a local test. No live host, DNS, hosted DB upgrade,
or production TLS/auth/load verification has occurred.
