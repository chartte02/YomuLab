import { z } from "zod";

export const avatarOptions = [
  { id: "torii", label: "鸟居", symbol: "⛩" },
  { id: "sakura", label: "樱花", symbol: "桜" },
  { id: "book", label: "书本", symbol: "本" },
  { id: "fox", label: "狐狸", symbol: "狐" },
  { id: "mountain", label: "山景", symbol: "山" },
  { id: "tea", label: "茶杯", symbol: "茶" },
] as const;

const avatarIds = avatarOptions.map((option) => option.id) as [
  (typeof avatarOptions)[number]["id"],
  ...(typeof avatarOptions)[number]["id"][],
];

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(1).max(32),
  bio: z.string().trim().max(160),
  avatar: z.enum(avatarIds),
});

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;

export function getAvatarOption(avatar: string) {
  return avatarOptions.find((option) => option.id === avatar) ?? avatarOptions[0];
}
