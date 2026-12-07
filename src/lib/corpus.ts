import fs from "node:fs";
import path from "node:path";
import { searchDictionary } from "@/lib/dictionary";

export type CorpusExample = {
  sentence: string;
  translation: string;
  context: string;
};

export type CorpusResult = {
  expression: string;
  reading: string;
  meaning: string;
  partOfSpeech: string;
  examples: CorpusExample[];
};

export type CorpusProvider = {
  search(query: string): CorpusResult[];
};

export type CorpusSource = "local" | "tatoeba";

export type CorpusSearchResponse = {
  results: CorpusResult[];
  source: CorpusSource;
  fallback?: boolean;
};

const localEntries: CorpusResult[] = [
  {
    expression: "食べる",
    reading: "たべる",
    meaning: "吃；食用",
    partOfSpeech: "动词・一段",
    examples: [
      { sentence: "毎朝パンを食べます。", translation: "每天早上吃面包。", context: "日常生活" },
      { sentence: "薬を食べる前に、水を飲んでください。", translation: "请在吃药前喝水。", context: "健康与指示" },
      { sentence: "旅行先で地元の料理を食べました。", translation: "在旅行地吃了当地料理。", context: "旅行与体验" },
    ],
  },
  {
    expression: "読む",
    reading: "よむ",
    meaning: "读；阅读",
    partOfSpeech: "动词・五段",
    examples: [
      { sentence: "週末に日本語の本を読みます。", translation: "周末读日语书。", context: "学习活动" },
      { sentence: "メールを読んだら、返信してください。", translation: "读完邮件后请回复。", context: "工作与沟通" },
    ],
  },
  {
    expression: "勉強",
    reading: "べんきょう",
    meaning: "学习；用功",
    partOfSpeech: "名词・する动词",
    examples: [
      { sentence: "図書館で日本語を勉強しています。", translation: "正在图书馆学习日语。", context: "学习活动" },
      { sentence: "毎日少しずつ勉強することが大切です。", translation: "每天一点一点地学习很重要。", context: "习惯与建议" },
    ],
  },
  {
    expression: "文章",
    reading: "ぶんしょう",
    meaning: "文章；篇章",
    partOfSpeech: "名词",
    examples: [
      { sentence: "短い文章を書いてみましょう。", translation: "试着写一篇短文吧。", context: "写作练习" },
      { sentence: "この文章の意味を説明してください。", translation: "请说明这篇文章的意思。", context: "课堂讨论" },
    ],
  },
  {
    expression: "覚える",
    reading: "おぼえる",
    meaning: "记住；学习",
    partOfSpeech: "动词・一段",
    examples: [
      { sentence: "新しい言葉を三つ覚えました。", translation: "记住了三个新词。", context: "学习活动" },
      { sentence: "名前を覚えていてくれて、ありがとうございます。", translation: "谢谢你记得我的名字。", context: "人际交流" },
    ],
  },
  {
    expression: "便利",
    reading: "べんり",
    meaning: "方便；便利",
    partOfSpeech: "形容动词",
    examples: [
      { sentence: "このアプリはとても便利です。", translation: "这个应用非常方便。", context: "工具与评价" },
      { sentence: "駅に近くて便利なホテルです。", translation: "这是离车站近、很方便的酒店。", context: "住宿与出行" },
    ],
  },
];

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

function searchEntries(entries: CorpusResult[], query: string) {
  const normalized = normalize(query);
  if (!normalized) return [];

  return entries
    .map((entry, index) => ({
      entry,
      index,
      rank: normalize(entry.expression) === normalized
        ? 0
        : normalize(entry.reading) === normalized
          ? 1
          : normalize(entry.meaning) === normalized
            ? 2
            : [
                entry.expression,
                entry.reading,
                entry.meaning,
                ...entry.examples.flatMap((example) => [
                  example.sentence,
                  example.translation,
                  example.context,
                ]),
              ].some((value) => normalize(value).includes(normalized))
              ? 3
              : Number.POSITIVE_INFINITY,
    }))
    .filter(({ rank }) => Number.isFinite(rank))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map(({ entry }) => entry);
}

