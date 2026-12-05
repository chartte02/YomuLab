# Vocabulary Study Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add richer Japanese vocabulary cards and a reveal-answer study view while preserving the current list editing and Anki-compatible tabular workflows.

**Architecture:** Extend the existing Prisma `VocabularyEntry` model and API contracts with optional Japanese-learning metadata. Split the current list page into focused client components for browsing and studying; rating buttons update the existing status until the later scheduler phase introduces review state and logs.

**Tech Stack:** Next.js App Router, TypeScript, React, Prisma/SQLite, Zod, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-vocabulary-study-cards-design.md`

## Global Constraints

- Enforce per-user ownership on every protected query and mutation.
- Keep all new entry fields nullable so existing entries and imports remain valid.
- Do not claim interval scheduling until review state and review logs exist.
- Keep browser speech synthesis optional and never treat it as stored audio.
- Preserve stable UTF-8 CSV/TSV export field ordering.
- Use two-space indentation and the naming rules in `AGENTS.md`.

---

### Task 1: Extend the vocabulary data and tabular contract

**Files:**
- Modify: `prisma/schema.prisma`
- Modify: `src/app/api/entries/route.ts`
- Modify: `src/app/api/entries/[id]/route.ts`
- Modify: `src/lib/tabular.ts`
- Modify: `src/app/api/export/route.ts`
- Test: `tests/tabular.test.ts`

**Interfaces:**
- `parseVocabularyFile(content, delimiter)` returns `VocabularyImportRow` with optional `pitchAccent`, `commonUsage`, `exampleTranslation`, and `audioUrl`.
- `exportVocabulary(entries)` emits the stable header sequence ending with `pitch_accent`, `common_usage`, `example_translation`, and `audio_url`.
- Entry create and patch schemas accept the same optional nullable fields.

- [ ] **Step 1: Write failing tabular tests** for parsing the four new columns and exporting them in stable order.
- [ ] **Step 2: Run `npm test -- tests/tabular.test.ts`** and confirm the new assertions fail because the fields are absent.
- [ ] **Step 3: Add nullable Prisma fields and run `npx prisma db push`** against the local SQLite database.
- [ ] **Step 4: Extend parser, exporter, and Zod schemas** with the exact field aliases and values.
- [ ] **Step 5: Run `npm test -- tests/tabular.test.ts`** and confirm all tabular tests pass.

### Task 2: Add focused vocabulary card components

**Files:**
- Create: `src/components/vocabulary-card.tsx`
- Create: `src/components/study-card.tsx`
- Test: `tests/vocabulary-card.test.tsx`

**Interfaces:**
- `VocabularyCard` accepts an entry and callbacks for edit, delete, and speak.
- `StudyCard` accepts an entry, `onReveal`, `onRate`, and `onSpeak` callbacks.
- Both components render optional fields conditionally and never invent missing dictionary data.

- [ ] **Step 1: Write failing component tests** for rich metadata, hidden answer content, answer reveal, and rating button labels.
- [ ] **Step 2: Run `npm test -- tests/vocabulary-card.test.tsx`** and confirm the components are missing.
- [ ] **Step 3: Implement the smallest card and study-card components** with semantic buttons and accessible labels.
- [ ] **Step 4: Run the focused component tests** and confirm they pass.

### Task 3: Rebuild the list page around browse and study modes

**Files:**
- Modify: `src/app/(protected)/lists/[id]/page.tsx`
- Modify: `src/app/globals.css`
- Modify: `src/app/(protected)/layout.tsx` only if navigation labels need a real study link

**Interfaces:**
- The list page continues to load `/api/lists/:id`, `/api/entries/:id`, `/api/import`, and `/api/export`.
- The page maintains `browse` and `study` modes locally without introducing an unauthenticated route.
- Study rating mapping is explicit: `again -> new`, `hard -> learning`, `good -> learning`, `easy -> mastered`.

- [ ] **Step 1: Add a failing page-level interaction test** for switching modes, revealing an answer, and updating status through the existing PATCH endpoint.
- [ ] **Step 2: Run the focused test** and confirm the new controls are absent.
- [ ] **Step 3: Replace the dense entry table with responsive card layout** while retaining inline note/status editing, import, export, and delete.
- [ ] **Step 4: Add search and status filters** that operate on the loaded user-owned entries.
- [ ] **Step 5: Add study mode navigation, reveal state, next-card selection, and rating feedback** without implementing interval calculations.
- [ ] **Step 6: Add browser speech synthesis with a no-op fallback** and use `audioUrl` only when a stored URL exists.
- [ ] **Step 7: Run focused UI tests and manually verify desktop/mobile layouts.**

### Task 4: Verify the end-to-end import and study workflow

**Files:**
- Modify: `scripts/api-smoke.mjs`
- Modify: `docs/manual-testing.md`
- Modify: `README.md` if setup or field documentation is missing

**Interfaces:**
- API smoke test creates an entry with the new fields, patches it, imports an extended TSV row, and verifies the exported TSV contains the fields.
- Manual test documents browse mode, study mode, reveal, rating, speech synthesis, optional-field empty states, import, export, and mobile layout.

- [ ] **Step 1: Extend API smoke assertions** for rich entry fields and extended TSV export.
- [ ] **Step 2: Run `BASE_URL=http://127.0.0.1:PORT npm run test:api`** against a running development server.
- [ ] **Step 3: Add the manual acceptance steps** with exact expected behavior and the known boundary that ratings do not yet calculate intervals.
- [ ] **Step 4: Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.**
- [ ] **Step 5: Run `git diff --check` when repository Git metadata becomes available.**

## Deferred Scheduler Phase

The next plan will add `ReviewState`, `ReviewLog`, deck study settings, an FSRS adapter, daily limits, due-card selection, and AnkiConnect synchronization. It must not be simulated by the status field introduced in this phase.
