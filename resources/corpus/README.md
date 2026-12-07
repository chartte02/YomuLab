# Optional Corpus Data

YomuLab ships with the tracked `openjlpt-n5.json` corpus so the default
installation stays lightweight. Full external data is optional and is not
committed to Git.
The corpus UI is available at `/corpus`; the dashboard keeps a compact corpus
panel as a workbench shortcut. Neither page requires a personal vocabulary list,
but only the dashboard panel can add a result to one.

## Data Sources

The default **本地语料** is OpenJLPT N5: 674 vocabulary entries and about
1,320 Japanese-English example sentences. It contains the expression, reading,
meanings, part-of-speech codes, JLPT level, and Tatoeba example IDs. The checked
in snapshot is from OpenJLPT `0.3.0`, licensed under `CC BY-SA 4.0`; keep this
attribution and share-alike notice when redistributing the dataset.

The optional
[OpenJLPT repository](https://github.com/evanclan/OpenJLPT) is the source for
`openjlpt-n5.json`. Its upstream dataset references JMdict, KANJIDIC2, JLPT
resources, and Tatoeba, so read the repository attribution notes before
publishing a derivative dataset.

The optional **Tatoeba 在线** source calls Tatoeba's sentence API from the
server. If the request fails, times out, or returns an invalid response,
YomuLab automatically returns local results and marks the response as a
fallback. Tatoeba examples retain the returned contributor and license in the
context label; see Tatoeba's current terms before deploying publicly.

Override the endpoint only for testing or a compatible proxy:

```dotenv
YOMULAB_TATOEBA_API_URL="https://api.tatoeba.org/unstable/sentences"
```

## Enable an External File

Put a `.tsv` or OpenJLPT-compatible `.json` file under
`resources/corpus/`, then set its file name in `.env`:

```dotenv
YOMULAB_CORPUS_FILE="full.tsv"
```

Restart `npm run dev` after changing the setting. If the file is missing,
invalid, or empty, YomuLab falls back to the bundled OpenJLPT N5 corpus.

## TSV Format

The first row must contain these columns:

```tsv
expression	reading	meaning	part_of_speech	sentence	translation	context
泳ぐ	およぐ	游泳	动词	夏に海で泳ぎます。	夏天在海里游泳。	休闲
```

`expression` and `sentence` are required. Other columns may be empty. Multiple
rows with the same `expression` are grouped into one search result.

## Suggested Sources

- Tatoeba downloads: https://tatoeba.org/en/downloads
- JMdict distribution: https://www.edrdg.org/jmdict/j_jmdict.html

Check the source license and attribution requirements before redistribution.
For Tatoeba, keep the original attribution information with any transformed
export. JMdict is dictionary data and needs a separate conversion step into
the sentence-oriented TSV format above.