export function createCorpusProvider(entries: CorpusResult[]): CorpusProvider {
  return {
    search(query) {
      return searchEntries(entries, query);
    },
  };
}

function findColumn(headers: string[], ...names: string[]) {
  return headers.findIndex((header) => names.includes(normalize(header)));
}

const openJlptPosLabels: Record<string, string> = {
  "adj-i": "い形容词",
  "adj-na": "な形容词",
  "adj-no": "连体词",
  adv: "副词",
  n: "名词",
  pn: "代名词",
  v1: "动词・一段",
  v5b: "动词・五段ば行",
  v5g: "动词・五段が行",
  v5k: "动词・五段か行",
  v5m: "动词・五段ま行",
  v5n: "动词・五段な行",
  v5r: "动词・五段ら行",
  v5s: "动词・五段さ行",
  v5t: "动词・五段た行",
  v5u: "动词・五段う行",
  vi: "不及物",
  vt: "及物",
  vs: "する动词",
};

type OpenJlptEntry = {
  word?: string;
  reading?: string;
  meanings?: string[];
  level?: string;
  pos?: string[];
  examples?: {
    ja?: string;
    en?: string;
    tatoeba_id?: number;
  }[];
};

function formatOpenJlptPartOfSpeech(pos: string[] = []) {
  return pos
    .map((value) => openJlptPosLabels[value] ?? value)
    .filter((value, index, values) => values.indexOf(value) === index)
    .join("；");
}

export function parseOpenJlptJson(content: string): CorpusResult[] {
  let source: unknown;
  try {
    source = JSON.parse(content);
  } catch {
    return [];
  }
  if (!Array.isArray(source)) return [];

  return (source as OpenJlptEntry[])
    .filter((entry) => entry.word?.trim())
    .map((entry) => ({
      expression: entry.word!.trim(),
      reading: entry.reading?.trim() || "暂无读音",
      meaning: entry.meanings?.filter(Boolean).join("；") || "暂无释义",
      partOfSpeech: formatOpenJlptPartOfSpeech(entry.pos) || "OpenJLPT 词条",
      examples: (entry.examples ?? [])
        .filter((example) => example.ja?.trim())
        .map((example) => ({
          sentence: example.ja!.trim(),
          translation: example.en?.trim() || "暂无翻译",
          context: [
            `OpenJLPT ${entry.level ?? "词条"}`,
            example.tatoeba_id ? `Tatoeba #${example.tatoeba_id}` : "",
          ].filter(Boolean).join(" · "),
        })),
    }));
}

export function parseCorpusTsv(content: string): CorpusResult[] {
  const lines = content.split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split("\t");
  const expressionColumn = findColumn(headers, "expression", "word", "japanese", "term");
  const readingColumn = findColumn(headers, "reading", "kana", "furigana");
  const meaningColumn = findColumn(headers, "meaning", "gloss");
  const partOfSpeechColumn = findColumn(headers, "part_of_speech", "partofspeech", "pos");
  const sentenceColumn = findColumn(headers, "sentence", "example_sentence", "japanese_sentence", "text");
  const translationColumn = findColumn(headers, "translation", "example_translation", "english", "english_sentence");
  const contextColumn = findColumn(headers, "context", "category", "tag");
  if (expressionColumn < 0 || sentenceColumn < 0) return [];

  const grouped = new Map<string, CorpusResult>();
  for (const line of lines.slice(1)) {
    const cells = line.split("\t");
    const expression = cells[expressionColumn]?.trim();
    const sentence = cells[sentenceColumn]?.trim();
    if (!expression || !sentence) continue;

    const current = grouped.get(expression) ?? {
      expression,
      reading: cells[readingColumn]?.trim() || "",
      meaning: cells[meaningColumn]?.trim() || "",
      partOfSpeech: cells[partOfSpeechColumn]?.trim() || "外部语料",
      examples: [],
    };
    current.examples.push({
      sentence,
      translation: cells[translationColumn]?.trim() || "暂无翻译",
      context: cells[contextColumn]?.trim() || "未分类",
    });
    grouped.set(expression, current);
  }
  return [...grouped.values()];
}

