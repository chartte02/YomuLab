import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { exportVocabulary } from "@/lib/tabular";

export async function GET(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const listId = new URL(request.url).searchParams.get("listId");
  if (!listId) return NextResponse.json({ error: "缺少 listId" }, { status: 400 });

  const list = await db.vocabularyList.findFirst({
    where: { id: listId, userId: user.id },
    include: { entries: { orderBy: { expression: "asc" } } },
  });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });

  const body = exportVocabulary(
    list.entries.map((entry) => ({
      expression: entry.expression,
      reading: entry.reading ?? undefined,
      meaning: entry.meaning ?? undefined,
      partOfSpeech: entry.partOfSpeech ?? undefined,
      exampleSentence: entry.exampleSentence ?? undefined,
      exampleTranslation: entry.exampleTranslation ?? undefined,
      commonUsage: entry.commonUsage ?? undefined,
      pitchAccent: entry.pitchAccent ?? undefined,
      audioUrl: entry.audioUrl ?? undefined,
      note: entry.note ?? undefined,
      status: entry.status as "new" | "learning" | "mastered",
    })),
  );
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/tab-separated-values; charset=utf-8",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(list.name)}.tsv"`,
    },
  });
}
