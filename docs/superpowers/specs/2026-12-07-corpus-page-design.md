# Standalone Corpus Search Design

## Scope

YomuLab will provide a dedicated `/corpus` page for example-sentence search.
The dashboard keeps its existing compact corpus panel for quick lookup. The
personal vocabulary list remains under `/lists` and is not rendered on the
corpus page.

## Data Sources

The bundled local TSV/provider is the default and works offline. An optional
server-side Tatoeba provider can be enabled through configuration. Its
requests have a short timeout, are never required for page loading, and fall
back to local results when unavailable. Large downloads remain outside Git.

## User Flow

Users open `/corpus`, enter a Japanese word or phrase, choose the data source,
and review Japanese examples, translations, context labels, and source
metadata. The existing add-to-vocabulary action remains available without
embedding vocabulary-list management into the page.

## Acceptance

- `/corpus` contains only corpus search content.
- `/dashboard` still contains the existing corpus search panel.
- Local search works without network access.
- Optional remote search failure does not break local search.
- Provider behavior and source selection are covered by automated tests.
