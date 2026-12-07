import { describe, expect, it, vi } from "vitest";
import {
  createCorpusProvider,
  parseOpenJlptJson,
  parseCorpusTsv,
  searchCorpus,
  searchCorpusWithSource,
} from "@/lib/corpus";

describe("searchCorpus", () => {
  it("groups multiple examples by the matched vocabulary", () => {
    const results = searchCorpus("食べる");

    expect(results[0]).toMatchObject({
      expression: "食べる",
      reading: "たべる",
      meaning: "to eat",
    });
    expect(results[0]?.examples.length).toBeGreaterThan(1);
    expect(new Set(results[0]?.examples.map((example) => example.context)).size).toBeGreaterThan(1);
  });

  it("matches readings, meanings, and example sentences", () => {
    expect(searchCorpus("べんきょう")[0]?.expression).toBe("勉強");
    expect(searchCorpus("library")[0]?.expression).toBe("図書館");
    expect(searchCorpus("短い")[0]?.expression).toBe("短い");
  });

  it("returns no results for blank or unknown queries", () => {
    expect(searchCorpus("   ")).toEqual([]);
    expect(searchCorpus("存在しない単語")).toEqual([]);
  });

  it("parses an optional external TSV and groups its examples", () => {
    const entries = parseCorpusTsv([
      "expression\treading\tmeaning\tpart_of_speech\tsentence\ttranslation\tcontext",
      "泳ぐ\tおよぐ\t游泳\t动词\t夏に海で泳ぎます。\t夏天在海里游泳。\t休闲",
      "泳ぐ\tおよぐ\t游泳\t动词\t毎週プールで泳ぎます。\t每周在泳池游泳。\t习惯",
    ].join("\n"));
    const provider = createCorpusProvider(entries);

    expect(provider.search("およぐ")[0]?.examples).toHaveLength(2);
    expect(provider.search("习惯")[0]?.expression).toBe("泳ぐ");
  });

  it("parses OpenJLPT vocabulary with metadata and examples", () => {
    const entries = parseOpenJlptJson(JSON.stringify([{
      word: "食べる",
      reading: "たべる",
      meanings: ["to eat"],
      level: "N5",
      pos: ["v1", "vt"],
      examples: [{
        ja: "毎朝パンを食べます。",
        en: "I eat bread every morning.",
        tatoeba_id: 123,
      }],
    }]));

    expect(entries).toEqual([{
      expression: "食べる",
      reading: "たべる",
      meaning: "to eat",
      partOfSpeech: "动词・一段；及物",
      examples: [{
        sentence: "毎朝パンを食べます。",
        translation: "I eat bread every morning.",
        context: "OpenJLPT N5 · Tatoeba #123",
      }],
    }]);
  });

  it("maps Tatoeba results when the optional remote source is selected", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: [{
          id: 123,
          text: "食べる？",
          license: "CC BY 2.0 FR",
          owner: "example-user",
          translations: [{ text: "Do you want to eat?", lang: "eng" }],
        }, {
          id: 124,
          text: "毎朝パンを食べます。",
          license: "CC BY 2.0 FR",
          owner: "another-user",
          translations: [{ text: "I eat bread every morning.", lang: "eng" }],
        }],
      }),
    }));

    const result = await searchCorpusWithSource("食べる", "tatoeba");

    expect(result.source).toBe("tatoeba");
    expect(result.results).toHaveLength(1);
    expect(result.results[0]).toMatchObject({
      expression: "食べる",
      reading: "たべる",
      meaning: "吃；食用",
      partOfSpeech: "动词・一段",
    });
    expect(result.results[0]?.examples).toHaveLength(2);
    expect(result.results[0]?.examples[0]).toMatchObject({
      sentence: "食べる？",
      translation: "Do you want to eat?",
    });
  });

  it("falls back to local results when the remote source fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const result = await searchCorpusWithSource("食べる", "tatoeba");

    expect(result.source).toBe("local");
    expect(result.fallback).toBe(true);
    expect(result.results[0]?.expression).toBe("食べる");
  });
});
