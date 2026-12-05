# Review Scheduler Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace status-only study actions with persistent FSRS review scheduling, review logs, daily limits, controls, and optional AnkiConnect note creation.

**Architecture:** `VocabularyList` is treated as a local deck. `ReviewState` stores the serializable `ts-fsrs` card state for each entry and `ReviewLog` records every answer. Route handlers enforce ownership, while `src/lib/review/scheduler.ts` converts Prisma records to and from `ts-fsrs@5.2.0`.

**Tech Stack:** Next.js App Router, TypeScript, Prisma/SQLite, Zod, `ts-fsrs@5.2.0`, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-review-scheduler-design.md`

## Global Constraints

- Run on Node `22.23.2`; use `ts-fsrs@5.2.0`, not the Node 24-only latest release.
- Enforce per-user ownership through the parent vocabulary list on every review query and mutation.
- Store dates as UTC `DateTime` values and calculate daily limits using the server's local calendar date consistently.
- Do not delete review history when an entry is reset; reset creates an auditable state transition.
- Keep local review independent from AnkiConnect availability.
- Preserve the existing status field as a compatibility summary only.

---

### Task 1: Add review persistence and dependency

**Files:**
- Modify: `package.json`
- Modify: `prisma/schema.prisma`
- Test: `tests/review-scheduler.test.ts`

**Interfaces:**
- `ReviewState` has one row per entry and stores `state`, `dueAt`, `stability`, `difficulty`, `elapsedDays`, `scheduledDays`, `learningSteps`, `reps`, `lapses`, `lastReviewAt`, and `suspended`.
- `ReviewLog` stores `entryId`, `rating`, `stateBefore`, `stateAfter`, `dueBefore`, `dueAfter`, `scheduledDays`, `elapsedDays`, `stability`, `difficulty`, and `reviewedAt`.
- `VocabularyList` stores `dailyNewLimit`, `dailyReviewLimit`, `desiredRetention`, `maximumInterval`, `learningSteps`, and `relearningSteps`.

- [ ] **Step 1: Write failing model/service tests** for new-card initialization, review log persistence shape, and settings defaults.
- [ ] **Step 2: Run `npm test -- tests/review-scheduler.test.ts`** and confirm the review module is missing.
- [ ] **Step 3: Install `ts-fsrs@5.2.0`, add Prisma models and list settings, then run `npx prisma db push`.**
- [ ] **Step 4: Run the focused test** and confirm the schema contracts compile.

### Task 2: Implement the FSRS adapter and queue

**Files:**
- Create: `src/lib/review/scheduler.ts`
- Create: `src/lib/review/types.ts`
- Test: `tests/review-scheduler.test.ts`

**Interfaces:**
- `createNewReviewState(now): ReviewCardState`
- `getNextReview(card, rating, settings, now): ScheduledReview`
- `selectNextCard(entries, states, logs, settings, now): ReviewCandidate | null`
- `mapRating(value): Rating`
- `statusForState(state): "new" | "learning" | "mastered"`

- [ ] **Step 1: Add failing tests** for all four ratings, future due dates, state summary mapping, due-card priority, and daily limit enforcement.
- [ ] **Step 2: Run the focused scheduler tests** and confirm they fail before the adapter exists.
- [ ] **Step 3: Implement card conversion and `ts-fsrs` calls** with deterministic `now` inputs and no hidden database access.
- [ ] **Step 4: Implement queue selection** prioritizing due learning/relearning/review cards, then eligible new cards.
- [ ] **Step 5: Run focused scheduler tests** and confirm all scheduling assertions pass.

### Task 3: Add owned review APIs

**Files:**
- Create: `src/app/api/review/route.ts`
- Create: `src/app/api/review/control/route.ts`
- Create: `src/app/api/review/settings/route.ts`
- Test: `tests/review-api.test.ts`

**Interfaces:**
- `GET /api/review?listId=id` returns `{ card, counts, settings }`.
- `POST /api/review` accepts `{ listId, entryId, rating }`.
- `POST /api/review/control` accepts `{ entryId, action }`.
- `PATCH /api/review/settings` accepts `{ listId, dailyNewLimit, dailyReviewLimit, desiredRetention, maximumInterval, learningSteps, relearningSteps }`.

- [ ] **Step 1: Write failing route tests** for new-card retrieval, rating persistence, due counts, settings validation, suspend/reset, and cross-user denial.
- [ ] **Step 2: Run `npm test -- tests/review-api.test.ts`** and confirm the routes are missing.
- [ ] **Step 3: Implement owned list/entry lookups and transactional review mutation.**
- [ ] **Step 4: Persist the returned FSRS card and review log atomically.**
- [ ] **Step 5: Implement settings and control actions with Zod validation.**
- [ ] **Step 6: Run review API tests and the existing API smoke test.**

### Task 4: Connect the study UI to persistent review

**Files:**
- Modify: `src/app/(protected)/lists/[id]/page.tsx`
- Modify: `src/components/study-card.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/study-workflow.test.tsx`

**Interfaces:**
- Study mode loads `/api/review?listId=...`.
- Rating buttons POST to `/api/review` and show the returned next interval.
- Controls expose suspend and reset without leaving the list.
- The answer card displays the persistent `nextDueAt`, rating feedback, and remaining counts.

- [ ] **Step 1: Write failing UI tests** for API-backed load, rating POST, interval feedback, suspend, and reset.
- [ ] **Step 2: Run the focused UI tests** and confirm the current local-only study mode fails these assertions.
- [ ] **Step 3: Replace local index/status mutation with review API state.**
- [ ] **Step 4: Add interval labels and due-count feedback.**
- [ ] **Step 5: Add settings controls for daily limits and retention.**
- [ ] **Step 6: Run focused UI tests and manually inspect desktop/mobile layouts.**

### Task 5: Add optional AnkiConnect note creation

**Files:**
- Create: `src/app/api/integrations/anki/notes/route.ts`
- Modify: `src/lib/integrations/anki-connect.ts`
- Test: `tests/anki-connect.test.ts`
- Modify: `docs/manual-testing.md`

**Interfaces:**
- `addAnkiNote(entry, deckName, modelName): Promise<{ noteId: number | null; message: string }>`
- Route accepts `{ entryId, deckName, modelName }` and enforces ownership.
- The request sends expression, reading, meaning, example, translation, usage, pitch accent, note, and audio URL as Anki fields.

- [ ] **Step 1: Write failing mocked-fetch tests** for successful note creation, unavailable Anki, malformed responses, and unauthorized entry access.
- [ ] **Step 2: Run focused Anki tests** and confirm the note method is missing.
- [ ] **Step 3: Implement `addNote` through the existing AnkiConnect adapter.**
- [ ] **Step 4: Add an optional UI action and clear failure message.**
- [ ] **Step 5: Run Anki tests with local review tests.**

### Task 6: Full verification and documentation

**Files:**
- Modify: `scripts/api-smoke.mjs`
- Modify: `docs/manual-testing.md`
- Modify: `README.md` if needed

- [ ] **Step 1: Extend API smoke coverage** for due-card retrieval, all ratings, settings, suspend/reset, and user isolation.
- [ ] **Step 2: Run the complete unit and API suites against a fresh development server.**
- [ ] **Step 3: Run `npm run lint`, `npx tsc --noEmit`, and `npm run build`.**
- [ ] **Step 4: Complete manual browser tests for the full study loop and Anki unavailable behavior.**
- [ ] **Step 5: Record remaining `.apkg` and full sync boundaries explicitly.**
