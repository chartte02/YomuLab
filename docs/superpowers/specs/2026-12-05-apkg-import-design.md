# Anki APKG Import Design

## Goal

Allow each authenticated user to import a `.apkg` file into a selected YomuLab vocabulary list while preserving the existing duplicate handling, import audit record, and Japanese study fields.

## Observed Reference Package

The downloaded N5 test package contains:

- `collection.anki21` and a legacy `collection.anki2` copy.
- One `Basic` note type with `Front` and `Back` fields.
- 721 notes and 721 cards, with no review history.
- HTML in the back field containing part of speech and English meaning.
- An empty `media` index and no media files.

The importer must therefore support minimal Basic cards and must not assume reading, examples, pitch accent, or audio exist.

## Architecture

`src/lib/anki-apkg.ts` owns ZIP extraction, optional zstd decompression for `collection.anki21b`, SQLite reads, model/field parsing, HTML cleanup, and field inference. The route handler validates ownership and converts parsed notes into existing `VocabularyEntry` rows through the existing `ImportJob` audit model.

The first mapping is intentionally conservative:

- `Front`, `Word`, `Expression`, or `Japanese` -> `expression`.
- `Reading`, `Kana`, or `Furigana` -> `reading`.
- `Meaning`, `Definition`, `Back`, or `English` -> `meaning`.
- `Example`, `Sentence`, `Usage`, `Audio`, and `Pitch` map to their existing optional fields when recognizable.
- Unknown fields are preserved in the note text rather than discarded.

Anki review scheduling, card templates, deck configuration, and media synchronization are not imported into FSRS in this phase.

## Error Handling

Reject invalid ZIPs, missing collections, unreadable SQLite files, and collections without notes with clear import errors. A valid package with unsupported optional fields should still import recognized notes and report row-level failures for malformed notes.

## Verification

Unit tests cover Basic `Front/Back`, rich named fields, HTML cleanup, duplicate notes, and modern collection selection. The API smoke test covers authenticated `.apkg` upload and user isolation. Manual testing uses the downloaded N5 package and checks the resulting list and study card.
