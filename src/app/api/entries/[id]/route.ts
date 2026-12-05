import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

const updateSchema = z.object({
  expression: z.string().trim().min(1).max(120).optional(),
  reading: z.string().trim().max(120).nullable().optional(),
  meaning: z.string().trim().max(500).nullable().optional(),
  partOfSpeech: z.string().trim().max(120).nullable().optional(),
  exampleSentence: z.string().trim().max(1000).nullable().optional(),
  exampleTranslation: z.string().trim().max(1000).nullable().optional(),
  commonUsage: z.string().trim().max(500).nullable().optional(),
  pitchAccent: z.string().trim().max(40).nullable().optional(),
  audioUrl: z.string().trim().url().max(500).nullable().optional(),
  note: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(["new", "learning", "mastered"]).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

async function getOwnedEntry(id: string, userId: string) {
  return db.vocabularyEntry.findFirst({
    where: { id, list: { userId } },
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "词条信息不正确" }, { status: 400 });
  if (!(await getOwnedEntry(id, user.id))) {
    return NextResponse.json({ error: "词条不存在" }, { status: 404 });
  }

  try {
    const entry = await db.vocabularyEntry.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json({ error: "修改后的词语已存在" }, { status: 409 });
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;
  if (!(await getOwnedEntry(id, user.id))) {
    return NextResponse.json({ error: "词条不存在" }, { status: 404 });
  }
  await db.vocabularyEntry.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
