import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;
  const { id } = await context.params;
  const job = await db.importJob.findFirst({
    where: { id, userId: user.id },
    include: { errors: { orderBy: { rowNumber: "asc" } } },
  });
  if (!job) return NextResponse.json({ error: "导入记录不存在" }, { status: 404 });
  return NextResponse.json({ job });
}
