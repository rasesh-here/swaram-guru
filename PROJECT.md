# Project status

Updated: 25 December 2026

Swaram Guru is a standalone, multilingual riyaz companion for learners who
need guidance between music lessons. It is the Learn a New Skill hackathon
submission. Development started after kickoff.

Current: local pitch detector, Sa calibration, adaptive foundation exercises,
tap timing, Sarvam voice adapters and local auth/SQL persistence. Modern
instrument-first UI, light/dark theme, public info pages, SEO assets and opt-in
Google Analytics 4 configuration are implemented. Live Sarvam validation and public
deployment remain pending.

New: one-click guided practice and measured-attempt review use the same
quota-controlled voice endpoint. The coach distinguishes the previous measured
exercise from the upcoming one and knows whether Sa has been calibrated.
Later visual polish will draw on Sarvam editorial design, as noted in DESIGN.md.

Developer tooling: Knip scans frontend, API, Worker, scripts and test entries.
Agentation is lazy-loaded in development only for UI feedback. The obsolete
unauthenticated local handler and unused exports were removed.

Local developer experience: pnpm dev starts both services with a database
readiness check. pnpm dev:local explicitly chooses embedded PostgreSQL. Account forms check
API connectivity, validate input and include an accessible password reveal.
The original S-and-tuning-point brand mark is consistent across header, favicon and OG image.

Hosted development database: Neon connectivity and certificate verification
were tested; the initial migration was applied with owner approval and all
seven application tables plus migration bookkeeping were verified. The local
frontend and API started against Neon. No public hosting is configured yet.

Guru-led workflow: guidance comes before practice, reviews attach to the last
measured exercise, and a learner can ask aloud with one explicit stop-and-send
action. Local reference Sa and pulse demonstrations plus native Gujarati/Hindi
practice cues reduce the need to read English. Native Gujarati, Hindi and English voice personas use slower
instructional delivery. Live listening quality requires learner validation.

Day 1 release candidate: the public scaffold is the parent of this snapshot.
The implementation is ready for local acceptance testing; real provider
responses and the public release have not yet been verified. Follow README.md.

Next: once the spoken turn works, push the genuine Day 1 release and submit an
accurate leaderboard update. Refine lesson progression and history, prepare a
secure hosted demo, and submit the final project by Dec 29 evening IST. Do not
claim pre-event Swaram Labs work as new.
