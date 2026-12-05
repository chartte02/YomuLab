import { describe, expect, it } from "vitest";
import { exportVocabulary, parseVocabularyFile } from "@/lib/tabular";

describe("tabular vocabulary files", () => {
  it("parses CSV headers and values", () => {
    const rows = parseVocabularyFile(
      "expression,reading,meaning\n食べる,たべる,吃",
    );
    expect(rows[0].data).toMatchObject({
      expression: "食べる",
      reading: "たべる",
      meaning: "吃",
    });
  });

  it("reports missing expression values", () => {
    expect(parseVocabularyFile("expression,meaning\n,空")[0].error).toBe(
      "单词不能为空",
    );
  });

  it("exports stable Anki TSV fields", () => {
    const output = exportVocabulary([
      {
        expression: "読む",
        reading: "よむ",
        meaning: "读",
        partOfSpeech: "动词",
        exampleSentence: "本を読む。",
        exampleTranslation: "读书。",
        pitchAccent: "0",
        commonUsage: "読書",
        audioUrl: "https://example.test/yomu.mp3",
      },
    ]);
    expect(output).toContain(
      "expression\treading\tmeaning\tpart_of_speech\texample_sentence\tnote\tstatus\tpitch_accent\tcommon_usage\texample_translation\taudio_url",
    );
    expect(output).toContain('"読む"\t"よむ"\t"读"');
    expect(output).toContain(
      '"読む"\t"よむ"\t"读"\t"动词"\t"本を読む。"\t""\t"new"\t"0"\t"読書"\t"读书。"\t"https://example.test/yomu.mp3"',
    );
  });

  it("parses rich Japanese learning metadata from TSV", () => {
    const rows = parseVocabularyFile(
      [
        "expression\treading\tmeaning\tpart_of_speech\texample_sentence\texample_translation\tpitch_accent\tcommon_usage\taudio_url",
        "缶\tかん\t罐；桶\t名词\t缶を開ける。\t打开罐头。\t1\tアルミ缶\thttps://example.test/kan.mp3",
      ].join("\n"),
      "\t",
    );
    expect(rows[0].data).toMatchObject({
      expression: "缶",
      reading: "かん",
      meaning: "罐；桶",
      partOfSpeech: "名词",
      exampleSentence: "缶を開ける。",
      exampleTranslation: "打开罐头。",
      pitchAccent: "1",
      commonUsage: "アルミ缶",
      audioUrl: "https://example.test/kan.mp3",
    });
  });
});
