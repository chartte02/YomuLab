// @vitest-environment jsdom

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileForm, type ProfileFormValue } from "@/components/profile-form";

const profile: ProfileFormValue = {
  username: "tester",
  displayName: "学习者",
  bio: "",
  avatar: "torii",
};

describe("ProfileForm", () => {
  it("edits profile fields and selects a built-in avatar", () => {
    const onSave = vi.fn();
    render(<ProfileForm profile={profile} onSave={onSave} />);

    fireEvent.change(screen.getByLabelText("显示名称"), {
      target: { value: "樱" },
    });
    fireEvent.change(screen.getByLabelText("个人简介"), {
      target: { value: "每天学习十分钟" },
    });
    fireEvent.click(screen.getByRole("button", { name: "选择头像樱花" }));
    fireEvent.click(screen.getByRole("button", { name: "保存个人资料" }));

    expect(onSave).toHaveBeenCalledWith({
      ...profile,
      displayName: "樱",
      bio: "每天学习十分钟",
      avatar: "sakura",
    });
  });
});
