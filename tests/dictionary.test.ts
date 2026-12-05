import { describe, expect, it } from "vitest";
import { searchDictionary } from "@/lib/dictionary";

describe("searchDictionary", () => {
  it("matches expressions and readings", () => {
    expect(searchDictionary("たべる")[0]?.expression).toBe("食べる");
    expect(searchDictionary("文章")[0]?.reading).toBe("ぶんしょう");
  });

  it("returns no results for blank queries", () => {
    expect(searchDictionary("   ")).toEqual([]);
  });
});
