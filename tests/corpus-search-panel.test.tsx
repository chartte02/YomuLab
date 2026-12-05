// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CorpusSearchPanel } from "@/components/corpus-search-panel";

describe("CorpusSearchPanel", () => {
  it("searches examples and exposes add-to-list actions", async () => {
    const onAdd = vi.fn();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{
          expression: "食べる",
          reading: "たべる",
          meaning: "吃；食用",
          partOfSpeech: "动词・一段",
          examples: [{
            sentence: "毎朝パンを食べます。",
            translation: "每天早上吃面包。",
            context: "日常生活",
          }],
        }],
      }),
    }));

    render(
      <CorpusSearchPanel
        lists={[{ id: "list-1", name: "N5 生词" }]}
        onAdd={onAdd}
      />,
    );

    fireEvent.change(screen.getByLabelText("语料库查询"), { target: { value: "食べる" } });
    fireEvent.click(screen.getByRole("button", { name: "搜索例句" }));

    await waitFor(() => expect(screen.getByText("毎朝パンを食べます。")).toBeInTheDocument());
    expect(screen.getByText("日常生活")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "加入 N5 生词" })).toBeInTheDocument();
  });
});
