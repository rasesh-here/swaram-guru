# Project status

Updated: 26 December 2026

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

## Next

Test one complete guided riyaz on mobile or desktop, record the working demo, and push one Day 2 commit after review. Then submit the leaderboard update. Public hosting and final submission remain pending.
