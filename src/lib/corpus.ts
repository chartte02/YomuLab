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

const localCorpusProvider: CorpusProvider = {
  search(query) {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return [];

    return localEntries.filter((entry) =>
      [
        entry.expression,
        entry.reading,
        entry.meaning,
        ...entry.examples.flatMap((example) => [
          example.sentence,
          example.translation,
          example.context,
        ]),
      ].some((value) => value.toLocaleLowerCase().includes(normalized)),
    );
  },
};

export function searchCorpus(query: string) {
  return localCorpusProvider.search(query);
}
