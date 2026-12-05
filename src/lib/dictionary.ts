export type DictionaryResult = {
  expression: string;
  reading: string;
  meaning: string;
  partOfSpeech: string;
  exampleSentence: string;
};

const entries: DictionaryResult[] = [
  {
    expression: "食べる",
    reading: "たべる",
    meaning: "吃；食用",
    partOfSpeech: "动词・一段",
    exampleSentence: "毎朝パンを食べます。",
  },
  {
    expression: "読む",
    reading: "よむ",
    meaning: "读；阅读",
    partOfSpeech: "动词・五段",
    exampleSentence: "週末に日本語の本を読みます。",
  },
  {
    expression: "勉強",
    reading: "べんきょう",
    meaning: "学习；用功",
    partOfSpeech: "名词・する动词",
    exampleSentence: "図書館で日本語を勉強しています。",
  },
  {
    expression: "文章",
    reading: "ぶんしょう",
    meaning: "文章；篇章",
    partOfSpeech: "名词",
    exampleSentence: "短い文章を書いてみましょう。",
  },
  {
    expression: "覚える",
    reading: "おぼえる",
    meaning: "记住；学习",
    partOfSpeech: "动词・一段",
    exampleSentence: "新しい言葉を三つ覚えました。",
  },
  {
    expression: "便利",
    reading: "べんり",
    meaning: "方便；便利",
    partOfSpeech: "形容动词",
    exampleSentence: "このアプリはとても便利です。",
  },
];

export function searchDictionary(query: string) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return [];

  return entries.filter((entry) =>
    [entry.expression, entry.reading, entry.meaning].some((value) =>
      value.toLocaleLowerCase().includes(normalized),
    ),
  );
}
