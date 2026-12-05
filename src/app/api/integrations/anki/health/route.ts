import { NextResponse } from "next/server";
import { checkAnkiConnect } from "@/lib/integrations/anki-connect";
import { requireUser } from "@/lib/ownership";

export async function GET() {
  const { response } = await requireUser();
  if (response) return response;
  return NextResponse.json(await checkAnkiConnect());
}
