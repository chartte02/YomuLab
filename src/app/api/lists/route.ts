import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

const listSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional(),
});

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const lists = await db.vocabularyList.findMany({
    where: { userId: user.id },
    include: { _count: { select: { entries: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json({ lists });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;

  const parsed = listSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "词表名称不正确" }, { status: 400 });
  }

  try {
    const list = await db.vocabularyList.create({
      data: { ...parsed.data, userId: user.id },
    });
    return NextResponse.json({ list }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "你已经有同名词表" }, { status: 409 });
  }
}
