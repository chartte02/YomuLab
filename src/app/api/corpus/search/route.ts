import { NextResponse } from "next/server";
import { searchCorpus } from "@/lib/corpus";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json({ results: searchCorpus(query) });
}
