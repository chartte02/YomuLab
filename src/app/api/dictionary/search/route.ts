import { NextResponse } from "next/server";
import { searchDictionary } from "@/lib/dictionary";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json({ results: searchDictionary(query) });
}
