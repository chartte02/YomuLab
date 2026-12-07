// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CorpusPage from "@/components/corpus-page";

describe("CorpusPage", () => {
  it("renders only corpus search content without vocabulary-list modules", () => {
    render(<CorpusPage />);

    expect(screen.getByRole("heading", { name: "语料库查询" })).toBeInTheDocument();
    expect(screen.getByLabelText("语料库数据源")).toBeInTheDocument();
    expect(screen.queryByText("我的词表")).not.toBeInTheDocument();
    expect(screen.queryByText("新建词表")).not.toBeInTheDocument();
  });
});