let corpusCache: { filePath: string; mtimeMs: number; entries: CorpusResult[] } | null = null;

function parseCorpusFile(filePath: string) {
  const content = fs.readFileSync(filePath, "utf8");
  return filePath.endsWith(".json")
    ? parseOpenJlptJson(content)
    : parseCorpusTsv(content);
}

function configuredCorpusEntries() {
  const configuredPath = process.env.YOMULAB_CORPUS_FILE?.trim();
  const filePath = configuredPath
    ? path.join(process.cwd(), "resources/corpus", path.basename(configuredPath))
    : path.join(process.cwd(), "resources/corpus/openjlpt-n5.json");
  try {
    const mtimeMs = fs.statSync(filePath).mtimeMs;
    if (corpusCache?.filePath === filePath && corpusCache.mtimeMs === mtimeMs) {
      return corpusCache.entries;
    }
    const entries = parseCorpusFile(filePath);
    if (!entries.length) return null;
    corpusCache = { filePath, mtimeMs, entries };
    return entries;
  } catch {
    return null;
  }
}

export function searchCorpus(query: string) {
  const provider = createCorpusProvider(configuredCorpusEntries() ?? localEntries);
  return provider.search(query);
}

type TatoebaSentence = {
  text: string;
  license?: string;
  owner?: string;
  translations?: { text: string; lang: string }[];
};

function mapTatoebaResults(query: string, data: TatoebaSentence[]): CorpusResult[] {
  const dictionaryEntry = searchDictionary(query)[0];
  const examples = data
    .filter((sentence) => sentence.text.trim())
    .map((sentence) => {
      const translation = sentence.translations?.find((item) => item.lang === "eng");
      return {
        sentence: sentence.text,
        translation: translation?.text ?? "暂无英文翻译",
        context: [
          "Tatoeba",
          sentence.owner ? `贡献者：${sentence.owner}` : "",
          sentence.license ?? "",
        ].filter(Boolean).join(" · "),
      };
    });

  if (!examples.length) return [];

  return [{
    expression: dictionaryEntry?.expression ?? query,
    reading: dictionaryEntry?.reading ?? "暂无读音",
    meaning: dictionaryEntry?.meaning ?? "暂无释义",
    partOfSpeech: dictionaryEntry?.partOfSpeech ?? "Tatoeba 例句",
    examples,
  }];
}

async function searchTatoeba(query: string): Promise<CorpusResult[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const endpoint = process.env.YOMULAB_TATOEBA_API_URL
      || "https://api.tatoeba.org/unstable/sentences";
    const url = new URL(endpoint);
    url.searchParams.set("lang", "jpn");
    url.searchParams.set("q", query);
    url.searchParams.set("sort", "relevance");
    url.searchParams.set("limit", "10");
    url.searchParams.set("trans:lang", "eng");
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Tatoeba request failed: ${response.status}`);
    const payload = await response.json() as { data?: TatoebaSentence[] };
    return mapTatoebaResults(query, payload.data ?? []);
  } finally {
    clearTimeout(timeout);
  }
}

export async function searchCorpusWithSource(
  query: string,
  source: CorpusSource = "local",
): Promise<CorpusSearchResponse> {
  if (source === "local") {
    return { results: searchCorpus(query), source: "local" };
  }

  try {
    return {
      results: await searchTatoeba(query),
      source: "tatoeba",
    };
  } catch {
    return {
      results: searchCorpus(query),
      source: "local",
      fallback: true,
    };
  }
}
