import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_: Request, context: RouteContext) {
  const { user, response } = await requireUser();
  if (response) return response;

  const { id } = await context.params;
  const media = await db.importedMedia.findFirst({
    where: {
      id,
      importJob: { userId: user.id },
    },
  });
  if (!media) return NextResponse.json({ error: "媒体不存在" }, { status: 404 });

  return new NextResponse(new Uint8Array(media.content), {
    status: 200,
    headers: {
      "Content-Type": media.mimeType,
      "Content-Length": String(media.content.byteLength),
      "Content-Disposition": `inline; filename="${encodeURIComponent(media.fileName)}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
