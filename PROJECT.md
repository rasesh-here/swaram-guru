# Project status

Updated: 27 December 2026

Swaram Guru is a standalone multilingual riyaz companion for learners who need guidance between music lessons. Learn a New Skill track, Sarvam Year-End Hackathon. The fresh repo began after kickoff; existing Swaram Labs remains separate.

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

## Next

Review real singing and voice quality, then run a first-time learner test with consented recording. Review the local production adapter and approve hosting and Neon migrations before deployment. Final submission remains pending.
