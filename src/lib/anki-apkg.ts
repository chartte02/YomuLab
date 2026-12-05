import initSqlJs, { type Database } from "sql.js";
import { unzipSync } from "fflate";
import { decompress } from "fzstd";
import path from "node:path";

export type AnkiImportedNote = {
  expression: string;
  reading?: string;
  meaning?: string;
  partOfSpeech?: string;
  exampleSentence?: string;
  exampleTranslation?: string;
  commonUsage?: string;
  pitchAccent?: string;
  audioUrl?: string;
  note?: string;
  mediaFiles?: string[];
  status: "new";
};

export type AnkiImportedMedia = {
  fileName: string;
  content: Uint8Array;
};

export type ParsedApkg = {
  collectionFile: string;
  notes: AnkiImportedNote[];
  media: AnkiImportedMedia[];
};

type AnkiField = { name: string };
type AnkiModel = { flds?: AnkiField[] };

const FIELD_SEPARATOR = "\x1f";
const ZSTD_MAGIC = [0x28, 0xb5, 0x2f, 0xfd];

function normalizeFieldName(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

function decodeHtmlEntities(value: string) {
  const entities: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (full, name: string) => entities[name.toLocaleLowerCase()] ?? full);
}

function isZstd(value: Uint8Array) {
  return ZSTD_MAGIC.every((byte, index) => value[index] === byte);
}

function decodeMaybeZstd(value: Uint8Array) {
  return isZstd(value) ? decompress(value) : value;
}

function replaceSqliteCollation(value: Uint8Array) {
  const source = new TextEncoder().encode("unicase");
  const replacement = new TextEncoder().encode("BINARY ");
  const copy = new Uint8Array(value);
  for (let index = 0; index <= copy.length - source.length; index += 1) {
    if (source.every((byte, offset) => copy[index + offset] === byte)) {
      copy.set(replacement, index);
      index += source.length - 1;
    }
  }
  return copy;
}

function readVarint(value: Uint8Array, start: number) {
  let result = 0;
  let shift = 0;
  let index = start;
  while (index < value.length) {
    const byte = value[index];
    result += (byte & 0x7f) * 2 ** shift;
    index += 1;
    if (!(byte & 0x80)) return { value: result, next: index };
    shift += 7;
    if (shift > 56) throw new Error("Anki media 索引 varint 过长");
  }
  throw new Error("Anki media 索引不完整");
}

/**
 * Modern Anki exports store each media record as a protobuf message.
 * Depending on the export version, the filename is nested in field 1 or
 * stored directly in field 5; the remaining fields are size and checksum data.
 */
function looksLikeMediaName(value: string) {
  return /^[^\0]+\.(?:mp3|wav|ogg|oga|opus|m4a|aac|flac|webm|mp4|png|jpg|jpeg|gif|svg|webp)$/i.test(value);
}

function collectModernMediaNames(value: Uint8Array, names: string[], depth: number) {
  if (depth > 4) return;
  let offset = 0;
  while (offset < value.length) {
    const tag = readVarint(value, offset);
    offset = tag.next;
    const fieldNumber = Math.floor(tag.value / 8);
    const wireType = tag.value % 8;
    if (wireType === 0) {
      offset = readVarint(value, offset).next;
      continue;
    }
    if (wireType === 1) {
      offset += 8;
      continue;
    }
    if (wireType === 2) {
      const length = readVarint(value, offset);
      offset = length.next;
      const end = offset + length.value;
      if (end > value.length) throw new Error("Anki media 索引长度越界");
      const nested = value.slice(offset, end);
      const name = new TextDecoder().decode(nested);
      if ((fieldNumber === 1 || fieldNumber === 5) && looksLikeMediaName(name)) {
        if (!names.includes(name)) names.push(name);
      } else if (depth < 4 && (fieldNumber === 1 || fieldNumber === 5)) {
        try {
          collectModernMediaNames(nested, names, depth + 1);
        } catch {
          // Ignore non-message length-delimited fields such as checksums.
        }
      }
      offset = end;
      continue;
    }
    if (wireType === 5) {
      offset += 4;
      continue;
    }
    throw new Error(`Anki media 索引包含不支持的 wire type: ${wireType}`);
  }
}

export function parseModernMediaIndex(value: Uint8Array) {
  const names: string[] = [];
  collectModernMediaNames(value, names, 0);
  return names;
}

function parseMediaIndex(value: Uint8Array) {
  const decoded = decodeMaybeZstd(value);
  const text = new TextDecoder().decode(decoded).trim();
  if (text.startsWith("{")) {
    return JSON.parse(text) as Record<string, string>;
  }
  return Object.fromEntries(
    parseModernMediaIndex(decoded).map((fileName, index) => [String(index), fileName]),
  );
}

