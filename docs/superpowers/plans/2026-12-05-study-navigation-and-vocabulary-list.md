# Study Navigation and Vocabulary List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Separate compact vocabulary management from the full study experience and move review settings into a personal center.

**Architecture:** Keep the existing Prisma schema, ownership checks, review scheduler, and review APIs. Add focused client pages for `/study` and `/settings`; make `/lists/[id]` a compact management view and let the study page select any owned list before loading the existing FSRS queue.

**Tech Stack:** Next.js App Router, React, TypeScript, Prisma/SQLite, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-review-scheduler-design.md`

## Global Constraints

- Preserve per-user authorization on every list, entry, review, and settings request.
- Keep review settings per vocabulary list, even when edited from the personal center.
- Do not claim `.apkg` import support; current external Anki testing uses TSV/CSV.
- Keep the existing visual language while reducing card density and heading size on list pages.

### Task 1: Add failing coverage for the new page contracts

**Files:**
- Create: `tests/study-navigation.test.tsx`
- Modify: `tests/smoke.test.ts` only if shared test utilities are needed

- [ ] Write tests asserting that the navigation exposes `/study` and `/settings`, and that list management renders compact table labels and a study link.
- [ ] Run `npm test -- tests/study-navigation.test.tsx` and confirm it fails because the routes and labels do not exist.

### Task 2: Build the compact vocabulary list page

**Files:**
- Modify: `src/app/(protected)/lists/[id]/page.tsx`
- Modify: `src/app/globals.css`

- [ ] Replace the mixed browse/study layout with a compact table, search/status filters, inline edit/delete actions, TSV import, and Anki TSV export.
- [ ] Keep entry editing limited to note/status so the page remains quick to scan.
- [ ] Add a clear link to `/study?listId=<id>` instead of embedding the study workspace.
- [ ] Run the focused component tests and lint.

### Task 3: Add independent study mode

**Files:**
- Create: `src/app/(protected)/study/page.tsx`
- Modify: `src/components/study-card.tsx` if the page needs a small reusable prop adjustment
- Modify: `src/app/globals.css`
- Test: `tests/study-navigation.test.tsx`

- [ ] Load the user's lists, allow list selection, and load `/api/review?listId=...`.
- [ ] Reuse the existing answer reveal, speech, four ratings, suspend/reset, and Anki note actions.
- [ ] Keep the selected list in the query string so a list can deep-link into study mode.
- [ ] Run the focused tests and confirm the review API contract remains unchanged.

### Task 4: Add personal-center review settings

**Files:**
- Create: `src/app/(protected)/settings/page.tsx`
- Modify: `src/components/app-shell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/study-navigation.test.tsx`

- [ ] Add a settings page with a list selector and fields for daily new cards, daily reviews, desired retention, maximum interval, learning steps, and relearning steps.
- [ ] Save through the existing `PATCH /api/review/settings` endpoint and show success/error feedback.
- [ ] Add the bottom-left personal center link and preserve logout behavior.

### Task 5: Update acceptance documentation and verify end-to-end behavior

**Files:**
- Modify: `docs/manual-testing.md`

- [ ] Document the new navigation path, compact list workflow, study workflow, and settings workflow.
- [ ] Add the external N4/N5 import procedure: download a trusted deck, export notes as TSV from Anki, then import the TSV into a YomuLab list.
- [ ] Run `npm test`, `npm run test:api`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
- [ ] Start the app and run the browser-facing HTTP smoke checks for `/study`, `/settings`, list loading, and review settings.
