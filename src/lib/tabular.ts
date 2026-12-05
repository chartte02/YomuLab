export type VocabularyImportRow = {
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
  status?: "new" | "learning" | "mastered";
};

export type ParsedVocabularyRow = {
  rowNumber: number;
  data?: VocabularyImportRow;
  error?: string;
  raw: string;
};

function splitLine(line: string, delimiter: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeHeader(header: string) {
  return header.trim().toLocaleLowerCase().replace(/[\s-]+/g, "_");
}

export function parseVocabularyFile(content: string, delimiter = ","): ParsedVocabularyRow[] {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];

  const headers = splitLine(lines[0], delimiter).map(normalizeHeader);
  const indexOf = (...names: string[]) =>
    headers.findIndex((header) => names.includes(header));
  const expressionIndex = indexOf("expression", "word", "term", "单词", "词语");
  if (expressionIndex < 0) {
    return [{ rowNumber: 1, raw: lines[0], error: "缺少 expression/word/单词 列" }];
  }

  const get = (cells: string[], ...names: string[]) => {
    const index = indexOf(...names);
    return index >= 0 ? cells[index] || undefined : undefined;
  };

  return lines.slice(1).map((line, offset) => {
    const cells = splitLine(line, delimiter);
    const expression = cells[expressionIndex]?.trim();
    if (!expression) {
      return { rowNumber: offset + 2, raw: line, error: "单词不能为空" };
    }
    const status = get(cells, "status", "状态");
    const validStatus =
      status === "learning" || status === "mastered" ? status : "new";
    return {
      rowNumber: offset + 2,
      raw: line,
      data: {
        expression,
        reading: get(cells, "reading", "pronunciation", "读音", "假名"),
        meaning: get(cells, "meaning", "definition", "释义", "意思"),
        partOfSpeech: get(cells, "part_of_speech", "partofspeech", "词性"),
        exampleSentence: get(cells, "example_sentence", "example", "例句"),
        exampleTranslation: get(cells, "example_translation", "translation", "例句翻译"),
        commonUsage: get(cells, "common_usage", "usage", "常见用法", "搭配"),
        pitchAccent: get(cells, "pitch_accent", "accent", "重音", "声调"),
        audioUrl: get(cells, "audio_url", "audio", "发音"),
        note: get(cells, "note", "备注"),
        status: validStatus,
      },
    };
  });
}

export function exportVocabulary(
  entries: VocabularyImportRow[],
  delimiter = "\t",
) {
  const headers = [
    "expression",
    "reading",
    "meaning",
    "part_of_speech",
    "example_sentence",
    "note",
    "status",
    "pitch_accent",
    "common_usage",
    "example_translation",
    "audio_url",
  ];
  const escape = (value: string | undefined) => {
    const normalized = value ?? "";
    return `"${normalized.replaceAll('"', '""')}"`;
  };
  const rows = entries.map((entry) =>
    [
      entry.expression,
      entry.reading,
      entry.meaning,
      entry.partOfSpeech,
      entry.exampleSentence,
      entry.note,
      entry.status ?? "new",
      entry.pitchAccent,
      entry.commonUsage,
      entry.exampleTranslation,
      entry.audioUrl,
    ]
      .map(escape)
      .join(delimiter),
  );
  return [headers.join(delimiter), ...rows].join("\n") + "\n";
}
