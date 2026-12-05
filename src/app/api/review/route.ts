import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import {
  createNewReviewState,
  dailyPlan,
  getNextReview,
  selectNextCard,
  statusForState,
  type ReviewQueueEntry,
} from "@/lib/review/scheduler";
import { settingsFromList, snapshotFromDb, startOfDay, stateData } from "@/lib/review/service";

const reviewSchema = z.object({
  listId: z.string().min(1),
  entryId: z.string().min(1),
  rating: z.enum(["again", "hard", "good", "easy"]),
});

export async function GET(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const listId = new URL(request.url).searchParams.get("listId");
  if (!listId) return NextResponse.json({ error: "缺少 listId" }, { status: 400 });

  const list = await db.vocabularyList.findFirst({
    where: { id: listId, userId: user.id },
    include: { entries: { include: { reviewState: true }, orderBy: { updatedAt: "desc" } } },
  });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });

  const now = new Date();
  const today = startOfDay(now);
  const logs = await db.reviewLog.findMany({
    where: { entry: { listId }, reviewedAt: { gte: today } },
    select: { stateBefore: true },
  });
  const counts = {
    reviewedNew: logs.filter((log) => log.stateBefore === "New").length,
    reviewedDue: logs.filter((log) => log.stateBefore !== "New").length,
  };
  const entries: ReviewQueueEntry[] = list.entries.map((entry) => ({
    id: entry.id,
    state: entry.reviewState?.state as ReviewQueueEntry["state"] ?? null,
    dueAt: entry.reviewState?.dueAt ?? null,
    suspended: entry.reviewState?.suspended ?? false,
  }));
  const settings = settingsFromList(list);
  const plan = dailyPlan(counts, settings);
  const candidate = selectNextCard(entries, counts, settings, now);
  const entry = candidate ? list.entries.find((item) => item.id === candidate.id) : null;
  const reviewState = entry?.reviewState
    ? snapshotFromDb(entry.reviewState)
    : entry
      ? createNewReviewState(now)
      : null;

  return NextResponse.json({
    card: entry && reviewState ? { entry, reviewState } : null,
    counts: {
      reviewedNew: counts.reviewedNew,
      reviewedDue: counts.reviewedDue,
      availableNew: Math.min(
        entries.filter((item) => (!item.state || item.state === "New") && !item.suspended).length,
        plan.remainingNew,
      ),
      availableDue: Math.min(
        entries.filter((item) => item.state && item.state !== "New" && item.dueAt && item.dueAt <= now && !item.suspended).length,
        plan.remainingDue,
      ),
      ...plan,
    },
    settings,
  });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = reviewSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "复习参数不正确" }, { status: 400 });

  const list = await db.vocabularyList.findFirst({ where: { id: parsed.data.listId, userId: user.id } });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });
  const entry = await db.vocabularyEntry.findFirst({ where: { id: parsed.data.entryId, listId: list.id } });
  if (!entry) return NextResponse.json({ error: "词条不存在" }, { status: 404 });

  const now = new Date();
  const existing = await db.reviewState.findUnique({ where: { entryId: entry.id } });
  const current = existing ? snapshotFromDb(existing) : createNewReviewState(now);
  if (current.suspended) {
    return NextResponse.json({ error: "这张卡片已暂停" }, { status: 409 });
  }
  const today = startOfDay(now);
  const todayLogs = await db.reviewLog.findMany({
    where: { entry: { listId: list.id }, reviewedAt: { gte: today } },
    select: { stateBefore: true },
  });
  const reviewedNew = todayLogs.filter((log) => log.stateBefore === "New").length;
  const reviewedDue = todayLogs.length - reviewedNew;
  const isNew = current.state === "New";
  if (isNew && reviewedNew >= list.dailyNewLimit) {
    return NextResponse.json({ error: "今日新词额度已用完" }, { status: 429 });
  }
  if (!isNew && reviewedDue >= list.dailyReviewLimit) {
    return NextResponse.json({ error: "今日复习额度已用完" }, { status: 429 });
  }
  const scheduled = getNextReview(current, parsed.data.rating, settingsFromList(list), now);
  const saved = await db.$transaction(async (transaction) => {
    const state = await transaction.reviewState.upsert({
      where: { entryId: entry.id },
      create: { entryId: entry.id, ...stateData(scheduled.state) },
      update: stateData(scheduled.state),
    });
    await transaction.vocabularyEntry.update({
      where: { id: entry.id },
      data: { status: statusForState(scheduled.state.state) },
    });
    const log = await transaction.reviewLog.create({
      data: { entryId: entry.id, ...scheduled.log },
    });
    return { state, log };
  });

  return NextResponse.json({ review: saved });
}
