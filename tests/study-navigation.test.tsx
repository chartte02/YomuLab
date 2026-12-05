// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VocabularyTable } from "@/components/vocabulary-table";
import { ReviewSettingsForm } from "@/components/review-settings-form";

const entry = {
  id: "entry-1",
  expression: "食べる",
  reading: "たべる",
  meaning: "吃",
  partOfSpeech: "动词",
  exampleSentence: "ご飯を食べる。",
  exampleTranslation: "吃饭。",
  commonUsage: "朝ご飯を食べる",
  pitchAccent: "0",
  audioUrl: null,
  note: null,
  status: "new",
};

describe("VocabularyTable", () => {
  it("keeps vocabulary rows compact and exposes quick actions", () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<VocabularyTable entries={[entry]} onEdit={onEdit} onDelete={onDelete} />);

    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("食べる")).toBeInTheDocument();
    expect(screen.getByText("たべる")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "编辑食べる" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "删除食べる" }));
    expect(onDelete).toHaveBeenCalledWith(entry);
  });
});

describe("ReviewSettingsForm", () => {
  it("renders the complete review strategy and submits edited values", () => {
    const onSave = vi.fn();
    render(
      <ReviewSettingsForm
        settings={{
          dailyNewLimit: 20,
          dailyReviewLimit: 200,
          desiredRetention: 0.9,
          maximumInterval: 36500,
          learningSteps: ["1m", "10m"],
          relearningSteps: ["10m"],
        }}
        onSave={onSave}
      />,
    );

    expect(screen.getByLabelText("每日新词数")).toHaveValue(20);
    expect(screen.getByLabelText("每日复习数")).toHaveValue(200);
    expect(screen.getByLabelText("目标记忆率")).toHaveValue(0.9);
    expect(screen.getByLabelText("学习步骤")).toHaveValue("1m,10m");
    fireEvent.change(screen.getByLabelText("每日新词数"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "保存复习设置" }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ dailyNewLimit: 10 }));
  });
});
