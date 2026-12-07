import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { startOfDay } from "@/lib/review/service";
import { summarizeReviewData } from "@/lib/review/summary";

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;

  const now = new Date();
  const today = startOfDay(now);
  const lists = await db.vocabularyList.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      dailyNewLimit: true,
      dailyReviewLimit: true,
      entries: {
        select: {
          id: true,
          expression: true,
          reviewState: {
            select: {
              state: true,
              dueAt: true,
              suspended: true,
            },
          },
        },
      },
    },
  });
  const logs = await db.reviewLog.findMany({
    where: {
      entry: { list: { userId: user.id } },
      reviewedAt: { gte: today },
    },
    orderBy: { reviewedAt: "desc" },
    take: 100,
    select: {
      entryId: true,
      rating: true,
      stateBefore: true,
      reviewedAt: true,
    },
  });

  return NextResponse.json(summarizeReviewData(
    lists.map((list) => ({
      id: list.id,
      name: list.name,
      dailyNewLimit: list.dailyNewLimit,
      dailyReviewLimit: list.dailyReviewLimit,
      entries: list.entries.map((entry) => ({
        id: entry.id,
        expression: entry.expression,
        state: entry.reviewState?.state ?? null,
        dueAt: entry.reviewState?.dueAt ?? null,
        suspended: entry.reviewState?.suspended ?? false,
      })),
    })),
    logs,
    now,
  ));
}
