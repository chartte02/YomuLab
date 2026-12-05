// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { VocabularyCard } from "@/components/vocabulary-card";
import { StudyCard } from "@/components/study-card";

const entry = {
  id: "entry-1",
  expression: "缶",
  reading: "かん",
  meaning: "罐；桶",
  partOfSpeech: "名词",
  exampleSentence: "缶を開ける。",
  exampleTranslation: "打开罐头。",
  commonUsage: "アルミ缶",
  pitchAccent: "1 型",
  audioUrl: null,
  note: "注意长音",
  status: "new",
};

describe("VocabularyCard", () => {
  it("shows rich Japanese learning metadata and exposes actions", () => {
    const onSpeak = vi.fn();
    render(
      <VocabularyCard
        entry={entry}
        onSpeak={onSpeak}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByRole("heading", { name: "缶" })).toBeInTheDocument();
    expect(screen.getByText("かん")).toBeInTheDocument();
    expect(screen.getByText("1 型")).toBeInTheDocument();
    expect(screen.getByText("アルミ缶")).toBeInTheDocument();
    expect(screen.getByText("打开罐头。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "播放缶发音" }));
    expect(onSpeak).toHaveBeenCalledWith(entry);
  });
});

describe("StudyCard", () => {
  it("keeps the answer hidden until the reveal action", () => {
    const onRate = vi.fn();
    render(<StudyCard entry={entry} onRate={onRate} onSpeak={vi.fn()} />);

    expect(screen.getByText("缶")).toBeInTheDocument();
    expect(screen.getByText("缶")).toHaveAttribute("title", "缶");
    expect(screen.queryByText("罐；桶")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "显示答案" }));
    expect(screen.getByText("罐；桶")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "良好" })).toBeInTheDocument();
    expect(screen.getByText("注意长音")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "良好" }));
    expect(onRate).toHaveBeenCalledWith("good");
  });
});
