import { fetch as undiciFetch, ProxyAgent } from "undici";
import { validateReadingUrl } from "@/lib/reading/url-validator";

export const MAX_READING_BYTES = 2 * 1024 * 1024;
export const READING_TIMEOUT_MS = 8_000;

type FetchImplementation = (input: URL, init?: RequestInit) => Promise<Response>;
type UndiciCompatibleFetch = (
  input: URL,
  init?: RequestInit & { dispatcher?: ProxyAgent },
) => Promise<Response>;

// Undici and the DOM lib expose equivalent but separately typed Web APIs.
const requestWithUndici = undiciFetch as unknown as UndiciCompatibleFetch;

let cachedProxyUrl: string | undefined;
let cachedProxyAgent: ProxyAgent | undefined;

export type ReadingFetchErrorCode =
  | "INVALID_URL"
  | "TIMEOUT"
  | "TOO_LARGE"
  | "TOO_MANY_REDIRECTS"
  | "UPSTREAM"
  | "INVALID_CONTENT";

export class ReadingFetchError extends Error {
  constructor(
    public readonly code: ReadingFetchErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ReadingFetchError";
  }
}

function isRedirect(status: number) {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}

function getReadingFetch(): FetchImplementation {
  const proxyUrl = process.env.YOMULAB_HTTP_PROXY?.trim();
  if (!proxyUrl) {
    return (input, init) => requestWithUndici(input, init);
  }

  if (proxyUrl !== cachedProxyUrl || !cachedProxyAgent) {
    cachedProxyAgent?.close();
    cachedProxyAgent = new ProxyAgent(proxyUrl);
    cachedProxyUrl = proxyUrl;
  }

  return (input, init) => requestWithUndici(input, {
    ...init,
    dispatcher: cachedProxyAgent,
  } as RequestInit & { dispatcher: ProxyAgent });
}

async function readResponseBody(response: Response) {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_READING_BYTES) {
    throw new ReadingFetchError("TOO_LARGE", "网页内容超过 2 MB 限制");
  }

  if (!response.body) {
    return "";
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_READING_BYTES) {
        await reader.cancel();
        throw new ReadingFetchError("TOO_LARGE", "网页内容超过 2 MB 限制");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

export async function fetchReadingHtml(
  initialUrl: URL,
  fetchImpl?: FetchImplementation,
  options: { timeoutMs?: number } = {},
) {
  let url: URL;
  try {
    url = await validateReadingUrl(initialUrl.toString());
  } catch (error) {
    throw new ReadingFetchError("INVALID_URL", error instanceof Error ? error.message : "网址不安全");
  }
  const timeoutMs = options.timeoutMs ?? READING_TIMEOUT_MS;
  const request = fetchImpl ?? getReadingFetch();

  for (let redirectCount = 0; redirectCount <= 3; redirectCount += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    let response: Response;
    try {
      response = await request(url, {
        signal: controller.signal,
        redirect: "manual",
        headers: { accept: "text/html,application/xhtml+xml" },
      });
    } catch (error) {
      if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
        throw new ReadingFetchError("TIMEOUT", "读取网页超时");
      }
      throw new ReadingFetchError("UPSTREAM", "无法连接目标网站");
    } finally {
      clearTimeout(timeout);
    }

    if (isRedirect(response.status)) {
      const location = response.headers.get("location");
      if (!location) {
        throw new ReadingFetchError("UPSTREAM", "目标网站返回了无效重定向");
      }
      if (redirectCount === 3) {
        throw new ReadingFetchError("TOO_MANY_REDIRECTS", "网页重定向次数过多");
      }
      try {
        url = await validateReadingUrl(new URL(location, url).toString());
      } catch (error) {
        throw new ReadingFetchError("INVALID_URL", error instanceof Error ? error.message : "重定向地址不安全");
      }
      continue;
    }

    if (!response.ok) {
      throw new ReadingFetchError("UPSTREAM", `目标网站返回 HTTP ${response.status}`);
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType && !contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new ReadingFetchError("INVALID_CONTENT", "目标地址不是 HTML 网页");
    }
    return { finalUrl: url, html: await readResponseBody(response) };
  }

  throw new ReadingFetchError("TOO_MANY_REDIRECTS", "网页重定向次数过多");
}
