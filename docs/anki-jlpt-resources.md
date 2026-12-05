# JLPT N4/N5 Anki Test Resources

These third-party projects are useful fixtures for manually testing YomuLab imports:

- [5mdld/anki-jlpt-decks releases](https://github.com/5mdld/anki-jlpt-decks/releases): download the N4 or N5 `.apkg` release.
- [vitalii-bekshnev/jlpt-anki-decks releases](https://github.com/vitalii-bekshnev/jlpt-anki-decks/releases): download an individual JLPT level.
- [jamsinclair/open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks): use the repository CSV data when an `.apkg` is not needed.

YomuLab imports `.apkg`, CSV, and TSV. Upload an `.apkg` directly to a YomuLab vocabulary list. The importer reads `collection.anki2`, `collection.anki21`, and modern `collection.anki21b` collections, maps common note fields, and records tags or unknown fields in the entry note.

For a real audio fixture, use [fafner8/Manabi releases](https://github.com/fafner8/Manabi/releases), especially `v1.9`:

- The maintained local download location is [`resources/anki/fixtures/`](../resources/anki/fixtures/).
- Download and acceptance instructions are in [`resources/anki/README.md`](../resources/anki/README.md).
- The release description says it has 2.7k Japanese words/sentences with furigana and full audio.
- The tested `Manabi.v.1.9.1.apkg` contains 2,737 notes and 5,298 referenced media files.
- Its modern package uses zstd-compressed `collection.anki21b`, a zstd/protobuf media index, word/sentence MP3 files, pitch numbers, pitch graphs, and example translations.
- YomuLab stores referenced media under the import job and exposes it through an authenticated `/api/media/:id` route.

Manabi is a community project and its GitHub metadata does not declare a repository license. Do not call it official or redistribute its binaries as part of YomuLab without checking the author's terms. Anki's official repository and documentation are used as format/runtime references; deck content remains third-party.

The tested N5 sample package has 721 Basic notes with only `Front` and `Back`. Its Back field contains English meanings, occasional kana on the first line, HTML `<i>` part-of-speech labels, and source links. It has no examples, pitch accent, or media files, so those fields remain empty after import.

Recommended test lists:

- `JLPT N5 外部导入`
- `JLPT N4 外部导入`

Verify successful rows, duplicates, readings, meanings, imported notes, status filtering, audio playback for media decks, and Anki TSV export. Original review history and card template synchronization are intentionally outside the current importer scope.
