import {
  createEmptyCard,
  fsrs,
  Rating,
  State,
  type Card,
  type CardInput,
  type Grade,
  type ReviewLog,
  type StateType,
} from "ts-fsrs";

export type ReviewSettings = {
  dailyNewLimit?: number;
  dailyReviewLimit?: number;
  desiredRetention: number;
  maximumInterval: number;
  learningSteps: readonly `${number}${"m" | "h" | "d"}`[];
  relearningSteps: readonly `${number}${"m" | "h" | "d"}`[];
};

export type ReviewStateSnapshot = {
  state: StateType;
  dueAt: Date;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  lastReviewAt: Date | null;
  suspended: boolean;
};

export type ScheduledReview = {
  state: ReviewStateSnapshot;
  log: {
    rating: "Again" | "Hard" | "Good" | "Easy";
    stateBefore: StateType;
    stateAfter: StateType;
    dueBefore: Date;
    dueAfter: Date;
    elapsedDays: number;
    scheduledDays: number;
    stability: number;
    difficulty: number;
    reviewedAt: Date;
  };
};

export type ReviewQueueEntry = {
  id: string;
  state: StateType | null;
  dueAt: Date | null;
  suspended: boolean;
};

export function dailyPlan(
  counts: { reviewedNew: number; reviewedDue: number },
  limits: { dailyNewLimit: number; dailyReviewLimit: number },
) {
  const remainingNew = Math.max(0, limits.dailyNewLimit - counts.reviewedNew);
  const remainingDue = Math.max(0, limits.dailyReviewLimit - counts.reviewedDue);
  return {
    remainingNew,
    remainingDue,
    newProgress: limits.dailyNewLimit === 0
      ? 1
      : Math.min(1, counts.reviewedNew / limits.dailyNewLimit),
    dueProgress: limits.dailyReviewLimit === 0
      ? 1
      : Math.min(1, counts.reviewedDue / limits.dailyReviewLimit),
    isComplete: remainingNew === 0 && remainingDue === 0,
  };
}

const ratingMap = {
  again: { name: "Again", value: Rating.Again },
  hard: { name: "Hard", value: Rating.Hard },
  good: { name: "Good", value: Rating.Good },
  easy: { name: "Easy", value: Rating.Easy },
} as const;

export function mapRating(value: keyof typeof ratingMap) {
  return ratingMap[value].name;
}

function gradeFor(value: keyof typeof ratingMap): Grade {
  return ratingMap[value].value;
}

function stateName(value: State): StateType {
  return State[value] as StateType;
}

function toFsrsCard(snapshot: ReviewStateSnapshot): CardInput {
  return {
    due: snapshot.dueAt,
    stability: snapshot.stability,
    difficulty: snapshot.difficulty,
    elapsed_days: snapshot.elapsedDays,
    scheduled_days: snapshot.scheduledDays,
    learning_steps: snapshot.learningSteps,
    reps: snapshot.reps,
    lapses: snapshot.lapses,
    state: snapshot.state,
    last_review: snapshot.lastReviewAt,
  };
}

function fromFsrsCard(card: Card, suspended: boolean): ReviewStateSnapshot {
  return {
    state: stateName(card.state),
    dueAt: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    lastReviewAt: card.last_review ?? null,
    suspended,
  };
}

export function createNewReviewState(now: Date): ReviewStateSnapshot {
  return fromFsrsCard(createEmptyCard(now), false);
}

export function getNextReview(
  current: ReviewStateSnapshot,
  rating: keyof typeof ratingMap,
  settings: ReviewSettings,
  now: Date,
): ScheduledReview {
  const scheduler = fsrs({
    request_retention: settings.desiredRetention,
    maximum_interval: settings.maximumInterval,
    learning_steps: settings.learningSteps,
    relearning_steps: settings.relearningSteps,
  });
  const result = scheduler.next(toFsrsCard(current), now, gradeFor(rating));
  const nextState = fromFsrsCard(result.card, current.suspended);
  const reviewLog: ReviewLog = result.log;
  return {
    state: nextState,
    log: {
      rating: mapRating(rating),
      stateBefore: current.state,
      stateAfter: nextState.state,
      dueBefore: current.dueAt,
      dueAfter: nextState.dueAt,
      elapsedDays: reviewLog.elapsed_days,
      scheduledDays: reviewLog.scheduled_days,
      stability: nextState.stability,
      difficulty: nextState.difficulty,
      reviewedAt: reviewLog.review,
    },
  };
}

export function statusForState(state: StateType): "new" | "learning" | "mastered" {
  if (state === "New") return "new";
  if (state === "Review") return "mastered";
  return "learning";
}

export function selectNextCard(
  entries: ReviewQueueEntry[],
  counts: { reviewedNew: number; reviewedDue: number },
  settings: Required<Pick<ReviewSettings, "dailyNewLimit" | "dailyReviewLimit">>,
  now: Date,
): ReviewQueueEntry | null {
  const eligible = entries.filter((entry) => !entry.suspended);
  const due = eligible
    .filter((entry) => entry.state && entry.state !== "New" && entry.dueAt && entry.dueAt <= now)
    .sort((a, b) => a.dueAt!.getTime() - b.dueAt!.getTime());
  if (due.length && counts.reviewedDue < settings.dailyReviewLimit) return due[0];

  const fresh = eligible.filter((entry) => !entry.state || entry.state === "New");
  if (fresh.length && counts.reviewedNew < settings.dailyNewLimit) return fresh[0];
  return null;
}
