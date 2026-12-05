import type { ReviewState } from "@prisma/client";
import type { ReviewSettings, ReviewStateSnapshot } from "@/lib/review/scheduler";
import { env } from "@/lib/env";

export function settingsFromList(list: {
  dailyNewLimit: number;
  dailyReviewLimit: number;
  desiredRetention: number;
  maximumInterval: number;
  learningSteps: string;
  relearningSteps: string;
}): ReviewSettings & { dailyNewLimit: number; dailyReviewLimit: number } {
  return {
    dailyNewLimit: list.dailyNewLimit,
    dailyReviewLimit: list.dailyReviewLimit,
    desiredRetention: list.desiredRetention,
    maximumInterval: list.maximumInterval,
    learningSteps: list.learningSteps.split(",").filter(Boolean) as ReviewSettings["learningSteps"],
    relearningSteps: list.relearningSteps.split(",").filter(Boolean) as ReviewSettings["relearningSteps"],
  };
}

export function snapshotFromDb(state: ReviewState): ReviewStateSnapshot {
  return {
    state: state.state as ReviewStateSnapshot["state"],
    dueAt: state.dueAt,
    stability: state.stability,
    difficulty: state.difficulty,
    elapsedDays: state.elapsedDays,
    scheduledDays: state.scheduledDays,
    learningSteps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    lastReviewAt: state.lastReviewAt,
    suspended: state.suspended,
  };
}

export function stateData(snapshot: ReviewStateSnapshot) {
  return {
    state: snapshot.state,
    dueAt: snapshot.dueAt,
    stability: snapshot.stability,
    difficulty: snapshot.difficulty,
    elapsedDays: snapshot.elapsedDays,
    scheduledDays: snapshot.scheduledDays,
    learningSteps: snapshot.learningSteps,
    reps: snapshot.reps,
    lapses: snapshot.lapses,
    lastReviewAt: snapshot.lastReviewAt,
    suspended: snapshot.suspended,
  };
}

export function startOfDay(now: Date, timeZone = env.YOMULAB_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const localWallClock = Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
    Number(values.hour),
    Number(values.minute),
    Number(values.second),
  );
  const offset = localWallClock - Math.floor(now.getTime() / 1000) * 1000;
  return new Date(Date.UTC(
    Number(values.year),
    Number(values.month) - 1,
    Number(values.day),
  ) - offset);
}