export function stripAnkiHtml(value: string | undefined) {
  return decodeHtmlEntities(
    (value ?? "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>\s*<p[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/\r?\n\s*\r?\n+/g, "\n")
      .trim(),
  );
}

function getCollectionFile(files: Record<string, Uint8Array>) {
  if (files["collection.anki21b"]) {
    return {
      name: "collection.anki21b",
      content: decodeMaybeZstd(files["collection.anki21b"]),
    };
  }
  if (files["collection.anki21"]) {
    return { name: "collection.anki21", content: files["collection.anki21"] };
  }
  if (files["collection.anki2"]) {
    return { name: "collection.anki2", content: files["collection.anki2"] };
  }
  throw new Error("APKG 中没有可识别的 collection");
}

function readRows(database: Database, sql: string) {
  const result = database.exec(sql);
  if (!result[0]) return [];
  const columns = result[0].columns;
  return result[0].values.map((values) =>
    Object.fromEntries(columns.map((column, index) => [column, values[index]])),
  );
}

function parseModels(database: Database) {
  const rows = readRows(database, "SELECT models FROM col LIMIT 1");
  if (rows[0] && typeof rows[0].models === "string" && rows[0].models.trim()) {
    try {
      return JSON.parse(rows[0].models) as Record<string, AnkiModel>;
    } catch {
      throw new Error("APKG note type 定义格式错误");
    }
  }

  const noteTypes = readRows(database, "SELECT id, name FROM notetypes");
  const fields = readRows(database, "SELECT ntid, ord, name FROM fields ORDER BY ntid, ord");
  if (noteTypes.length && fields.length) {
    return Object.fromEntries(noteTypes.map((noteType) => [
      String(noteType.id),
      {
        flds: fields
          .filter((field) => String(field.ntid) === String(noteType.id))
          .map((field) => ({ name: String(field.name) })),
      },
    ]));
  }

  throw new Error("APKG collection 缺少 note type 定义");
}

function findField(fields: string[], names: string[]) {
  const wanted = new Set(names.map(normalizeFieldName));
  const index = fields.findIndex((field) => wanted.has(normalizeFieldName(field)));
  return index >= 0 ? fields[index] : undefined;
}

function fieldValue(values: Record<string, string>, fields: string[], names: string[]) {
  const field = findField(fields, names);
  return field ? values[field] : undefined;
}

function mediaReferences(value: string | undefined) {
  return [...(value ?? "").matchAll(/\[sound:([^\]]+)\]/gi)].map((match) => match[1]);
}

function inferBackMetadata(value: string | undefined, expression: string) {
  if (!value) return {};
  const partOfSpeechMatch = value.match(/<i[^>]*>\s*([^<]+?)\s*<\/i>/i)
    ?? value.match(/^\s*([a-z][a-z -]{1,30})\s+/i);
  const withoutPartOfSpeech = partOfSpeechMatch
    ? value.replace(partOfSpeechMatch[0], "")
    : value;
  const lines = stripAnkiHtml(withoutPartOfSpeech)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .filter((line) => !/^via\s+/i.test(line));
  const firstLine = lines[0];
  const hasKana = firstLine
    && firstLine !== expression
    && /^[ぁ-ゖァ-ヺー・]+$/u.test(firstLine);

  return {
    reading: hasKana ? firstLine : undefined,
    partOfSpeech: partOfSpeechMatch?.[1]?.trim(),
    meaning: (hasKana ? lines.slice(1) : lines).join("\n") || undefined,
  };
}

