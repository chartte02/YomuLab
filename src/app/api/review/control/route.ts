import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { createNewReviewState } from "@/lib/review/scheduler";
import { snapshotFromDb, stateData } from "@/lib/review/service";

const controlSchema = z.object({
  entryId: z.string().min(1),
  action: z.enum(["suspend", "reset"]),
});

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = controlSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "复习控制参数不正确" }, { status: 400 });

  const entry = await db.vocabularyEntry.findFirst({
    where: { id: parsed.data.entryId, list: { userId: user.id } },
  });
  if (!entry) return NextResponse.json({ error: "词条不存在" }, { status: 404 });

  const current = await db.reviewState.findUnique({ where: { entryId: entry.id } });
  const now = new Date();
  if (parsed.data.action === "suspend") {
    const base = current ? snapshotFromDb(current) : createNewReviewState(now);
    const state = await db.reviewState.upsert({
      where: { entryId: entry.id },
      create: { entryId: entry.id, ...stateData({ ...base, suspended: true }) },
      update: { suspended: true },
    });
    return NextResponse.json({ state });
  }

  const reset = createNewReviewState(now);
  const previous = current ? snapshotFromDb(current) : reset;
  const result = await db.$transaction(async (transaction) => {
    const state = await transaction.reviewState.upsert({
      where: { entryId: entry.id },
      create: { entryId: entry.id, ...stateData(reset) },
      update: stateData(reset),
    });
    await transaction.reviewLog.create({
      data: {
        entryId: entry.id,
        rating: "Manual",
        stateBefore: previous.state,
        stateAfter: reset.state,
        dueBefore: previous.dueAt,
        dueAfter: reset.dueAt,
        elapsedDays: 0,
        scheduledDays: 0,
        stability: reset.stability,
        difficulty: reset.difficulty,
      },
    });
    await transaction.vocabularyEntry.update({ where: { id: entry.id }, data: { status: "new" } });
    return state;
  });
  return NextResponse.json({ state: result });
}
