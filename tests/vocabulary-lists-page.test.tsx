// @vitest-environment jsdom

import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import VocabularyListsPage from "@/components/vocabulary-lists-page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
  }),
}));

describe("VocabularyListsPage", () => {
  it("loads owned vocabulary lists and links each list to its editor", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        lists: [
          { id: "list-1", name: "N5 生词", description: null, _count: { entries: 12 } },
        ],
      }),
    }));

    render(<VocabularyListsPage />);

    expect(screen.getByRole("heading", { name: "我的词表" })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole("link", { name: /N5 生词/ })).toHaveAttribute(
        "href",
        "/lists/list-1",
      );
    });
    expect(screen.getByText(/12\s+词/)).toBeInTheDocument();
  });
});
