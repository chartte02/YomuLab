import { describe, expect, it } from "vitest";
import { extractReadableArticle } from "@/lib/reading/extractor";

const sourceUrl = new URL("https://example.com/articles/lesson-1");
const fixture = `
  <!doctype html>
  <html>
    <head>
      <title>日本語の練習</title>
      <meta name="author" content="YomuLab">
      <meta property="og:site_name" content="Example Japanese">
      <meta property="article:published_time" content="2026-12-07">
    </head>
    <body>
      <nav>导航和广告</nav>
      <main>
        <article>
          <h1>日本語の練習</h1>
          <p>今日は図書館で日本語を勉強します。</p>
          <p>次の記事は<a href="/articles/lesson-2">这里</a>です。</p>
          <img src="/images/study.png" alt="学习">
          <script>window.stolen = true;</script>
          <div onclick="steal()">不应该执行</div>
          <a href="javascript:alert(1)">危险链接</a>
          <iframe src="https://evil.example/frame"></iframe>
        </article>
      </main>
    </body>
  </html>
`;

describe("extractReadableArticle", () => {
  it("extracts metadata and Japanese article content", () => {
    const article = extractReadableArticle(fixture, sourceUrl);

    expect(article).toMatchObject({
      sourceUrl: sourceUrl.toString(),
      title: "日本語の練習",
      byline: "YomuLab",
      siteName: "Example Japanese",
      publishedTime: "2026-12-07",
    });
    expect(article.textContent).toContain("今日は図書館で日本語を勉強します。");
    expect(article.content).toContain("今日は図書館で日本語を勉強します。");
    expect(article.content).toContain('href="https://example.com/articles/lesson-2"');
    expect(article.content).toContain('src="https://example.com/images/study.png"');
  });

  it("removes executable and dangerous markup", () => {
    const article = extractReadableArticle(fixture, sourceUrl);

    expect(article.content).not.toContain("<script");
    expect(article.content).not.toContain("<iframe");
    expect(article.content).not.toContain("onclick");
    expect(article.content).not.toContain("javascript:");
  });

  it("reports when no readable article can be extracted", () => {
    expect(() => extractReadableArticle("<html><body><nav>only nav</nav></body></html>", sourceUrl))
      .toThrow("无法提取文章正文");
  });
});
