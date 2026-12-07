import { NextResponse } from "next/server";
import { searchCorpusWithSource, type CorpusSource } from "@/lib/corpus";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const sourceParam = new URL(request.url).searchParams.get("source");
  const source: CorpusSource = sourceParam === "tatoeba" ? "tatoeba" : "local";
  return NextResponse.json(await searchCorpusWithSource(query, source));
}