function buildImportedNote(
  values: Record<string, string>,
  fields: string[],
  tags: string,
  mediaNames: Set<string>,
): AnkiImportedNote | null {
  const expression = stripAnkiHtml(
    fieldValue(values, fields, ["expression", "word", "front", "japanese", "kanji", "term", "vocabulary"])
      ?? values[fields[0]]
      ?? "",
  );
  if (!expression) return null;

  const rawMeaning = fieldValue(values, fields, ["meaning", "definition", "back", "english", "gloss"]);
  const inferredBack = inferBackMetadata(rawMeaning, expression);
  const reading = stripAnkiHtml(fieldValue(values, fields, [
    "reading", "kana", "furigana", "yomigana", "pronunciation", "wordhiragana",
  ]))
    || inferredBack.reading;
  const meaning = stripAnkiHtml(rawMeaning ?? fieldValue(values, fields, ["wordmeaning"]));
  const normalizedMeaning = inferredBack.meaning || meaning;
  const exampleSentence = stripAnkiHtml(fieldValue(values, fields, [
    "example", "sentence", "examplesentence", "context",
  ]));
  const exampleTranslation = stripAnkiHtml(fieldValue(values, fields, [
    "exampletranslation", "sentencetranslation", "sentencemeaning",
  ]));
  const partOfSpeech = stripAnkiHtml(fieldValue(values, fields, ["partofspeech", "pos", "wordtype", "type"]))
    || inferredBack.partOfSpeech;
  const commonUsage = stripAnkiHtml(fieldValue(values, fields, ["usage", "commonusage", "collocation"]));
  const pitchAccent = stripAnkiHtml(fieldValue(values, fields, ["pitchnumber"]))
    || stripAnkiHtml(fieldValue(values, fields, ["pitch", "pitchaccent", "accent"]));
  const audioFieldNames = new Set(["audio", "sound", "audiofile", "wordaudio", "sentenceaudio"]);
  const audioNames = fields.flatMap((field) => {
    const value = values[field];
    const references = mediaReferences(value);
    const normalizedField = normalizeFieldName(field);
    return references.concat(
      audioFieldNames.has(normalizedField) && value && !value.includes("[sound:")
        ? [value]
        : [],
    );
  }).filter((name, index, all) => all.indexOf(name) === index);
  const notes = [
    tags.trim() ? `Anki 标签: ${tags.trim()}` : "",
    ...audioNames.filter(Boolean).map((name) => `Anki 音频: ${mediaNames.has(name) ? name : `${name}（媒体文件未找到）`}`),
    ...fields
      .filter((field) => !new Set([
        "expression", "word", "front", "japanese", "kanji", "term", "vocabulary",
        "reading", "kana", "furigana", "yomigana", "pronunciation",
        "wordhiragana", "wordfurigana",
        "meaning", "definition", "back", "english", "gloss", "wordmeaning",
        "example", "sentence", "examplesentence", "context",
        "exampletranslation", "sentencetranslation",
        "partofspeech", "pos", "wordtype", "type",
        "usage", "commonusage", "collocation",
        "pitch", "pitchaccent", "accent", "pitchnumber", "audio", "sound", "audiofile",
        "wordaudio", "sentenceaudio", "wordromaji", "frequency", "picture",
      ]).has(normalizeFieldName(field)))
      .map((field) => `${field}: ${stripAnkiHtml(values[field] ?? "")}`)
      .filter((line) => !line.endsWith(": ")),
  ].filter(Boolean);

  return {
    expression,
    reading: reading || undefined,
    meaning: normalizedMeaning || undefined,
    partOfSpeech: partOfSpeech || undefined,
    exampleSentence: exampleSentence || undefined,
    exampleTranslation: exampleTranslation || undefined,
    commonUsage: commonUsage || undefined,
    pitchAccent: pitchAccent || undefined,
    note: notes.join("\n") || undefined,
    mediaFiles: audioNames,
    status: "new",
  };
}

function parseCollection(databaseBytes: Uint8Array, mediaNames: Set<string>) {
  const SQL = initSqlJs({
    locateFile: (file) => path.join(process.cwd(), "node_modules/sql.js/dist", file),
  });
  return SQL.then((sql) => {
    const database = new sql.Database(replaceSqliteCollation(databaseBytes));
    try {
      const models = parseModels(database);
      const rows = readRows(database, "SELECT mid, flds, tags FROM notes");
      const notes = rows.flatMap((row) => {
        const model = models[String(row.mid)] ?? {};
        const fields = (model.flds ?? []).map((field) => field.name);
        const rawValues = String(row.flds ?? "").split(FIELD_SEPARATOR);
        const values = Object.fromEntries(fields.map((field, index) => [field, rawValues[index] ?? ""]));
        const note = buildImportedNote(values, fields, String(row.tags ?? ""), mediaNames);
        return note ? [note] : [];
      });
      return notes;
    } finally {
      database.close();
    }
  });
}

export async function parseApkg(input: Uint8Array): Promise<ParsedApkg> {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(input);
  } catch {
    throw new Error("APKG 文件不是有效的 ZIP 压缩包");
  }
  const collection = getCollectionFile(files);
  const mediaIndex = files.media ? parseMediaIndex(files.media) : {};
  const media = Object.entries(mediaIndex)
    .map(([key, fileName]) => ({ key, fileName }))
    .filter(({ key, fileName }) => files[key] || files[fileName])
    .map(({ key, fileName }) => ({
      fileName,
      content: decodeMaybeZstd(files[key] ?? files[fileName]),
    }));
  const mediaNames = new Set(Object.values(mediaIndex));
  const notes = await parseCollection(collection.content, mediaNames);
  if (!notes.length) throw new Error("APKG collection 中没有可导入的 notes");
  return { collectionFile: collection.name, notes, media };
}
