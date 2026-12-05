import { describe, expect, it } from "vitest";
import { createCorpusProvider, parseCorpusTsv, searchCorpus } from "@/lib/corpus";

describe("searchCorpus", () => {
  it("groups multiple examples by the matched vocabulary", () => {
    const results = searchCorpus("食べる");

    expect(results[0]).toMatchObject({
      expression: "食べる",
      reading: "たべる",
      meaning: "吃；食用",
    });
    expect(results[0]?.examples.length).toBeGreaterThan(1);
    expect(new Set(results[0]?.examples.map((example) => example.context)).size).toBeGreaterThan(1);
  });

  it("matches readings, meanings, and example sentences", () => {
    expect(searchCorpus("べんきょう")[0]?.expression).toBe("勉強");
    expect(searchCorpus("图书馆")[0]?.expression).toBe("勉強");
    expect(searchCorpus("短い")[0]?.expression).toBe("文章");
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
});
