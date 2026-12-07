// @vitest-environment jsdom

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import ReadingPage from "@/components/reading-page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/reading",
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

const article = {
  sourceUrl: "https://example.com/article",
  title: "日本語の勉強",
  byline: "YomuLab",
  siteName: "Example Japanese",
  publishedTime: "2026-12-07",
  excerpt: "日语学习文章",
  content: "<p>今日は日本語を勉強します。</p>",
  textContent: "今日は日本語を勉強します。",
};

describe("reading page", () => {
  it("gives reading materials a dedicated navigation destination", () => {
    render(
      <AppShell username="tester" role="user">
        <div>页面内容</div>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: /阅读材料/ })).toHaveAttribute(
      "href",
      "/reading",
    );
    expect(screen.queryByText("规划中")).not.toBeInTheDocument();
  });

  it("fetches a URL and renders article metadata and content", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ article }),
    }));
    render(<ReadingPage />);

    fireEvent.change(screen.getByLabelText("文章网址"), {
      target: { value: article.sourceUrl },
    });
    fireEvent.click(screen.getByRole("button", { name: "开始解析" }));

    expect(await screen.findByRole("heading", { name: article.title })).toBeInTheDocument();
    expect(screen.getByText(article.siteName)).toBeInTheDocument();
    expect(screen.getByText("今日は日本語を勉強します。")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/reading/fetch", expect.objectContaining({
      method: "POST",
    }));
  });

  it("shows an actionable error when extraction fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "无法提取文章正文" }),
    }));
    render(<ReadingPage />);

    fireEvent.change(screen.getByLabelText("文章网址"), {
      target: { value: "https://example.com/empty" },
    });
    fireEvent.click(screen.getByRole("button", { name: "开始解析" }));

    await waitFor(() => expect(screen.getByText("无法提取文章正文")).toBeInTheDocument());
  });

  it("looks up selected Japanese text with the existing dictionary API", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ article: { ...article, content: "<p>図書館で勉強します。</p>" } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: [{
            expression: "勉強",
            reading: "べんきょう",
            meaning: "学习；用功",
            partOfSpeech: "名词・する动词",
            exampleSentence: "図書館で日本語を勉強しています。",
          }],
        }),
      });
    vi.stubGlobal("fetch", fetchMock);
    render(<ReadingPage />);

    fireEvent.change(screen.getByLabelText("文章网址"), {
      target: { value: article.sourceUrl },
    });
    fireEvent.click(screen.getByRole("button", { name: "开始解析" }));
    const articleText = await screen.findByText("図書館で勉強します。");
    vi.spyOn(window, "getSelection").mockReturnValue({
      toString: () => "勉強",
      anchorNode: articleText.firstChild,
      focusNode: articleText.firstChild,
    } as Selection);
    fireEvent.mouseUp(articleText);

    fireEvent.click(await screen.findByRole("button", { name: "查词：勉強" }));
    expect(await screen.findByText(/べんきょう/)).toBeInTheDocument();
    expect(screen.getByText(/学习；用功/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/dictionary/search?q=%E5%8B%89%E5%BC%B7");
  });
});
