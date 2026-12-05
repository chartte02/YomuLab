import { describe, expect, it } from "vitest";
import { profileUpdateSchema, getAvatarOption } from "@/lib/profile";

describe("profile validation", () => {
  it("accepts a built-in avatar and profile fields", () => {
    const parsed = profileUpdateSchema.safeParse({
      displayName: "樱",
      bio: "每天学习十分钟",
      avatar: "torii",
    });

    expect(parsed.success).toBe(true);
    expect(getAvatarOption("torii")).toEqual({
      id: "torii",
      label: "鸟居",
      symbol: "⛩",
    });
  });

  it("rejects arbitrary avatar identifiers and oversized bios", () => {
    expect(profileUpdateSchema.safeParse({
      displayName: "学习者",
      bio: "a".repeat(161),
      avatar: "remote-image-url",
    }).success).toBe(false);
  });
});
