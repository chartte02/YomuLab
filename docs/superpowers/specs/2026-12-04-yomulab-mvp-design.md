# YomuLab MVP Design

## Goal

Build a multi-user Japanese vocabulary workspace with a complete first release flow:

`register/login -> search vocabulary -> save/edit vocabulary -> import CSV/TSV -> export for Anki`

EPUB, URL extraction, SRT, corpus search, and full `.apkg` support remain extension modules.

## Architecture

Use a Next.js App Router application with TypeScript. Server-side route handlers own authentication, validation, vocabulary operations, imports, and exports. Prisma with SQLite provides a local-first relational store while preserving a migration path to PostgreSQL. External integrations such as AnkiConnect are isolated behind service interfaces.

## Core Data

- `User`: username, password hash, timestamps.
- `Session`: hashed session token, user relation, expiry.
- `VocabularyList`: user-owned named list.
- `VocabularyEntry`: expression, reading, meaning, part of speech, example, note, status, source.
- `ImportJob` and `ImportRowError`: auditable CSV/TSV import results.

Every list and entry query must enforce ownership through the authenticated user.

## Scope

The MVP supports registration, login, logout, protected pages, dictionary search against a small seeded dataset, list and entry CRUD, CSV/TSV import with preview/error reporting, CSV/TSV export, and an AnkiConnect health-check adapter. It must not require Anki to be installed for normal operation.

## Quality

Use strict TypeScript, schema validation at API boundaries, hashed passwords, secure HTTP-only sessions, and tests for authentication isolation, CRUD, import parsing, duplicate handling, and export formatting.
