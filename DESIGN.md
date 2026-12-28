# Design system

## Art direction
An instrument studio rather than a template dashboard. The primary interaction is
a single meaningful practice exercise. A measured radial dial is the visual
signature. Every number or indicator reflects actual application state.
No decorative grids, gradient text, generic pill clouds, or fake statistics.

## Tokens
Source of truth: src/theme.css. Semantic color tokens cover page, surface, ink,
quiet text, borders, primary action, accent, errors, focus, stage and stage
controls. Light and dark modes share the same token names. Do not set literal
colors in JSX. Change the theme stylesheet instead.
Manrope Variable is the compact body/UI and display face
for the instrument and lesson. Gujarati and Devanagari use self-hosted Noto
fonts. No cursive typography.
Spacing: 8-unit rhythm with 4-unit refinements. Buttons have 44px minimum height.
Use one primary action, restrained 120-180ms transitions, and reduced-motion
support. Use native inputs and Radix primitives for complex focus behavior.

## Layout
Header, focus stage, lesson path, structured feedback, and voice coach.
The CTA is visible above the fold. On small screens a sticky action appears
only when the stage action is outside the viewport. Never obscure controls.
Expand preferences only when useful. Keep language options readable in
their native scripts. Show loading, permission, empty, retry and error states.

## Review references
- Impeccable: distinguish product states from ornamental UI; avoid template looks.
- Taste Skill: coherent art direction and verify actual rendered pages.
- Vercel Web Interface Guidelines: semantic controls and responsive a11y.
- Make Interfaces Feel Better: optical alignment, restrained feedback.
- UI/UX Pro Max and Baseline UI: consistent tokens, focus, spacing and affordances.
- Radix UI: unstyled accessible dialogs. Lucide provides consistent icons.
No third-party template code was copied into the interface.

## Later visual polish
Reference: https://www.sarvam.ai/ and the owner-provided homepage screenshot.
Use the confident editorial hierarchy, generous whitespace, restrained color
washes and a real interactive product preview as inspiration. Keep our own
practice-first, instrument-studio identity: Core white and charcoal with warm amber accents,
not Sarvam branding, colors, or assets. Defer the landing-page polish until
the full measured practice and spoken guidance loop works.

## Swar practice and tutor voice
Use the existing stage tokens for the note lane, with the active swar highlighted and matched, high, low, unsteady or no-signal text in results. The voice preference uses a compact segmented choice and an explicit preview button; avoid automatically playing a preview when switching voices.

First-lesson interaction: keep language access visible in the Guru panel.
Offer a clear direct guest action and separate account guidance. Localize the
main practice actions and correction text, lead with the example before asking
the learner to sing or tap, and provide a visible three-second preparation interval.
Avoid showing a positive pitch state when there is no reliable signal.

## Parent workspace
Swaram Labs is the product shell and follows the existing private Swaram Core layout. The desktop workspace uses a 256px sidebar (All Songs, Collections, Events & Flow, Notes, Swaram Guru, Sound Studio, PitchLens), with an accessible drawer on smaller screens and a compact page header. The public landing page has a truthful learning-path preview and direct links to the repertoire and tools. The library has one section navigation, meaningful empty/loading/error states and an owner-scoped detail pane. Keep the same semantic tokens across the workspace, and avoid invented statistics or faux activity. Guest starter records are clearly marked as fictional. The mobile CTA appears only while the main action is out of view.
