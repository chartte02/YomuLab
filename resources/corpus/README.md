# Optional Corpus Data

YomuLab ships with a small built-in corpus so the default installation stays
lightweight. Full external data is optional and is not committed to Git.

## Enable an External File

Put the file under `resources/corpus/`, then set its file name in `.env`:

```dotenv
YOMULAB_CORPUS_FILE="full.tsv"
```

Restart `npm run dev` after changing the setting. If the file is missing,
invalid, or empty, YomuLab falls back to the built-in corpus.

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
