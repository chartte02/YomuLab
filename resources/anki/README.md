# Anki Test Resources

This directory contains external Anki import fixtures used to manually test
YomuLab. Keep downloaded packages here instead of `/tmp` so the test setup is
repeatable, but do not commit large or redistributable deck binaries.

## Directory Layout

- `fixtures/`: local `.apkg` files used for parser and frontend acceptance.
- `README.md`: source, purpose, download, validation, and licensing notes.

Small tabular examples that are safe to ship with the application remain in
`public/examples/`, for example
[`yomulab-sample-vocabulary.tsv`](../../public/examples/yomulab-sample-vocabulary.tsv).

## Current Audio Fixture

`fixtures/Manabi.v.1.9.1.apkg` is a community deck from the
[`fafner8/Manabi` release v1.9](https://github.com/fafner8/Manabi/releases).
It is used to verify modern Anki packages containing:

- `collection.anki21b` and compressed media indexes;
- word and sentence audio;
- furigana, examples, translations, and pitch fields.

This is not official Anki or JLPT content. The repository does not declare a
clear license for the deck, so do not redistribute the binary without checking
the author's terms.

## Download and Validate

From the repository root:

```bash
mkdir -p resources/anki/fixtures
curl -L --fail \
  -o resources/anki/fixtures/Manabi.v.1.9.1.apkg \
  https://github.com/fafner8/Manabi/releases/download/v1.9/Manabi.v.1.9.1.apkg
```

If GitHub requires the local proxy:

```bash
curl --proxy http://127.0.0.1:7897 -L --fail \
  -o resources/anki/fixtures/Manabi.v.1.9.1.apkg \
  https://github.com/fafner8/Manabi/releases/download/v1.9/Manabi.v.1.9.1.apkg
```

Validate before importing:

```bash
ls -lh resources/anki/fixtures/Manabi.v.1.9.1.apkg
unzip -t resources/anki/fixtures/Manabi.v.1.9.1.apkg
sha256sum resources/anki/fixtures/Manabi.v.1.9.1.apkg
```

The downloaded fixture currently has SHA-256:
`65af17fb51d60ded701506ed2d202f5e27eb3c5b8e9517b0c7915c98f3df192f`.

Upload the package from the vocabulary-list page into a new list such as
`Manabi 音频测试`, then open **学习模式** and verify reading, examples, pitch,
and audio playback.

## Other Fixtures

For N4/N5 package sources and CSV alternatives, see
[`docs/anki-jlpt-resources.md`](../../docs/anki-jlpt-resources.md). Record each
new fixture's source, intended test, license status, and expected fields here
before using it in acceptance testing.
