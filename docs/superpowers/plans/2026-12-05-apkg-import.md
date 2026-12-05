# Anki APKG Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add real `.apkg` import using Anki's SQLite collection format and map its notes into YomuLab vocabulary entries.

**Architecture:** Use `fflate` for ZIP extraction, `fzstd` for modern `collection.anki21b`, and `sql.js` for portable SQLite reads in the Next.js server runtime. Keep the route and database audit flow separate from the parser so the parser can be tested with collection bytes and field mappings.

**Tech Stack:** Next.js route handlers, TypeScript, Prisma/SQLite, fflate, fzstd, sql.js, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-05-apkg-import-design.md`

## Global Constraints

- Preserve per-user ownership checks and existing `ImportJob`/`ImportRowError` audit behavior.
- Support `collection.anki2`, `collection.anki21`, and decompressed `collection.anki21b`.
- Do not import Anki review history into YomuLab FSRS in this phase.
- Treat missing Japanese metadata as valid; import Basic Front/Back cards.

### Task 1: Add parser tests

**Files:**
- Create: `tests/anki-apkg.test.ts`
- Test: `src/lib/anki-apkg.ts`

- [ ] Test Basic `Front`/`Back` mapping, HTML cleanup, named reading/example fields, unknown-field preservation, and missing collection errors.
- [ ] Run `npm test -- tests/anki-apkg.test.ts` and confirm it fails because the parser module is absent.

### Task 2: Implement the APKG parser

**Files:**
- Create: `src/lib/anki-apkg.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] Add `fflate`, `fzstd`, and `sql.js` dependencies plus the required SQL.js type package.
- [ ] Implement collection selection, SQLite note/model reads, field splitting, HTML-to-text cleanup, and field inference.
- [ ] Run focused parser tests and confirm they pass.

### Task 3: Extend the import route and UI

**Files:**
- Modify: `src/app/api/import/route.ts`
- Modify: `src/app/(protected)/lists/[id]/page.tsx`
- Modify: `src/lib/tabular.ts` only if shared field normalization is needed

- [ ] Accept `.apkg` and dispatch to the APKG parser while retaining CSV/TSV behavior.
- [ ] Persist all recognized fields, including example translation and common usage.
- [ ] Update the file picker copy and success/error messages.

### Task 4: Add API and acceptance coverage

**Files:**
- Modify: `scripts/api-smoke.mjs`
- Modify: `docs/manual-testing.md`
- Modify: `docs/anki-jlpt-resources.md`

- [ ] Add an authenticated `.apkg` upload check using a generated minimal fixture or the downloaded N5 fixture path.
- [ ] Document N5 observed fields and expected limitations.
- [ ] Run `npm test`, `npm run test:api`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
