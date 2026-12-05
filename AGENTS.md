# Repository Guidelines

## Project Structure & Module Organization

The repository is currently being initialized. Use this structure as the project grows:

- `src/app/`: Next.js routes, pages, and API handlers.
- `src/components/`: Reusable UI components, grouped by feature.
- `src/lib/`: Database, authentication, dictionary, Anki, and import/export services.
- `src/types/`: Shared TypeScript types and validation schemas.
- `tests/`: Unit, integration, and end-to-end tests.
- `public/`: Static assets.
- `prisma/`: Database schema and migrations, if Prisma is selected.
- `docs/`: Architecture notes, API contracts, and contributor documentation.

Keep feature-specific code close together, but keep database and external-service access behind `src/lib/` interfaces.

## Build, Test, and Development Commands

After the application scaffold is added, use the package-manager scripts defined in `package.json`:

- `npm run dev`: Start the local development server.
- `npm run build`: Create a production build.
- `npm run lint`: Run ESLint and type/style checks.
- `npm run test`: Run the unit and integration test suite.
- `npm run test:e2e`: Run browser-level workflows.
- `npx prisma migrate dev`: Apply local database schema changes when Prisma is used.

Do not commit generated build output, local databases, uploaded files, or secrets.

## Coding Style & Naming Conventions

Use TypeScript with two-space indentation and strict typing. Prefer single-purpose functions and explicit service boundaries. Use `PascalCase` for React components and classes, `camelCase` for functions and variables, and `kebab-case` for route segments and file names unless the framework requires otherwise. Run the formatter and linter before submitting changes.

## Testing Guidelines

Name tests after the behavior they verify, such as `vocabulary-import.test.ts` and `anki-export.integration.test.ts`. Test authentication isolation, duplicate vocabulary handling, CSV/TSV parsing, and Anki failure responses. New feature work should include tests for both success and validation/error paths.

## Commit & Pull Request Guidelines

Use short imperative commit subjects with an optional scope, for example `feat(vocabulary): add list editing` or `fix(anki): handle unavailable connector`. Pull requests should explain the user-visible behavior, list test commands run, identify database migrations, and include screenshots for UI changes. Keep unrelated refactors out of feature changes.

## Security & Configuration

Store secrets and database credentials in local environment files excluded by `.gitignore`. Hash passwords using the selected authentication library; never log credentials, session tokens, or uploaded file contents. Validate imported files and enforce per-user authorization on every vocabulary and import endpoint.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
