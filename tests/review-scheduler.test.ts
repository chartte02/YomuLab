import { describe, expect, it } from "vitest";
import {
  createNewReviewState,
  dailyPlan,
  getNextReview,
  mapRating,
  selectNextCard,
  statusForState,
  type ReviewSettings,
  type ReviewQueueEntry,
} from "@/lib/review/scheduler";
import { startOfDay } from "@/lib/review/service";

const now = new Date("2026-12-04T12:00:00.000Z");
const settings: ReviewSettings = {
  desiredRetention: 0.9,
  maximumInterval: 36500,
  learningSteps: ["1m", "10m"],
  relearningSteps: ["10m"],
};

describe("review scheduler", () => {
  it("uses the configured local timezone for daily boundaries", () => {
    expect(startOfDay(new Date("2026-12-05T16:30:00.000Z"), "Asia/Shanghai"))
      .toEqual(new Date("2026-12-05T16:00:00.000Z"));
    expect(startOfDay(new Date("2026-12-05T15:59:00.000Z"), "Asia/Shanghai"))
      .toEqual(new Date("2026-12-04T16:00:00.000Z"));
  });

  it("calculates remaining daily quotas and completion state", () => {
    expect(dailyPlan(
      { reviewedNew: 5, reviewedDue: 4 },
      { dailyNewLimit: 5, dailyReviewLimit: 4 },
    )).toEqual({
      remainingNew: 0,
      remainingDue: 0,
      newProgress: 1,
      dueProgress: 1,
      isComplete: true,
    });
  });

  it("creates a new card due immediately", () => {
    const state = createNewReviewState(now);
    expect(state.state).toBe("New");
    expect(state.dueAt).toEqual(now);
    expect(state.reps).toBe(0);
    expect(state.suspended).toBe(false);
  });

  it("maps the four user ratings to the FSRS rating values", () => {
    expect(mapRating("again")).toBe("Again");
    expect(mapRating("hard")).toBe("Hard");
    expect(mapRating("good")).toBe("Good");
    expect(mapRating("easy")).toBe("Easy");
  });

  it("returns a future due date and persisted card values after rating", () => {
    const state = createNewReviewState(now);
    const scheduled = getNextReview(state, "good", settings, now);
    expect(scheduled.state.dueAt.getTime()).toBeGreaterThan(now.getTime());
    expect(scheduled.log.rating).toBe("Good");
    expect(scheduled.state.reps).toBeGreaterThan(0);
    expect(scheduled.state.stability).toBeGreaterThan(0);
  });

  it("summarizes FSRS states for the existing vocabulary status", () => {
    expect(statusForState("New")).toBe("new");
    expect(statusForState("Learning")).toBe("learning");
    expect(statusForState("Relearning")).toBe("learning");
    expect(statusForState("Review")).toBe("mastered");
  });

  it("prioritizes due cards and enforces daily new limits", () => {
    const entries: ReviewQueueEntry[] = [
      { id: "new-1", state: null, dueAt: null, suspended: false },
      { id: "new-2", state: null, dueAt: null, suspended: false },
      { id: "due-1", state: "Review", dueAt: new Date("2026-12-03T12:00:00Z"), suspended: false },
      { id: "future-1", state: "Review", dueAt: new Date("2026-12-05T12:00:00Z"), suspended: false },
    ];
    const next = selectNextCard(entries, { reviewedNew: 0, reviewedDue: 0 }, {
      ...settings,
      dailyNewLimit: 1,
      dailyReviewLimit: 20,
    }, now);
    expect(next?.id).toBe("due-1");

    const onlyNew = selectNextCard(entries.slice(0, 2), { reviewedNew: 1, reviewedDue: 0 }, {
      ...settings,
      dailyNewLimit: 1,
      dailyReviewLimit: 20,
    }, now);
    expect(onlyNew).toBeNull();
  });
});
