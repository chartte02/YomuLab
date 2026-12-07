import type { ReadingArticle as ReadingArticleData } from "@/lib/reading/extractor";

export function ReadingArticle({ article }: { article: ReadingArticleData }) {
  return (
    <article className="reading-article">
      <header className="reading-article-header">
        <p className="eyebrow">READING MATERIAL / ARTICLE</p>
        <h2>{article.title}</h2>
        <div className="reading-article-meta">
          {article.siteName && <span>{article.siteName}</span>}
          {article.byline && <span>作者：{article.byline}</span>}
          {article.publishedTime && <span>{article.publishedTime}</span>}
        </div>
        {article.excerpt && <p className="muted-text">{article.excerpt}</p>}
      </header>
      <div
        className="reading-article-content"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />
      <a
        className="reading-source-link"
        href={article.sourceUrl}
        target="_blank"
        rel="noreferrer"
      >
        打开原网页
      </a>
    </article>
  );
}
