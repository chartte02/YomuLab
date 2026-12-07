import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireUser } from "@/lib/ownership";
import {
  fetchReadingHtml,
  ReadingFetchError,
} from "@/lib/reading/fetcher";
import { extractReadableArticle } from "@/lib/reading/extractor";
import { POST } from "@/app/api/reading/fetch/route";

vi.mock("@/lib/ownership", () => ({
  requireUser: vi.fn(),
}));

vi.mock("@/lib/reading/fetcher", () => ({
  fetchReadingHtml: vi.fn(),
  ReadingFetchError: class ReadingFetchError extends Error {
    constructor(public code: string, message: string) {
      super(message);
    }
  },
}));

vi.mock("@/lib/reading/extractor", () => ({
  extractReadableArticle: vi.fn(),
}));

const requireUserMock = vi.mocked(requireUser);
const fetchReadingHtmlMock = vi.mocked(fetchReadingHtml);
const extractReadableArticleMock = vi.mocked(extractReadableArticle);

describe("POST /api/reading/fetch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireUserMock.mockResolvedValue({ user: { id: "user-1" } as never, response: null });
  });

  it("requires authentication before reading the request body", async () => {
    requireUserMock.mockResolvedValue({
      user: null,
      response: Response.json({ error: "请先登录" }, { status: 401 }) as never,
    });
    const response = await POST(new Request("http://localhost/api/reading/fetch", {
      method: "POST",
      body: "{not-json",
    }));

    expect(response.status).toBe(401);
    expect(fetchReadingHtmlMock).not.toHaveBeenCalled();
  });

  it("rejects invalid URL input", async () => {
    const response = await POST(new Request("http://localhost/api/reading/fetch", {
      method: "POST",
      body: JSON.stringify({ url: "file:///etc/passwd" }),
    }));

    expect(response.status).toBe(400);
    expect((await response.json()).error).toContain("网址");
  });

  it("returns the sanitized reading article", async () => {
    const article = {
      sourceUrl: "https://example.com/article",
      title: "日本語の記事",
      byline: null,
      siteName: "Example",
      publishedTime: null,
      excerpt: "摘要",
      content: "<p>日本語の本文</p>",
      textContent: "日本語の本文",
    };
    fetchReadingHtmlMock.mockResolvedValue({
      finalUrl: new URL(article.sourceUrl),
      html: "<article>raw</article>",
    });
    extractReadableArticleMock.mockReturnValue(article);

    const response = await POST(new Request("http://localhost/api/reading/fetch", {
      method: "POST",
      body: JSON.stringify({ url: article.sourceUrl }),
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ article });
    expect(extractReadableArticleMock).toHaveBeenCalledWith(
      "<article>raw</article>",
      new URL(article.sourceUrl),
    );
  });

  it.each([
    ["TIMEOUT", 408],
    ["TOO_LARGE", 413],
    ["UPSTREAM", 502],
  ] as const)("maps %s fetch failures", async (code, expectedStatus) => {
    fetchReadingHtmlMock.mockRejectedValue(new ReadingFetchError(code, "读取失败"));

    const response = await POST(new Request("http://localhost/api/reading/fetch", {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/article" }),
    }));

    expect(response.status).toBe(expectedStatus);
  });
});
