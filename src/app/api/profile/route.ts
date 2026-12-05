import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { getAvatarOption, profileUpdateSchema } from "@/lib/profile";

function profilePayload(user: {
  username: string;
  displayName: string | null;
  bio: string | null;
  avatar: string;
}) {
  return {
    username: user.username,
    displayName: user.displayName ?? user.username,
    bio: user.bio ?? "",
    avatar: getAvatarOption(user.avatar),
  };
}

export async function GET() {
  const { user, response } = await requireUser();
  if (response) return response;
  return NextResponse.json({ profile: profilePayload(user) });
}

export async function PATCH(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;
  const parsed = profileUpdateSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "个人资料格式不正确" }, { status: 400 });
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: parsed.data,
  });
  return NextResponse.json({ profile: profilePayload(updated) });
}
