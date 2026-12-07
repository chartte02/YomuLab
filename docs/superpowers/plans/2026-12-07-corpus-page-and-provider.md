# Corpus Page And Provider Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Separate corpus search into `/corpus`, keep the dashboard corpus panel, and add an optional Tatoeba provider with local-first fallback.

**Architecture:** The existing corpus result contract remains the UI boundary. A server-side provider selector chooses local TSV data by default or Tatoeba when explicitly enabled; failed remote requests fall back to local results. The personal vocabulary list remains a separate `/lists` feature.

**Tech Stack:** Next.js App Router, TypeScript, React, Vitest, Testing Library, Node fetch, local TSV corpus.

**Spec:** The approved conversation design for a standalone corpus search module.

## Global Constraints

- Keep the bundled local corpus as the default data source.
- Do not add personal vocabulary panels to `/corpus`.
- Do not commit large external corpus files or secrets.
- Tatoeba requests must run server-side with a timeout and local fallback.
- Preserve the existing dashboard corpus search panel.

---

### Task 1: Add provider selection and Tatoeba adapter

**Files:**
- Modify: `src/lib/corpus.ts`
- Modify: `.env.example`
- Test: `tests/corpus.test.ts`

- [ ] **Step 1: Write failing tests** for provider selection, Tatoeba response mapping, and remote failure fallback.
- [ ] **Step 2: Run `npm test -- tests/corpus.test.ts` and verify the new tests fail.**
- [ ] **Step 3: Add a server-side Tatoeba provider with a 3-second timeout and a local fallback.**
- [ ] **Step 4: Run the focused corpus tests and verify they pass.**

### Task 2: Build the standalone corpus page

**Files:**
- Create: `src/app/(protected)/corpus/page.tsx`
- Modify: `src/components/corpus-search-panel.tsx`
- Modify: `src/components/app-shell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/corpus-page.test.tsx`

- [ ] **Step 1: Write a failing component test** for the `/corpus` page content and source selector.
- [ ] **Step 2: Run `npm test -- tests/corpus-page.test.tsx` and verify it fails.**
- [ ] **Step 3: Add the page and keep the existing dashboard panel unchanged.**
- [ ] **Step 4: Run the focused UI tests and verify they pass.**

### Task 3: Document and verify the complete flow

**Files:**
- Modify: `docs/manual-testing.md`
- Modify: `resources/corpus/README.md`
- Test: `tests/app-shell.test.tsx`

- [ ] **Step 1: Document local-first, optional API, timeout fallback, and attribution checks.**
- [ ] **Step 2: Run `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build`, and `npm run test:api`.**
- [ ] **Step 3: Perform HTTP checks for `/api/corpus/search` with local and selected provider modes.**
- [ ] **Step 4: Commit with `feat(corpus): add standalone corpus search` and push to `origin/master`.**
