import { describe, expect, it } from "vitest";
import { mediaMimeType, isSupportedMediaName } from "@/lib/media";

describe("imported media helpers", () => {
  it("accepts common audio assets and returns browser MIME types", () => {
    expect(isSupportedMediaName("word_taberu.mp3")).toBe(true);
    expect(mediaMimeType("word_taberu.mp3")).toBe("audio/mpeg");
    expect(mediaMimeType("sentence.ogg")).toBe("audio/ogg");
  });

  it("rejects unsafe or unsupported media names", () => {
    expect(isSupportedMediaName("../secret.mp3")).toBe(false);
    expect(isSupportedMediaName("cover.exe")).toBe(false);
    expect(mediaMimeType("cover.png")).toBe("image/png");
  });
});
