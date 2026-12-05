# YomuLab MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first usable YomuLab release for login, Japanese vocabulary search, personal list editing, Anki-compatible import, and export.

**Architecture:** A Next.js App Router monolith serves the UI and route handlers. Prisma/SQLite stores users, sessions, lists, entries, and import records. Authentication and external integrations are isolated in `src/lib` so the storage or Anki implementation can change later.

**Tech Stack:** Next.js, TypeScript, React, Prisma, SQLite, Zod, Vitest, Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-04-yomulab-mvp-design.md`

## Global Constraints

- Enforce per-user ownership on every protected query and mutation.
- Never store plaintext passwords or session tokens.
- Keep Anki optional; CSV/TSV export must work without Anki installed.
- Keep extension features outside the MVP routes and data model unless their future boundary is explicit.
- Use two-space indentation and the naming rules in `AGENTS.md`.

---

### Task 1: Scaffold the application and developer tooling

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`
- Create: `src/lib/env.ts`
- Create: `.env.example`, `.gitignore`

**Interfaces:**
- Produces runnable `npm run dev`, `npm run build`, `npm run lint`, and `npm test` commands.

- [ ] Install the minimal Next.js, React, Prisma, Zod, bcryptjs, Vitest, and Testing Library dependencies.
- [ ] Configure strict TypeScript, path alias `@/*`, Vitest, and scripts.
- [ ] Add a neutral application shell with navigation placeholders.
- [ ] Add environment validation for `DATABASE_URL` and `SESSION_SECRET`.
- [ ] Run `npm run build`, `npm run lint`, and `npm test`.

### Task 2: Add the database schema and session authentication

**Files:**
- Create: `prisma/schema.prisma`, `prisma/seed.ts`
- Create: `src/lib/db.ts`, `src/lib/password.ts`, `src/lib/session.ts`
- Create: `src/app/api/auth/register/route.ts`
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `src/app/api/auth/me/route.ts`
- Test: `tests/auth.test.ts`

**Interfaces:**
- `getCurrentUser(request): Promise<User | null>`
- `createSession(userId): Promise<string>`
- Auth route handlers return JSON errors with HTTP 400/401 and never expose password data.

- [ ] Write failing tests for registration, duplicate usernames, login, session isolation, and logout.
- [ ] Define `User`, `Session`, `VocabularyList`, `VocabularyEntry`, `ImportJob`, and `ImportRowError`.
- [ ] Implement bcrypt password hashing and hashed HTTP-only session cookies.
- [ ] Implement auth routes and run the auth tests.
- [ ] Seed one safe demo dictionary dataset without creating a demo user.

### Task 3: Implement vocabulary search and personal list CRUD

**Files:**
- Create: `src/lib/ownership.ts`, `src/lib/dictionary.ts`
- Create: `src/app/api/dictionary/search/route.ts`
- Create: `src/app/api/lists/route.ts`, `src/app/api/lists/[id]/route.ts`
- Create: `src/app/api/entries/route.ts`, `src/app/api/entries/[id]/route.ts`
- Test: `tests/vocabulary.test.ts`

**Interfaces:**
- `searchDictionary(query): DictionaryResult[]`
- Protected list and entry endpoints accept the authenticated session and scope all reads/writes to its user.

- [ ] Test authenticated search, list creation, entry creation, editing, deletion, duplicate rejection, and cross-user denial.
- [ ] Implement search over the seeded dictionary with normalized expression/reading matching.
- [ ] Implement list and entry CRUD with Zod input validation.
- [ ] Run the focused vocabulary tests and full lint.

### Task 4: Build the web UI for the core flow

**Files:**
- Create: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`
- Create: `src/app/(protected)/dashboard/page.tsx`
- Create: `src/app/(protected)/lists/[id]/page.tsx`
- Create: `src/components/auth-form.tsx`, `src/components/dictionary-search.tsx`
- Create: `src/components/vocabulary-list-editor.tsx`, `src/components/import-export-panel.tsx`
- Modify: `src/app/layout.tsx`, `src/app/globals.css`

**Interfaces:**
- UI uses the JSON route contracts from Tasks 2 and 3.
- Forms show server validation errors and successful mutation feedback.

- [ ] Add login and registration forms with loading/error states.
- [ ] Add protected dashboard with list creation and list summaries.
- [ ] Add dictionary search with “save to list” action.
- [ ] Add editable vocabulary table with status, notes, and delete controls.
- [ ] Run a production build and manually verify login-to-edit flow.

### Task 5: Add CSV/TSV import and Anki-compatible export

**Files:**
- Create: `src/lib/tabular.ts`, `src/lib/import-service.ts`, `src/lib/export-service.ts`
- Create: `src/app/api/import/route.ts`, `src/app/api/import/[id]/route.ts`
- Create: `src/app/api/export/route.ts`
- Test: `tests/import-export.test.ts`
- Modify: `src/components/import-export-panel.tsx`

**Interfaces:**
- `parseVocabularyFile(input): ParsedVocabularyRow[]`
- `exportVocabulary(entries): string`
- Import accepts `expression`, `reading`, `meaning`, `part_of_speech`, `example_sentence`, `note`, and `status`.

- [ ] Test comma/tab parsing, headers, missing expression errors, duplicate handling, and stable Anki field ordering.
- [ ] Implement bounded file size/type validation and import job/error persistence.
- [ ] Add import preview and result reporting to the UI.
- [ ] Implement UTF-8 CSV/TSV download compatible with Anki manual import.
- [ ] Run import/export tests, lint, and build.

### Task 6: Isolate the AnkiConnect extension boundary

**Files:**
- Create: `src/lib/integrations/anki-connect.ts`
- Create: `src/app/api/integrations/anki/health/route.ts`
- Test: `tests/anki-connect.test.ts`

**Interfaces:**
- `checkAnkiConnect(url): Promise<{ available: boolean; message: string }>`
- No MVP workflow may fail when AnkiConnect is unavailable.

- [ ] Test success, connection failure, malformed response, and timeout behavior with mocked fetch.
- [ ] Implement health-check and clear configuration errors.
- [ ] Add a disabled/optional “Connect to Anki” UI state without requiring Anki for export.

### Task 7: Verification and contributor documentation

**Files:**
- Modify: `README.md`, `AGENTS.md`
- Create: `docs/api.md`

- [ ] Document setup, migration, seed, development, test, and build commands.
- [ ] Document auth, list, entry, import, export, and Anki health-check contracts.
- [ ] Run the complete test suite, lint, build, and `git diff --check`.
- [ ] Record any unimplemented extension modules explicitly.
