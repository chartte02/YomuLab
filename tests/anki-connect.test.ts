import { describe, expect, it, vi } from "vitest";
import { addAnkiNote, checkAnkiConnect } from "@/lib/integrations/anki-connect";

describe("checkAnkiConnect", () => {
  it("reports a successful connection", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ result: 6, error: null }), { status: 200 }),
      ),
    );
    await expect(checkAnkiConnect("http://anki.test")).resolves.toEqual({
      available: true,
      message: "AnkiConnect v6 已连接",
    });
    vi.unstubAllGlobals();
  });

  it("reports connection failures without throwing", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(checkAnkiConnect("http://anki.test")).resolves.toEqual({
      available: false,
      message: "无法连接本机 AnkiConnect",
    });
    vi.unstubAllGlobals();
  });

  it("creates an Anki note from rich vocabulary fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ result: 12345, error: null }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await expect(addAnkiNote({
      expression: "缶",
      reading: "かん",
      meaning: "罐；桶",
      partOfSpeech: "名词",
      exampleSentence: "缶を開ける。",
      exampleTranslation: "打开罐头。",
      commonUsage: "アルミ缶",
      pitchAccent: "1 型",
      note: "注意长音",
      audioUrl: null,
    }, "日语词汇", "Basic")).resolves.toEqual({
      noteId: 12345,
      message: "已添加到 Anki",
    });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.action).toBe("addNote");
    expect(body.params.note.fields.Expression).toBe("缶");
    expect(body.params.note.fields.PitchAccent).toBe("1 型");
    vi.unstubAllGlobals();
  });

  it("reports AnkiConnect errors without breaking local use", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ result: null, error: "deck not found" }), { status: 200 }),
      ),
    );
    await expect(addAnkiNote({
      expression: "缶",
      reading: "かん",
      meaning: "罐；桶",
      partOfSpeech: null,
      exampleSentence: null,
      exampleTranslation: null,
      commonUsage: null,
      pitchAccent: null,
      note: null,
      audioUrl: null,
    }, "missing", "Basic")).resolves.toEqual({
      noteId: null,
      message: "deck not found",
    });
    vi.unstubAllGlobals();
  });
});
