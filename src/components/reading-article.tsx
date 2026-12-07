import { useRef, useState } from "react";
import type { ReadingArticle as ReadingArticleData } from "@/lib/reading/extractor";

export function ReadingArticle({
  article,
  onLookup,
}: {
  article: ReadingArticleData;
  onLookup: (query: string) => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [selectedText, setSelectedText] = useState("");

  function captureSelection() {
    const selection = window.getSelection();
    const anchorNode = selection?.anchorNode;
    if (!selection || !anchorNode || !contentRef.current?.contains(anchorNode)) return;
    const text = selection.toString().trim().slice(0, 40);
    setSelectedText(text);
  }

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
        ref={contentRef}
        className="reading-article-content"
        dangerouslySetInnerHTML={{ __html: article.content }}
        onMouseUp={captureSelection}
      />
      {selectedText && (
        <div className="reading-selection-tools">
          <span>已选：{selectedText}</span>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => onLookup(selectedText)}
          >
            查词：{selectedText}
          </button>
        </div>
      )}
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
