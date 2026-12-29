# Swaram Labs

Swaram Labs is a music workspace with repertoire, rehearsals and practice tools. Swaram Guru is its multilingual learning companion for students who need guidance between lessons.
Learn a New Skill track, Sarvam Year-End Hackathon. The new Swaram Guru learning experience is the hackathon contribution. The workspace design and studio tools build upon the private Swaram Core project. This repository started Dec 25, 2026 and retains its original public URL for the submission.

Live demo: https://swaramlabs.raseshradadiya.com (Vercel Hobby, isolated Neon PostgreSQL). Start directly at https://swaramlabs.raseshradadiya.com/guru. Guests can try local practice and instruments. For judging, create a test account to save progress and use limited Sarvam voice guidance. Use your laptop or wired microphone for the best sustained-note capture.

## Quick start

Node 24 and pnpm. The dev command starts the API and frontend together:

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

Open http://localhost:5180. Hono runs on 127.0.0.1:8787. If a configured
external database is offline or not migrated, use pnpm dev:local to use
embedded PostgreSQL without modifying the external connection setting. Local practice does not
need a key or hosted database. Sign in to save your own repertoire, progress and enable Guru voice. Open /guru for guided riyaz.

## Manual acceptance test

With the API and frontend running:

1. Open /guru from the workspace. Sign up locally with a test account. Choose Gujarati, Hindi or English directly in the Guru panel. Guests can also try the first exercise without signing in.
2. Calibrate Sa by sustaining a comfortable note for four seconds after the three-second count-in. Confirm an actual frequency and coverage, or an honest retry if the signal is weak. Calibration can use a brief, stable section; the sustained-note exercises keep their stricter scoring rules. If the device cuts out, choose and listen to a manual Sa. A chosen reference is not a measured singing result.
3. Choose a female or male Tutor voice and preview it, then select Begin guided riyaz. Listen, then practise. After calibration or each completed attempt, Guru automatically gives the next cue or a correction while guided mode is on. Pause guidance to stop automatic turns.
4. Select Ask aloud, record a short spoken practice question, and choose Stop and ask. Confirm the transcript, response in the selected language, and playable spoken audio. This exercises Saaras, Sarvam 105B and Bulbul in one turn.
5. Get one passing attempt, reload, then confirm the one-of-two streak, current exercise and recent practice history are retained. A second pass advances. Complete the pitch, laya, sargam alankar and three-swar palta foundation, or deliberately restart it to reset the streak. The scale drills use two seconds per swar and equal-tempered reference tones; follow the visual cue and inspect the note-by-note result. Repeat on mobile when possible.

6. Confirm a typed learning goal or dictate it with Saaras; the transcript stays a draft until confirmed. Repeat a comparable valid exercise and review the saved progress and proposed next lesson. The model may only choose eligible reviewed exercises; local measurements gate advancement.
7. Open Songs, Collections, Events and Notes; verify the fictional sample workspace, create a private entry and an ordered setlist, then reload. Open Sound Studio for tanpura, metronome and piano, or PitchLens for measured pitch history and compatible scales. Open a song or setlist and choose Print / save PDF to make a stage sheet locally.

Browser-recorded speech is decoded locally and normalized to mono 16 kHz PCM WAV before Saaras. The live voice step consumes Sarvam credits and requires your server-side key. No singing audio is uploaded. A failed or incomplete live response is not a successful verification.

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
Postgres development engine. The public demo uses the same Hono API on Vercel Node functions with an isolated Neon database. The optional production Node server and Worker both keep public signup disabled unless ALLOW_PUBLIC_SIGN_UP=true is explicitly set. See SERVER.md for the review checklist.

## UI feedback

Agentation is available only in the Vite development build. Click its floating
toolbar to annotate an element, then copy the structured feedback to your coding
agent. Annotations stay in the browser; no external sync is configured.

## Structure
- src/features/guru: practice UI, local pitch/rhythm analysis and curriculum.
- src/features/labs: repertoire and practice instrument modules.
- server/labs: owner-scoped workspace API and PostgreSQL data access.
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

## Features and provenance

- The new Swaram Guru learning flow is the hackathon submission: local measured Sa, sur, laya, alankar and palta, confirmed goals, saved practice progress, native-language teacher-style guidance, evidence-backed retry and bounded lesson planning.
- Saaras: speech transcription of the learner's question or dictated goal. Sarvam 105B: chooses an eligible next step and explains measurements; progression prerequisites stay in the app. Bulbul: Gujarati, Hindi and English verbal instruction with selectable voices. See server/providers/sarvam.ts and server/guru.ts for actual calls and contracts. No GPT/Claude runtime.
- Swaram Labs workspace: songs/lyrics or practice annotations, collections, ordered event setlists and linked notes, plus independent local Pitch Lens, synthesized drone reference, tap tempo/metronome and basic reference piano. Guests browse fictional examples; signed-in users get a fresh private example library and can create, edit or remove entries. No existing personal repertoire or production Supabase data is copied or accessed.
- The workspace features are inspired by the pre-hackathon Swaram Labs application. They have been implemented in this fresh repo on the portable PostgreSQL stack; no claim is made that the earlier Labs product was created during the hackathon. Advanced PDF export, public sharing, billing/admin, original Labs integrations and data migration are outside this prototype.
- The deployed Vercel Node function uses the same Hono API as the portable Node server and optional Worker adapter. Production voice is account-gated, with temporary public test-account signup for judging. All other deployments default to closed signup; per-account and global voice quotas remain enforced.
- The public domain, isolated hosted migrations and account-gated voice path have been verified. Human listening and singing review remains separate from automated fixture tests; technical demonstrations are not real learner outcomes.

Last full build day is Dec 29 IST:
https://www.sarvam.ai/year-end-hackathon/faq.