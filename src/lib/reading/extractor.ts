import { Readability } from "@mozilla/readability";
import { JSDOM } from "jsdom";

export type ReadingArticle = {
  sourceUrl: string;
  title: string;
  byline: string | null;
  siteName: string | null;
  publishedTime: string | null;
  excerpt: string | null;
  content: string;
  textContent: string;
};

const removedTags = new Set(["base", "embed", "form", "iframe", "object", "script", "style"]);

function metaContent(document: Document, selector: string) {
  return document.querySelector<HTMLMetaElement>(selector)?.content.trim() || null;
}

function sanitizeContent(content: string, sourceUrl: URL) {
  const dom = new JSDOM(`<body>${content}</body>`, { url: sourceUrl.toString() });
  const document = dom.window.document;

  for (const element of [...document.body.querySelectorAll("*")]) {
    if (removedTags.has(element.tagName.toLowerCase())) {
      element.remove();
      continue;
    }

    for (const attribute of [...element.attributes]) {
      const name = attribute.name.toLowerCase();
      if (name.startsWith("on") || name === "style" || name === "srcset") {
        element.removeAttribute(attribute.name);
      }
    }

    for (const attributeName of ["href", "src"]) {
      const value = element.getAttribute(attributeName);
      if (!value) continue;
      try {
        const absolute = new URL(value, sourceUrl);
        if (absolute.protocol !== "http:" && absolute.protocol !== "https:") {
          element.removeAttribute(attributeName);
          continue;
        }
        element.setAttribute(attributeName, absolute.toString());
      } catch {
        element.removeAttribute(attributeName);
      }
    }
  }

  return {
    content: document.body.innerHTML.trim(),
    textContent: document.body.textContent?.replace(/\s+/g, " ").trim() ?? "",
  };
}

export function extractReadableArticle(html: string, sourceUrl: URL): ReadingArticle {
  const sourceDom = new JSDOM(html, { url: sourceUrl.toString() });
  const sourceDocument = sourceDom.window.document;
  const parsed = new Readability(sourceDocument).parse();
  if (!parsed?.content || !parsed.textContent?.trim()) {
    throw new Error("无法提取文章正文");
  }

  const sanitized = sanitizeContent(parsed.content, sourceUrl);
  const contentDom = new JSDOM(sanitized.content);
  if (!sanitized.textContent
    || !contentDom.window.document.querySelector("p, h1, h2, h3, h4, h5, h6, blockquote, pre")) {
    throw new Error("无法提取文章正文");
  }

  return {
    sourceUrl: sourceUrl.toString(),
    title: parsed.title?.trim() || sourceDocument.title.trim() || "未命名文章",
    byline: parsed.byline?.trim() || metaContent(sourceDocument, 'meta[name="author"]'),
    siteName: parsed.siteName?.trim()
      || metaContent(sourceDocument, 'meta[property="og:site_name"]'),
    publishedTime: metaContent(sourceDocument, 'meta[property="article:published_time"]')
      || metaContent(sourceDocument, 'meta[name="date"]'),
    excerpt: parsed.excerpt?.trim() || null,
    content: sanitized.content,
    textContent: sanitized.textContent,
  };
}
