# AGENTS.md

## Working context
Swaram Guru is a fresh Sarvam Year-End Hackathon repository, now presenting
Swaram Labs as the parent music workspace and Guru as its learning module. Primary track: Learn a New Skill. Kickoff Dec 25 00:00 IST.
Deadline Dec 30 00:00 IST, so Dec 29 is the last full build day.
The goal is an ongoing, language-accessible practice companion based on
measured pitch and rhythm, not a generic chatbot or music generator.

Keep hackathon roadmaps and the Feature 0 specification outside this repo.
On the development computer, read the sibling sarwam Hackathon folder first.
Use its current execution plan and Feature 0 acceptance criteria to prioritize
implementation; do not copy the roadmap into the repository.

Read PROJECT.md for current status, DESIGN.md for the UI system, README.md for
commands, SERVER.md for deployment. Update PROJECT.md after each meaningful
milestone. Keep this file current as architecture or constraints change.

## Engineering
- Minimal, readable TypeScript, small modules, no unnecessary abstractions.
- No handwritten source file above 1000 lines. Generated package lockfiles,
  migration snapshots and asset data are exceptions; never split generated
  files merely to satisfy a line limit.
- No emojis, em dashes, decorative AI badges, background grids or generated
  generic marketing copy in code, UI or project documentation.
- Use current stable packages, pinned in package.json and lockfile.
- React, Vite, Tailwind v4, Hono, Drizzle/PostgreSQL, Better Auth.
- Keep platform integrations behind adapters, no hosted DB/auth lock-in.
- Run Knip before releasing. Keep Agentation dev-only; no annotation sync.
- Use theme tokens from src/theme.css, not literal UI colors. No cursive fonts.
- Prefer accessible components, native forms, explicit loading/error states,
  Radix modals for dialog interactions and responsive layout.
- No JavaScript alert, confirm or prompt. Browser/OS microphone permission
  is unavoidable and must be requested only after a learner initiates capture.
- Each page needs a descriptive title and metadata. Preserve sitemap, robots,
  favicon and OG card generation. Images require meaningful alt text or
  accessible decorative treatment. Compress raster assets.
- Analytics uses optional GA4 configuration, production only, and explicit user consent.
  Do not track identities, voice, practice metrics or questions.

## Music and AI
- Voice practice stays on device. Saaras transcribes only learner-submitted
  spoken questions. 105B uses real measurement evidence and allowed curriculum.
  Bulbul speaks concise verbal guidance. No generated songs, protected music
  or synthesized teacher imitation.
- Never fabricate accuracy metrics or bypass confidence gates.
- Authenticated server verifies account; durable per-user and global call caps.
- Secrets only in ignored environment files or server secret bindings.
- One explicit guided-mode start authorizes automatic verbal corrections for completed practice attempts in that session. Never start recording or speaking without a user action; preserve manual practice when voice fails. The two-pass exercise streak persists in PostgreSQL and local storage.
- Tests use synthetic numeric fixtures and mock API responses. Clearly
  distinguish mock tests, local integration and real provider tests.

## Delivery
- Real local commits with accurate dates; no artificial streaks.
- Do not expose private history, credentials or reuse old Swaram code without
  clear rules and user approval.
- Before finishing run tests, typecheck and production build. Inspect the
  actual browser entry point at desktop and mobile when available.
- Do not apply hosted migrations, public push, provision paid services or
  deploy without the owner's authorization. The existing Swaram Labs main branch and remote
  remain separate and untouched; the exploratory local branch is preserved.

- Swaram's male/female tutor choice selects a real Bulbul persona for each supported language. The six preview clips contain only original spoken practice greetings. The visual sargam and palta drills use equal-tempered isolated reference notes; local, measured swar errors determine the correction direction, not an LLM guess. Never claim raga-specific tuning or mastery.

Obtain approval before publishing daily work or deploying. The preparation
count-in and live pitch labels must never claim measured results before capture;
test cancellation, the complete attempt and guest/auth entry points.

## Labs workspace
- Treat the original sibling private project (Swaram Core, previously Swaram Labs) as read-only. Its existing checkout path is preserved until an explicitly coordinated rename; this public hackathon product is named Swaram Labs and includes Swaram Guru. Never fetch, copy or migrate that project's real Supabase data, private songs, collections, events, notes or credentials. Use the fictional sample workspace and portable owner-scoped PostgreSQL tables in this project.
- The workspace library is read-only for guests; signed-in accounts receive their own editable seed once, with associations scoped by owner. Report overlap with pre-hackathon Labs work honestly.
- Keep Guru the core hackathon demonstration. Verify a cold signed-out mobile entry, library privacy, and an authenticated teaching loop; the live link alone is not proof that the judge can access Guru voice.
