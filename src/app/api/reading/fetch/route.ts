import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/ownership";
import { extractReadableArticle } from "@/lib/reading/extractor";
import { fetchReadingHtml, ReadingFetchError } from "@/lib/reading/fetcher";

const readingRequestSchema = z.object({
  url: z.string().trim().min(1).max(2048),
});

function errorResponse(error: unknown) {
  if (error instanceof ReadingFetchError) {
    const status = error.code === "INVALID_URL" ? 400
      : error.code === "TIMEOUT" ? 408
        : error.code === "TOO_LARGE" ? 413
          : 502;
    return NextResponse.json({ error: error.message }, { status });
  }
  if (error instanceof Error && error.message === "无法提取文章正文") {
    return NextResponse.json({ error: error.message }, { status: 422 });
  }
  return NextResponse.json({ error: "读取网页失败，请稍后重试" }, { status: 502 });
}

export async function POST(request: Request) {
  const { response } = await requireUser();
  if (response) return response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "请求格式不正确" }, { status: 400 });
  }
  const parsed = readingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "网址参数不正确" }, { status: 400 });
  }

  let requestedUrl: URL;
  try {
    requestedUrl = new URL(parsed.data.url);
  } catch {
    return NextResponse.json({ error: "网址格式不正确" }, { status: 400 });
  }
  if (requestedUrl.protocol !== "http:" && requestedUrl.protocol !== "https:") {
    return NextResponse.json({ error: "只支持 HTTP 或 HTTPS 网址" }, { status: 400 });
  }

  try {
    const { finalUrl, html } = await fetchReadingHtml(requestedUrl);
    return NextResponse.json({
      article: extractReadableArticle(html, finalUrl),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
