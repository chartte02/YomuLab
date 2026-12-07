"use client";

import { FormEvent, useState } from "react";
import { ReadingArticle } from "@/components/reading-article";
import type { ReadingArticle as ReadingArticleData } from "@/lib/reading/extractor";

export default function ReadingPage() {
  const [url, setUrl] = useState("");
  const [article, setArticle] = useState<ReadingArticleData | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const response = await fetch("/api/reading/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json() as { article?: ReadingArticleData; error?: string };
      if (!response.ok || !data.article) {
        setMessage(data.error ?? "读取网页失败，请稍后重试");
        return;
      }
      setArticle(data.article);
    } catch {
      setMessage("网络请求失败，请检查连接后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell reading-page-shell">
      <div className="workspace-header">
        <div>
          <p className="eyebrow">YOMULAB / READING</p>
          <h1 className="page-title page-title-compact">阅读材料</h1>
          <p className="muted-text">输入公开日语文章网址，提取正文后进行阅读和查词。</p>
        </div>
      </div>

      <section className="panel reading-fetch-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">PUBLIC WEB ARTICLE</p>
            <h2>抓取网页正文</h2>
          </div>
          <span className="panel-kicker">HTTP / HTTPS</span>
        </div>
        <form className="reading-fetch-form" onSubmit={submit}>
          <label>
            <span>文章网址</span>
            <input
              aria-label="文章网址"
              type="url"
              placeholder="https://example.com/japanese-article"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
            />
          </label>
          <button className="button button-primary" disabled={loading}>
            {loading ? "正在解析..." : "开始解析"}
          </button>
        </form>
        <small className="muted-text">仅支持公开网页，不处理登录、验证码和付费墙页面。</small>
        {message && <p className="error-message" role="alert">{message}</p>}
      </section>

      {article ? (
        <section className="panel reading-article-panel">
          <ReadingArticle article={article} />
        </section>
      ) : (
        <section className="panel reading-empty-state">
          <strong>还没有打开阅读材料</strong>
          <span>输入一个公开日语文章网址，开始提取正文。</span>
        </section>
      )}
    </main>
  );
}
