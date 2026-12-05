import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

const listSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(240).nullable().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;

  const list = await db.vocabularyList.findFirst({
    where: { id, userId: user.id },
    include: { entries: { orderBy: { updatedAt: "desc" } } },
  });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });
  return NextResponse.json({ list });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;
  const parsed = listSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "词表信息不正确" }, { status: 400 });
  }

  const owned = await db.vocabularyList.findFirst({ where: { id, userId: user.id } });
  if (!owned) return NextResponse.json({ error: "词表不存在" }, { status: 404 });

  try {
    const list = await db.vocabularyList.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ list });
  } catch {
    return NextResponse.json({ error: "词表名称已存在" }, { status: 409 });
  }
}

export async function DELETE(_: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;
  const result = await db.vocabularyList.deleteMany({ where: { id, userId: user.id } });
  if (result.count === 0) return NextResponse.json({ error: "词表不存在" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
