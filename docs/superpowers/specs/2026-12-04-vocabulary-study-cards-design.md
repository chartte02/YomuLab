# Vocabulary Study Cards Design

## Goal

Extend the existing vocabulary list into a Japanese study-card workspace. A user can inspect richer entry data, reveal an answer, hear a browser pronunciation, and import/export the added fields without losing the current CRUD flow.

## Scope

This phase adds:

- `pitchAccent`, `commonUsage`, `exampleTranslation`, and `audioUrl` entry fields.
- TSV/CSV aliases for the new fields.
- A card-based browse view with search and status filtering.
- A study view that hides answer details until the user reveals them.
- `Again`, `Hard`, `Good`, and `Easy` controls that persist the existing vocabulary status only.
- Browser `speechSynthesis` pronunciation when no audio URL is available.

This phase does not implement interval scheduling, review logs, FSRS/SM-2 calculations, `.apkg` parsing, or AnkiConnect card synchronization. Those features will consume the interfaces created here in a later phase.

## Architecture

Prisma remains the source of truth for user-owned vocabulary entries. The API returns the richer entry shape and the existing ownership checks remain unchanged. The list page is split into focused client components: a browse card, a study card, and the existing import/export controls. The study rating action maps to the current `new`, `learning`, and `mastered` statuses until a dedicated review scheduler is added.

## Data Contract

`VocabularyEntry` adds nullable string fields:

- `pitchAccent`
- `commonUsage`
- `exampleTranslation`
- `audioUrl`

Tabular files accept `pitch_accent`, `common_usage`, `example_translation`, and `audio_url`, plus the existing fields. Export preserves a stable header order and quotes every field.

## Acceptance Criteria

- Existing list CRUD, import, export, and ownership tests remain green.
- A card displays expression, reading, meaning, part of speech, usage, example, translation, pitch accent, note, and status when present.
- Study mode initially shows only the prompt and reveals answer content after an explicit action.
- Rating controls update the entry status and give visible feedback.
- Missing optional fields render as deliberate empty states rather than fabricated data.
- `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build` pass.
