import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";
import { getAvatarOption } from "@/lib/profile";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({
    user: {
      id: user.id,
      username: user.username,
      displayName: user.displayName ?? user.username,
      bio: user.bio ?? "",
      avatar: getAvatarOption(user.avatar),
    },
  });
}
