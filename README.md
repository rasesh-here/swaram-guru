# Swaram Guru

A multilingual practice companion for learners who need guidance between music lessons.
Learn a New Skill track, Sarvam Year-End Hackathon. Fresh repo started Dec 25, 2026.

## Quick start

Node 24 and pnpm. The dev command starts the API and frontend together:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Open http://localhost:5180. Hono runs on 127.0.0.1:8787. If a configured
external database is offline or not migrated, use pnpm dev:local to use
embedded PostgreSQL without modifying the external connection setting. Local practice does not
need a key or hosted database. Sign in to save progress and enable Guru voice.

## Manual acceptance test

With the API and frontend running:

1. Sign up locally with a test account. Choose Gujarati, Hindi or English directly in the Guru panel. Guests can also try the first exercise without signing in.
2. Calibrate Sa by sustaining a comfortable note for four seconds after the three-second count-in. Confirm an actual frequency and coverage, or an honest retry if the signal is weak.
3. Choose a female or male Tutor voice and preview it, then select Begin guided riyaz. Listen, then practise. After calibration or each completed attempt, Guru automatically gives the next cue or a correction while guided mode is on. Pause guidance to stop automatic turns.
4. Select Ask aloud, record a short spoken practice question, and choose Stop and ask. Confirm the transcript, response in the selected language, and playable spoken audio. This exercises Saaras, Sarvam 105B and Bulbul in one turn.
5. Get one passing attempt, reload, then confirm the one-of-two streak, current exercise and recent practice history are retained. A second pass advances. Complete the pitch, laya, sargam alankar and three-swar palta foundation, or deliberately restart it to reset the streak. The scale drills use two seconds per swar and equal-tempered reference tones; follow the visual cue and inspect the note-by-note result. Repeat on mobile when possible.

The live voice step consumes Sarvam credits and requires your server-side key. No singing audio is uploaded. A failed or incomplete live response is not a successful verification.

Before pushing: run pnpm check, pnpm test and pnpm build. Commit only project code, never .env.local or the local database.

## Developer commands

| Command | Purpose |
| --- | --- |
| pnpm dev | Vite frontend and API together, using configured PostgreSQL if present |
| pnpm dev:local | Both services with embedded PostgreSQL, ignoring DATABASE_URL for this run |
| pnpm dev:web | Vite only, if the API already runs separately |
| pnpm dev:api | Hono local API and embedded PostgreSQL |
| pnpm test | All deterministic, adapter and database tests |
| pnpm check | Source conventions and TypeScript validation |
| pnpm knip or npx knip | Unused files, dependencies and exports |
| pnpm build | Typecheck, static build, per-page SEO and sitemap |
| pnpm preview | Preview built static frontend |
| pnpm start | Serve the built frontend and authenticated API on one origin using PostgreSQL |
| pnpm db:generate | Generate portable SQL migration |
| pnpm db:migrate | Apply migrations to explicit DATABASE_URL |

Copy .env.example to .env.local and set SARVAM_API_KEY privately for real voice
calls. Do not commit it or place it in VITE_ variables. Restart the API after
changing settings. DATABASE_URL is optional locally; PGlite is the embedded
Postgres development engine. Cloud hosting is not yet provisioned. The optional production Node server and Worker both keep public signup disabled unless ALLOW_PUBLIC_SIGN_UP=true is explicitly set. See SERVER.md for the review checklist.

## UI feedback

Agentation is available only in the Vite development build. Click its floating
toolbar to annotate an element, then copy the structured feedback to your coding
agent. Annotations stay in the browser; no external sync is configured.

## Structure
- src/features/guru: practice UI, local pitch/rhythm analysis and curriculum.
- src/theme.css and src/styles.css: semantic tokens and custom component styles.
- server: Hono, Better Auth, PostgreSQL repository and Sarvam adapters.
- drizzle: portable SQL migrations.
- tests: local and mock-provider tests.
- scripts: release metadata and source checks.
- public: lightweight brand assets, favicon and SEO defaults.

## Documents
PROJECT.md is the living summary; AGENTS.md preserves context and constraints.
DESIGN.md is the theme and UI reference. SERVER.md covers local and proposed
deploy configuration.

## Features
Local calibration, real pitch and rhythm metrics, adaptive practice, account
progress sync, voice questions with Saaras/105B/Bulbul, actual usage quotas,
responsive light/dark UI and consent-gated optional Google Analytics (GA4).
The optional hosted PostgreSQL schema and development startup have been verified.
Gujarati and Hindi synthetic spoken questions completed real Bulbul, Saaras, 105B and Bulbul calls on Dec 26. Human microphone and listening-quality review, public deployment and final submission remain pending. Day 2 adds two tested incremental profile/curriculum migrations; see SERVER.md. Last full build day is Dec 29 IST:
https://www.sarvam.ai/year-end-hackathon/faq.
