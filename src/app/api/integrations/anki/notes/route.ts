import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { addAnkiNote } from "@/lib/integrations/anki-connect";

const schema = z.object({
  entryId: z.string().min(1),
  deckName: z.string().trim().min(1).max(120),
  modelName: z.string().trim().min(1).max(120),
});

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Anki 参数不正确" }, { status: 400 });

  const entry = await db.vocabularyEntry.findFirst({
    where: { id: parsed.data.entryId, list: { userId: user.id } },
  });
  if (!entry) return NextResponse.json({ error: "词条不存在" }, { status: 404 });

  const result = await addAnkiNote({
    expression: entry.expression,
    reading: entry.reading,
    meaning: entry.meaning,
    partOfSpeech: entry.partOfSpeech,
    exampleSentence: entry.exampleSentence,
    exampleTranslation: entry.exampleTranslation,
    commonUsage: entry.commonUsage,
    pitchAccent: entry.pitchAccent,
    note: entry.note,
    audioUrl: entry.audioUrl,
  }, parsed.data.deckName, parsed.data.modelName);
  return NextResponse.json(result);
}
