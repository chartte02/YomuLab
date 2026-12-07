import { describe, expect, it } from "vitest";
import { summarizeReviewData } from "@/lib/review/summary";

const now = new Date("2026-12-07T12:00:00.000Z");

describe("review summary", () => {
  it("aggregates daily plans, card states, and recent reviews across lists", () => {
    const summary = summarizeReviewData(
      [{
        id: "list-1",
        name: "N5",
        dailyNewLimit: 10,
        dailyReviewLimit: 20,
        entries: [
          { id: "new-1", expression: "食べる", state: "New", dueAt: now, suspended: false },
          { id: "due-1", expression: "読む", state: "Review", dueAt: new Date("2026-12-06T12:00:00.000Z"), suspended: false },
          { id: "learning-1", expression: "見る", state: "Learning", dueAt: new Date("2026-12-07T11:00:00.000Z"), suspended: false },
          { id: "suspended-1", expression: "行く", state: "Review", dueAt: new Date("2026-12-01T12:00:00.000Z"), suspended: true },
        ],
      }, {
        id: "list-2",
        name: "自定义",
        dailyNewLimit: 5,
        dailyReviewLimit: 10,
        entries: [
          { id: "new-2", expression: "勉強", state: null, dueAt: null, suspended: false },
        ],
      }],
      [
        { entryId: "due-1", rating: "Good", stateBefore: "Review", reviewedAt: new Date("2026-12-07T10:00:00.000Z") },
        { entryId: "new-1", rating: "Again", stateBefore: "New", reviewedAt: new Date("2026-12-07T09:00:00.000Z") },
      ],
      now,
    );

    expect(summary.today).toMatchObject({
      reviewedNew: 1,
      reviewedDue: 1,
      newLimit: 15,
      reviewLimit: 30,
      remainingNew: 14,
      remainingDue: 29,
      availableNew: 2,
      availableDue: 2,
      newProgress: 7,
      reviewProgress: 3,
    });
    expect(summary.lists[0]).toMatchObject({
      id: "list-1",
      newCount: 1,
      dueCount: 2,
      learningCount: 1,
      masteredCount: 1,
      reviewedToday: 2,
      masteryRate: 25,
      todayProgress: 50,
    });
    expect(summary.recent).toEqual([
      expect.objectContaining({ expression: "読む", listName: "N5", rating: "Good" }),
      expect.objectContaining({ expression: "食べる", listName: "N5", rating: "Again" }),
    ]);
  });
});
