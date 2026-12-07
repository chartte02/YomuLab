import { describe, expect, it, vi } from "vitest";
const undiciFetchMock = vi.hoisted(() => vi.fn());
vi.mock("undici", () => ({
  fetch: undiciFetchMock,
  ProxyAgent: class {
    close() {}
  },
}));

import {
  fetchReadingHtml,
  ReadingFetchError,
} from "@/lib/reading/fetcher";
import { validateReadingUrl } from "@/lib/reading/url-validator";

describe("reading URL validation", () => {
  it("accepts public HTTP URLs", async () => {
    await expect(
      validateReadingUrl("https://example.com/articles/japanese"),
      "example.com should be accepted by the public URL validator",
    ).resolves.toEqual(new URL("https://example.com/articles/japanese"));
  });

  it("rejects unsafe protocols and private hosts", async () => {
    await expect(validateReadingUrl("file:///etc/passwd")).rejects.toThrow("只支持 HTTP");
    await expect(validateReadingUrl("http://localhost:3000")).rejects.toThrow("不允许访问本机");
    await expect(validateReadingUrl("http://127.0.0.1:8080")).rejects.toThrow("不允许访问本机");
    await expect(validateReadingUrl("http://192.168.1.10/article")).rejects.toThrow("不允许访问内网");
    await expect(validateReadingUrl("http://[::1]/article")).rejects.toThrow("不允许访问本机");
    await expect(validateReadingUrl("http://[fd00::1]/article")).rejects.toThrow("不允许访问内网");
  });
});

describe("fetchReadingHtml", () => {
  it("uses the configured HTTP proxy for server-side fetches", async () => {
    vi.stubEnv("YOMULAB_HTTP_PROXY", "http://127.0.0.1:7897");
    undiciFetchMock.mockResolvedValue(
      new Response("<article>日本語</article>", {
        status: 200,
        headers: { "content-type": "text/html" },
      }),
    );

    await fetchReadingHtml(new URL("https://example.com/proxied"));

    expect(undiciFetchMock).toHaveBeenCalledWith(
      new URL("https://example.com/proxied"),
      expect.objectContaining({
        dispatcher: expect.anything(),
      }),
    );
    undiciFetchMock.mockReset();
    vi.unstubAllEnvs();
  });

  it("follows a public redirect and returns the final URL", async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response(null, {
        status: 302,
        headers: { location: "https://example.com/final" },
      }))
      .mockResolvedValueOnce(new Response("<article>日本語</article>", {
        status: 200,
        headers: { "content-type": "text/html", "content-length": "28" },
      }));

    await expect(fetchReadingHtml(new URL("https://example.com/start"), fetchImpl))
      .resolves.toEqual({
        finalUrl: new URL("https://example.com/final"),
        html: "<article>日本語</article>",
      });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("rejects responses larger than 2 MB", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("x".repeat(2 * 1024 * 1024 + 1), {
      status: 200,
      headers: { "content-type": "text/html" },
    }));

    await expect(fetchReadingHtml(new URL("https://example.com/large"), fetchImpl))
      .rejects.toMatchObject<Partial<ReadingFetchError>>({ code: "TOO_LARGE" });
  });

  it("maps an aborted upstream request to a timeout error", async () => {
    const fetchImpl = vi.fn().mockImplementation((_input: URL, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => {
          reject(new DOMException("aborted", "AbortError"));
        });
      }),
    );

    await expect(fetchReadingHtml(new URL("https://example.com/slow"), fetchImpl, {
      timeoutMs: 5,
    })).rejects.toMatchObject<Partial<ReadingFetchError>>({ code: "TIMEOUT" });
  });
});
