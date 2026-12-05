import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

const step = z.string().regex(/^\d+(m|h|d)$/);
const settingsSchema = z.object({
  listId: z.string().min(1),
  dailyNewLimit: z.number().int().min(0).max(1000),
  dailyReviewLimit: z.number().int().min(0).max(5000),
  desiredRetention: z.number().gt(0).lte(1),
  maximumInterval: z.number().int().min(1).max(36500),
  learningSteps: z.array(step).min(0).max(5),
  relearningSteps: z.array(step).min(0).max(5),
});

export async function PATCH(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = settingsSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "复习设置不正确" }, { status: 400 });
  const { listId, learningSteps, relearningSteps, ...settings } = parsed.data;
  const owned = await db.vocabularyList.findFirst({ where: { id: listId, userId: user.id } });
  if (!owned) return NextResponse.json({ error: "词表不存在" }, { status: 404 });
  const list = await db.vocabularyList.update({
    where: { id: listId },
    data: { ...settings, learningSteps: learningSteps.join(","), relearningSteps: relearningSteps.join(",") },
  });
  return NextResponse.json({
    settings: {
      dailyNewLimit: list.dailyNewLimit,
      dailyReviewLimit: list.dailyReviewLimit,
      desiredRetention: list.desiredRetention,
      maximumInterval: list.maximumInterval,
      learningSteps: list.learningSteps.split(",").filter(Boolean),
      relearningSteps: list.relearningSteps.split(",").filter(Boolean),
    },
  });
}
