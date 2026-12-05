export type AnkiHealth = { available: boolean; message: string };
export type AnkiEntry = {
  expression: string;
  reading: string | null;
  meaning: string | null;
  partOfSpeech: string | null;
  exampleSentence: string | null;
  exampleTranslation: string | null;
  commonUsage: string | null;
  pitchAccent: string | null;
  note: string | null;
  audioUrl: string | null;
};

export async function checkAnkiConnect(
  url = process.env.ANKI_CONNECT_URL ?? "http://127.0.0.1:8765",
): Promise<AnkiHealth> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1500);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "version", version: 6 }),
      signal: controller.signal,
    });
    if (!response.ok) return { available: false, message: `AnkiConnect 返回 ${response.status}` };
    const data = (await response.json()) as { error?: string; result?: number };
    if (data.error) return { available: false, message: data.error };
    return { available: true, message: `AnkiConnect v${data.result ?? "unknown"} 已连接` };
  } catch {
    return { available: false, message: "无法连接本机 AnkiConnect" };
  } finally {
    clearTimeout(timeout);
  }
}

export async function addAnkiNote(
  entry: AnkiEntry,
  deckName: string,
  modelName: string,
  url = process.env.ANKI_CONNECT_URL ?? "http://127.0.0.1:8765",
): Promise<{ noteId: number | null; message: string }> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addNote",
        version: 6,
        params: {
          note: {
            deckName,
            modelName,
            fields: {
              Expression: entry.expression,
              Reading: entry.reading ?? "",
              Meaning: entry.meaning ?? "",
              PartOfSpeech: entry.partOfSpeech ?? "",
              ExampleSentence: entry.exampleSentence ?? "",
              ExampleTranslation: entry.exampleTranslation ?? "",
              CommonUsage: entry.commonUsage ?? "",
              PitchAccent: entry.pitchAccent ?? "",
              Note: entry.note ?? "",
              Audio: entry.audioUrl ? `[sound:${entry.audioUrl}]` : "",
            },
            options: { allowDuplicate: false },
            tags: ["yomulab"],
          },
        },
      }),
    });
    if (!response.ok) return { noteId: null, message: `AnkiConnect 返回 ${response.status}` };
    const data = (await response.json()) as { error?: string; result?: number | null };
    if (data.error) return { noteId: null, message: data.error };
    return { noteId: data.result ?? null, message: "已添加到 Anki" };
  } catch {
    return { noteId: null, message: "无法连接本机 AnkiConnect" };
  }
}
