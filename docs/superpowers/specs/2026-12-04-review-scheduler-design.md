# Review Scheduler Design

## Goal

Turn YomuLab's study-card prototype into a complete local-first review workflow with persistent FSRS scheduling, review history, daily limits, suspend/reset controls, and optional AnkiConnect note creation.

## Scope

This phase adds:

- Persistent review state for every vocabulary entry.
- Review logs containing rating, state transition, interval, stability, difficulty, and timestamps.
- FSRS scheduling through `ts-fsrs@5.2.0`, selected because this repository runs Node 22.
- Per-list settings for desired retention, maximum interval, learning steps, relearning steps, daily new limit, and daily review limit.
- Due-card API with new-card and review-card limits.
- Review API for `Again`, `Hard`, `Good`, and `Easy`.
- Suspend and reset controls.
- Study UI backed by the review API rather than local status-only updates.
- Optional AnkiConnect note creation using the current entry fields.

`.apkg` parsing, full Anki collection synchronization, custom card templates, and media synchronization remain separate follow-up work. TSV import/export remains the portable interchange path.

## Data Model

`ReviewState` is one-to-one with `VocabularyEntry` and stores the serializable FSRS `Card` fields plus `dueAt` and `suspended`. `ReviewLog` belongs to an entry and records each answer. `VocabularyList` owns review settings so each list acts as a local deck.

Existing `VocabularyEntry.status` remains a display summary for compatibility. It is updated from the scheduler state, but it is no longer the source of scheduling truth.

## API

- `GET /api/review?listId=...` returns the next due/new card and counts.
- `POST /api/review` accepts `{ listId, entryId, rating }`, applies FSRS, persists state and log, and returns the next interval.
- `POST /api/review/control` accepts `{ entryId, action: "suspend" | "reset" }`.
- `PATCH /api/review/settings` updates owned list limits and FSRS options.
- `POST /api/integrations/anki/notes` optionally creates an Anki note; unavailable Anki never breaks local review.

## Acceptance Criteria

- A new entry appears as a new card and is limited by the configured daily new limit.
- Due cards are returned before future cards.
- Each rating produces a persisted state transition and a non-negative next interval.
- Review logs survive page reload and can drive daily counts.
- Suspend removes a card from the due queue; reset returns it to a new card.
- User A cannot read or mutate User B's review state, logs, or settings.
- AnkiConnect failure returns a clear error while local review remains usable.
- Full unit, API, build, and manual frontend checks pass.
