// @vitest-environment jsdom

import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("AppShell navigation", () => {
  it("gives 我的词表 a visible destination from the workbench", () => {
    render(
      <AppShell username="tester" role="user">
        <div>页面内容</div>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: /我的词表/ })).toHaveAttribute(
      "href",
      "/lists",
    );
  });

  it("gives the corpus module a dedicated dashboard anchor", () => {
    render(
      <AppShell username="tester" role="user">
        <div>页面内容</div>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: /语料库/ })).toHaveAttribute(
      "href",
      "/corpus",
    );
  });

  it("gives the review center a dedicated destination", () => {
    render(
      <AppShell username="tester" role="user">
        <div>页面内容</div>
      </AppShell>,
    );

    expect(screen.getByRole("link", { name: /复习中心/ })).toHaveAttribute(
      "href",
      "/review",
    );
  });
});
