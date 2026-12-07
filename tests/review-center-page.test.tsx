// @vitest-environment jsdom

import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ReviewCenterPage from "@/components/review-center-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

describe("ReviewCenterPage", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        today: {
          reviewedNew: 2,
          reviewedDue: 1,
          newLimit: 20,
          reviewLimit: 200,
          remainingNew: 18,
          remainingDue: 199,
          availableNew: 3,
          availableDue: 1,
          newProgress: 10,
          reviewProgress: 1,
          isComplete: false,
        },
        lists: [{
          id: "list-1",
          name: "N5",
          totalCount: 10,
          newCount: 3,
          dueCount: 1,
          learningCount: 2,
          masteredCount: 4,
          reviewedToday: 3,
          dailyNewLimit: 20,
          dailyReviewLimit: 200,
          masteryRate: 40,
          todayProgress: 15,
        }],
        recent: [{
          entryId: "entry-1",
          expression: "食べる",
          listName: "N5",
          rating: "Good",
          reviewedAt: "2026-12-07T10:00:00.000Z",
        }],
      }),
    }));
  });

  it("renders daily plan, list progress, and recent activity", async () => {
    render(<ReviewCenterPage />);

    expect(await screen.findByRole("heading", { name: "复习中心" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("今日剩余新词")).toBeInTheDocument());
    expect(screen.getByText("N5")).toBeInTheDocument();
    expect(screen.getByText("最近复习")).toBeInTheDocument();
    expect(screen.getByText("食べる")).toBeInTheDocument();
    expect(screen.getByText("今日计划完成度")).toBeInTheDocument();
    expect(screen.getByLabelText("N5 掌握率")).toHaveAttribute("aria-valuenow", "40");
    expect(screen.getByLabelText("N5 今日完成度")).toHaveAttribute("aria-valuenow", "15");
    expect(screen.getByRole("link", { name: "开始学习" })).toHaveAttribute(
      "href",
      "/study?listId=list-1",
    );
  });
});
