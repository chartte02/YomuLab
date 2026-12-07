# Reading Material Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a protected reading page that safely fetches a public web article, extracts readable Japanese content, and connects selected text to the existing dictionary flow.

**Architecture:** Keep fetching server-side behind a dedicated reading service. Validate every requested and redirected URL, limit timeout and response size, parse with `@mozilla/readability` and `jsdom`, then sanitize the extracted HTML before returning it. The first version is transient and does not add a database model.

**Tech Stack:** Next.js App Router, TypeScript, `@mozilla/readability`, `jsdom`, Vitest, Testing Library, native `fetch`.

**Spec:** `docs/superpowers/specs/2026-12-07-reading-material-design.md`

## Global Constraints

- Only public `http` and `https` URLs are supported.
- Reject localhost, loopback, private, link-local, multicast, and cloud metadata addresses.
- Use an 8-second request timeout and a 2 MB response limit.
- Do not execute target-page JavaScript or implement login, CAPTCHA, paywall, or anti-bot bypasses.
- Do not persist raw HTML or add a reading-material database model in this phase.
- Preserve `/dashboard` and keep reading content separate from personal vocabulary modules.

---

### Task 1: Add URL validation and bounded fetching

**Files:**
- Create: `src/lib/reading/url-validator.ts`
- Create: `src/lib/reading/fetcher.ts`
- Test: `tests/reading-fetcher.test.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

**Interfaces:**
- Produces `validateReadingUrl(value: string): Promise<URL>`.
- Produces `fetchReadingHtml(url: URL): Promise<{ finalUrl: URL; html: string }>`.
- Fetcher follows at most three redirects and validates every redirect target.

- [ ] **Step 1: Write failing tests** for valid HTTPS URLs, rejected non-HTTP protocols, localhost/private hosts, oversized responses, timeout failures, and a validated redirect.
- [ ] **Step 2: Run `npm test -- tests/reading-fetcher.test.ts` and verify the tests fail because the reading modules do not exist.**
- [ ] **Step 3: Add `@mozilla/readability` and move `jsdom` to runtime dependencies.**
- [ ] **Step 4: Implement hostname/IP validation using URL parsing, DNS lookup, and IPv4/IPv6 private-range checks.**
- [ ] **Step 5: Implement manual redirect handling with an 8-second `AbortController` timeout, three-hop limit, and streaming byte counter capped at 2 MB.**
- [ ] **Step 6: Run `npm test -- tests/reading-fetcher.test.ts` and verify all focused tests pass.**
- [ ] **Step 7: Commit with `feat(reading): add safe article fetching`.**

### Task 2: Extract and sanitize readable article content

**Files:**
- Create: `src/lib/reading/extractor.ts`
- Test: `tests/reading-extractor.test.ts`

**Interfaces:**
- Produces:
  ```ts
  type ReadingArticle = {
    sourceUrl: string;
    title: string;
    byline: string | null;
    siteName: string | null;
    publishedTime: string | null;
    excerpt: string | null;
    content: string;
    textContent: string;
  };
  ```
- Produces `extractReadableArticle(html: string, sourceUrl: URL): ReadingArticle`.

- [ ] **Step 1: Write failing fixture tests** with navigation, advertisement, script, event attributes, relative links/images, article metadata, and Japanese paragraphs.
- [ ] **Step 2: Run `npm test -- tests/reading-extractor.test.ts` and verify the expected extraction assertions fail.**
- [ ] **Step 3: Parse the document with `JSDOM` and `Readability`, returning a stable error when no article can be extracted.**
- [ ] **Step 4: Sanitize extracted markup by removing scripts, iframes, forms, event-handler attributes, dangerous protocols, and invalid external resource URLs; resolve relative links and images against `sourceUrl`.**
- [ ] **Step 5: Return both sanitized HTML and normalized text content without raw source markup.**
- [ ] **Step 6: Run the focused extractor tests and verify they pass.**
- [ ] **Step 7: Commit with `feat(reading): extract safe readable articles`.**

### Task 3: Add the authenticated reading API

**Files:**
- Create: `src/app/api/reading/fetch/route.ts`
- Test: `tests/reading-api.test.ts`

**Interfaces:**
- Accepts `POST /api/reading/fetch` with `{ "url": string }`.
- Returns `{ article: ReadingArticle }` on success.
- Returns `400` for invalid input/URL, `408` for timeout, `413` for oversized content, `422` for extraction failure, and `502` for upstream fetch failures.
- Requires the existing session through `requireUser()`.

- [ ] **Step 1: Write failing route tests** for unauthenticated access, invalid URL, successful extraction with mocked fetcher, and mapped upstream failures.
- [ ] **Step 2: Run `npm test -- tests/reading-api.test.ts` and verify the route behavior is absent or failing.**
- [ ] **Step 3: Implement request validation with Zod and map reading-service errors to stable Chinese API messages and status codes.**
- [ ] **Step 4: Call the fetcher and extractor only after authentication and return the sanitized article contract.**
- [ ] **Step 5: Run the focused API tests and verify they pass.**
- [ ] **Step 6: Commit with `feat(reading): expose article fetch API`.**

### Task 4: Build the reading page and navigation entry

**Files:**
- Create: `src/app/(protected)/reading/page.tsx`
- Create: `src/components/reading-page.tsx`
- Create: `src/components/reading-article.tsx`
- Modify: `src/components/app-shell.tsx`
- Modify: `src/app/globals.css`
- Test: `tests/reading-page.test.tsx`

**Interfaces:**
- `/reading` is the only reading-material page.
- The page has a URL input, submit button, loading state, error state, metadata header, and article content.
- The article renderer receives `ReadingArticle` and never renders unsanitized HTML from the client.

- [ ] **Step 1: Write failing component tests** for the navigation link, URL form, loading/error states, and article metadata/content.
- [ ] **Step 2: Run `npm test -- tests/reading-page.test.tsx` and verify the new UI assertions fail.**
- [ ] **Step 3: Add the protected route and change the sidebar reading item from the dashboard placeholder to `/reading`.**
- [ ] **Step 4: Implement form submission to `POST /api/reading/fetch`, preserve the last article in component state, and display actionable errors.**
- [ ] **Step 5: Render sanitized article HTML with compact readable typography and responsive layout; do not add vocabulary-list panels.**
- [ ] **Step 6: Run the focused component tests and verify they pass.**
- [ ] **Step 7: Commit with `feat(reading): add article reading page`.**

### Task 5: Connect selected text to dictionary search

**Files:**
- Modify: `src/components/reading-article.tsx`
- Modify: `src/components/reading-page.tsx`
- Test: `tests/reading-page.test.tsx`

**Interfaces:**
- Selecting text shows a compact `查词` action.
- The action sends the selected text to the existing dictionary endpoint and displays the existing result shape.
- Empty selections and failed dictionary requests show a non-blocking message.

- [ ] **Step 1: Add failing component tests** for selecting a Japanese word, showing the lookup action, calling `/api/dictionary/search`, and rendering the result.
- [ ] **Step 2: Run the focused test and verify the selection workflow fails.**
- [ ] **Step 3: Implement selection handling with `window.getSelection()`, trim and cap selected text, then reuse the existing dictionary result presentation patterns.**
- [ ] **Step 4: Run the focused page tests and verify they pass.**
- [ ] **Step 5: Commit with `feat(reading): connect article lookup`.**

### Task 6: Document and verify the complete flow

**Files:**
- Modify: `docs/manual-testing.md`
- Modify: `src/components/app-shell.tsx` if acceptance copy needs adjustment
- Test: existing full suite and API smoke checks

- [ ] **Step 1: Document `/reading` acceptance with a public static Japanese article URL, invalid URL, blocked private URL, extraction failure, and selected-text lookup.**
- [ ] **Step 2: Run `npm test`.**
- [ ] **Step 3: Run `npm run lint`.**
- [ ] **Step 4: Run `npx tsc --noEmit`.**
- [ ] **Step 5: Run `npm run build`.**
- [ ] **Step 6: Run `npm run test:api`.**
- [ ] **Step 7: Perform a real authenticated HTTP request against `/api/reading/fetch` using a public test page and confirm the response contains sanitized article content.**
- [ ] **Step 8: Run `git diff --check`, inspect status, commit with `feat(reading): add web article reader`, and push through the configured `7897` proxy.**
