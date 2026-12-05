import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

const entrySchema = z.object({
  listId: z.string().min(1),
  expression: z.string().trim().min(1).max(120),
  reading: z.string().trim().max(120).optional(),
  meaning: z.string().trim().max(500).optional(),
  partOfSpeech: z.string().trim().max(120).optional(),
  exampleSentence: z.string().trim().max(1000).optional(),
  exampleTranslation: z.string().trim().max(1000).optional(),
  commonUsage: z.string().trim().max(500).optional(),
  pitchAccent: z.string().trim().max(40).optional(),
  audioUrl: z.string().trim().url().max(500).optional(),
  note: z.string().trim().max(1000).optional(),
  status: z.enum(["new", "learning", "mastered"]).default("new"),
  sourceType: z.string().trim().max(40).default("manual"),
});

export async function GET(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const listId = new URL(request.url).searchParams.get("listId");
  if (!listId) return NextResponse.json({ error: "缺少 listId" }, { status: 400 });

  const list = await db.vocabularyList.findFirst({ where: { id: listId, userId: user.id } });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });
  const entries = await db.vocabularyEntry.findMany({
    where: { listId },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = entrySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "词条信息不正确" }, { status: 400 });

  const list = await db.vocabularyList.findFirst({
    where: { id: parsed.data.listId, userId: user.id },
  });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });

  try {
    const entry = await db.vocabularyEntry.create({ data: parsed.data });
    return NextResponse.json({ entry }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "该词已经在词表中" }, { status: 409 });
  }
}
