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
});
