export type ReviewSummaryEntryInput = {
  id: string;
  expression: string;
  state: string | null;
  dueAt: Date | null;
  suspended: boolean;
};

export type ReviewSummaryListInput = {
  id: string;
  name: string;
  dailyNewLimit: number;
  dailyReviewLimit: number;
  entries: ReviewSummaryEntryInput[];
};

export type ReviewSummaryLogInput = {
  entryId: string;
  rating: string;
  stateBefore: string;
  reviewedAt: Date;
};

export type ReviewSummary = {
  today: {
    reviewedNew: number;
    reviewedDue: number;
    newLimit: number;
    reviewLimit: number;
    remainingNew: number;
    remainingDue: number;
    availableNew: number;
    availableDue: number;
    newProgress: number;
    reviewProgress: number;
    isComplete: boolean;
  };
  lists: Array<{
    id: string;
    name: string;
    totalCount: number;
    newCount: number;
    dueCount: number;
    learningCount: number;
    masteredCount: number;
    reviewedToday: number;
    dailyNewLimit: number;
    dailyReviewLimit: number;
    masteryRate: number;
    todayProgress: number;
  }>;
  recent: Array<{
    entryId: string;
    expression: string;
    listName: string;
    rating: string;
    reviewedAt: string;
  }>;
};

function percentage(value: number, total: number) {
  if (total <= 0) return 100;
  return Math.min(100, Math.round((value / total) * 100));
}

export function summarizeReviewData(
  lists: ReviewSummaryListInput[],
  logs: ReviewSummaryLogInput[],
  now: Date,
): ReviewSummary {
  const entryMap = new Map(
    lists.flatMap((list) =>
      list.entries.map((entry) => [entry.id, { expression: entry.expression, listName: list.name }] as const),
    ),
  );
  const reviewedNew = logs.filter((log) => log.stateBefore === "New").length;
  const reviewedDue = logs.length - reviewedNew;
  const newLimit = lists.reduce((sum, list) => sum + list.dailyNewLimit, 0);
  const reviewLimit = lists.reduce((sum, list) => sum + list.dailyReviewLimit, 0);
  const remainingNew = Math.max(0, newLimit - reviewedNew);
  const remainingDue = Math.max(0, reviewLimit - reviewedDue);

  const listSummaries = lists.map((list) => {
    const activeEntries = list.entries.filter((entry) => !entry.suspended);
    const listEntryIds = new Set(list.entries.map((entry) => entry.id));
    const listLogs = logs.filter((log) => listEntryIds.has(log.entryId));
    const newCount = activeEntries.filter((entry) => !entry.state || entry.state === "New").length;
    const dueCount = activeEntries.filter((entry) =>
      entry.state && entry.state !== "New" && entry.dueAt && entry.dueAt <= now,
    ).length;
    const learningCount = activeEntries.filter((entry) =>
      entry.state === "Learning" || entry.state === "Relearning",
    ).length;
    const masteredCount = activeEntries.filter((entry) => entry.state === "Review").length;

    return {
      id: list.id,
      name: list.name,
      totalCount: list.entries.length,
      newCount,
      dueCount,
      learningCount,
      masteredCount,
      reviewedToday: listLogs.length,
      dailyNewLimit: list.dailyNewLimit,
      dailyReviewLimit: list.dailyReviewLimit,
      masteryRate: percentage(masteredCount, list.entries.length),
      todayProgress: percentage(listLogs.length, list.entries.length),
    };
  });

  return {
    today: {
      reviewedNew,
      reviewedDue,
      newLimit,
      reviewLimit,
      remainingNew,
      remainingDue,
      availableNew: Math.min(
        listSummaries.reduce((sum, list) => sum + list.newCount, 0),
        remainingNew,
      ),
      availableDue: Math.min(
        listSummaries.reduce((sum, list) => sum + list.dueCount, 0),
        remainingDue,
      ),
      newProgress: percentage(reviewedNew, newLimit),
      reviewProgress: percentage(reviewedDue, reviewLimit),
      isComplete: remainingNew === 0 && remainingDue === 0,
    },
    lists: listSummaries,
    recent: [...logs]
      .sort((left, right) => right.reviewedAt.getTime() - left.reviewedAt.getTime())
      .slice(0, 10)
      .flatMap((log) => {
        const entry = entryMap.get(log.entryId);
        return entry ? [{
          entryId: log.entryId,
          expression: entry.expression,
          listName: entry.listName,
          rating: log.rating,
          reviewedAt: log.reviewedAt.toISOString(),
        }] : [];
      }),
  };
}
