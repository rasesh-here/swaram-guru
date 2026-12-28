# Project status

Updated: 28 December 2026

This fresh hackathon repository presents Swaram Labs as a music workspace, with Swaram Guru as its multilingual riyaz companion for learners who need guidance between lessons. Learn a New Skill track. Existing Swaram Labs remains separate and untouched.

## Current build

- Local pitch detection, Sa calibration, sustained pitch, tap timing, elementary sargam alankar and three-swar palta. The scale drills use visual note cues and equal-tempered references; detailed per-swar feedback and the direction of each correction are computed locally; Bulbul voices the measured facts without an LLM guessing a swar.
- Male and female Sarvam tutor voices in Gujarati, Hindi and English, with six short original preview clips. The learner preference persists and changes the actual Bulbul persona.
- One guided lesson: Guru gives an instruction, learner practises, then Guru automatically reviews the measured attempt while guided mode is enabled.
- Saved current exercise, goal, language, calibrated Sa, two-pass progression and recent practice history; guest practice works without an account.
- Saaras transcribes spoken questions, Sarvam 105B coaches from actual measurements and Bulbul speaks short native-script feedback. Singing remains on the device.
- Portable Hono, Better Auth and PostgreSQL, with local PGlite and verified Neon development connection. Semantic light/dark theme, responsive UI and optional consent-gated GA4.

## Day 2 verification

Real synthetic spoken questions in Gujarati and Hindi were successfully synthesized, transcribed, answered and synthesized again with the three Sarvam APIs. The provider returned an accurate transcript and native-script guidance in both languages. The actual local browser resumed a saved one-pass rhythm lesson, automatically requested spoken feedback after a measured 60.3 BPM attempt, and retained its level and history after reload. The expanded curriculum then advanced the fixture to the alankar. Both the male voice selection and the illuminated note-by-note reference playback were browser-tested. Six live Sarvam previews were generated; synthetic pitch fixtures verify the note scoring. This was a separate synthetic test account, not a real learner result. Human voice quality and actual microphone acceptance still require review.

Migrations 0001 and 0002 add the persisted pass streak, voice preference and expanded exercise IDs. Previously completed three-exercise paths resume at the new sargam lesson; practice records remain intact. Local migration and existing account tests are included. Neon development migration remains pending explicit approval.

## Day 3

- Language choice is visible in the Guru panel. Guests have a direct first-practice action, with account signup clearly separate. Core practice actions, count-in prompts, pitch direction and retry messages are localized in Gujarati, Hindi and English.
- A three-second visual preparation interval precedes microphone measurement and rhythm tapping. Cancelling it releases the mic without scoring; warm-up samples and premature taps do not count.
- Guru's next-step action directs the learner to the correct reference demonstration first; the measured practice starts explicitly. No pitch pointer claims success before a signal is available.
- Added a portable Node production entry point for the built app and same-origin API with a real 404. API reports signup availability; production defaults to closed signup. Cloudflare Worker retains its separate adapter. No cloud service or database was changed.
- Synthetic browser validation: 220.01 Hz Sa with 98% coverage after count-in, cancelled count-in with no result, local reference playback, measured hold, language persistence, mobile no horizontal overflow, and actual timed rhythm taps. These are automated fixtures, not a human singing test or the hackathon stranger test. A distinct local fixture completed a real Gujarati 105B guide and 14.688-second Bulbul playback with calibration and count-in guidance. All 42 automated tests, type checks, Knip and production build passed.

Day 2 was published as ed8a08e and its real Gujarati tutor demo was accepted in Checkpoint 2. The leaderboard showed Building with 126 points on the morning of Dec 27. Day 3's local verification passed before publication.

## Day 4

- Parent Swaram Labs home, mobile navigation and separate Guru, library and studio routes. Rebuilt repertoire (songs, collections, ordered event setlists and notes) as owner-scoped PostgreSQL, with fictional sample library for guests and one editable seed per account. No original Labs production data, credentials or history was accessed or copied. Parent workspace features are inspired by existing pre-hackathon Labs; the new Guru learning flow is the hackathon contribution.
- New studio instruments: local Pitch Lens, synthesized tanpura reference, metronome/tap timing and interactive three-octave reference piano. Sound scheduling, explicit microphone and master stop tested with a synthetic tone.
- Learners explicitly confirm a typed or Saaras-dictated goal, or bring their own saved note into an account-scoped, editable Guru draft. No automatic save or external upload of a draft. Sarvam 105B selects among curriculum-approved steps; a two-pass evidence check is required before it can choose a preceding measured exercise for reinforcement. Bulbul speaks validated native instructions for a selected multi-choice lesson. Saved plan reason, target-bound attempt comparison, and re-entry recap persist.
- New migrations 0003 and 0004 were generated and verified against local embedded PostgreSQL. Fourteen app tables include seven owner-scoped Labs tables. No hosted migration or deployment.
- Verified: all 54 tests, type check, Knip and optimized production build; desktop metadata and mobile route accessibility without overflow. All four repertoire sections tested with CRUD, setlist ordering, persisted reload, linked notes and isolated fresh accounts. Note-to-goal draft rejected a mismatched account and persisted only after explicit confirmation.
- Actual Sarvam verification: original Gujarati test speech was transcribed by Saaras; 105B selected an eligible steady-Sa exercise; Bulbul produced Gujarati spoken instructions. The first real response used the wrong duration (four seconds vs six); deterministic selected-exercise instructions fixed the mismatch and a subsequent real turn correctly voiced six seconds. Synthetic 220 Hz capture measured a valid result and comparison ignored a prior attempt recorded against another reference. This is engineering evidence, not a human learner outcome.
- Production local smoke test: static routes and metadata, true HTTP/API 404, signed-out mobile guest paths, public signup disabled and account-gated voice. The production bundles load individual feature chunks on demand. Public live hosting and final submission are not yet verified.

Browser recording initially encountered a Saaras rejected WebM fixture. On-device conversion to mono 16 kHz PCM WAV resolved the real browser dictation test, preserving explicit confirmation. A local 90-second technical demonstration shows the actual app and synthetic inputs labeled as such. Vercel Node function adapter and origin/rewrite tests are ready. The hosted demo remains unverified. Advanced public sharing, PDF export and billing/admin from earlier Labs are not part of this prototype.