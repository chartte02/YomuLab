import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/ownership";
import { parseApkg } from "@/lib/anki-apkg";
import { parseVocabularyFile } from "@/lib/tabular";
import { isSupportedMediaName, mediaMimeType } from "@/lib/media";

const MAX_IMPORT_BYTES = 200 * 1024 * 1024;
const MAX_MEDIA_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (response) return response;

  const form = await request.formData();
  const file = form.get("file");
  const listId = form.get("listId");
  if (!(file instanceof File) || typeof listId !== "string") {
    return NextResponse.json({ error: "请提供文件和目标词表" }, { status: 400 });
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return NextResponse.json({ error: "文件不能超过 200MB" }, { status: 400 });
  }

  const list = await db.vocabularyList.findFirst({ where: { id: listId, userId: user.id } });
  if (!list) return NextResponse.json({ error: "词表不存在" }, { status: 404 });

  const isApkg = file.name.toLocaleLowerCase().endsWith(".apkg");
  let rows: {
    rowNumber: number;
    raw: string;
    data?: {
      expression: string;
      reading?: string;
      meaning?: string;
      partOfSpeech?: string;
      exampleSentence?: string;
      exampleTranslation?: string;
      commonUsage?: string;
      pitchAccent?: string;
      audioUrl?: string;
      note?: string;
      mediaFiles?: string[];
      status?: "new" | "learning" | "mastered";
    };
    error?: string;
  }[];
  let sourceType = "anki_import";
  let fileType = "csv";
  let importedMedia: { fileName: string; content: Uint8Array }[] = [];
  if (isApkg) {
    try {
      const parsed = await parseApkg(new Uint8Array(await file.arrayBuffer()));
      importedMedia = parsed.media;
      rows = parsed.notes.map((note, index) => ({
        rowNumber: index + 1,
        raw: note.expression,
        data: note,
      }));
      sourceType = "anki_apkg_import";
      fileType = "apkg";
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "APKG 文件解析失败",
      }, { status: 400 });
    }
  } else {
    const content = await file.text();
    const delimiter = file.name.toLocaleLowerCase().endsWith(".tsv") ? "\t" : ",";
    rows = parseVocabularyFile(content, delimiter);
    fileType = delimiter === "\t" ? "tsv" : "csv";
  }
  const job = await db.importJob.create({
    data: {
      userId: user.id,
      fileName: file.name,
      fileType,
      status: "processing",
      totalCount: rows.length,
    },
  });

  const mediaIds = new Map<string, string>();
  const referencedMedia = new Set(rows.flatMap((row) => row.data?.mediaFiles ?? []));
  for (const media of importedMedia) {
    if (
      !referencedMedia.has(media.fileName)
      || !isSupportedMediaName(media.fileName)
      || media.content.byteLength > MAX_MEDIA_BYTES
    ) {
      continue;
    }
    const stored = await db.importedMedia.create({
      data: {
        importJobId: job.id,
        fileName: media.fileName,
        mimeType: mediaMimeType(media.fileName),
        content: Buffer.from(media.content),
      },
    });
    mediaIds.set(media.fileName, stored.id);
  }

  let successCount = 0;
  const errors: { rowNumber: number; rawContent: string; message: string }[] = [];
  for (const row of rows) {
    if (!row.data) {
      errors.push({ rowNumber: row.rowNumber, rawContent: row.raw, message: row.error ?? "格式错误" });
      continue;
    }
    try {
      const audioMediaId = row.data.mediaFiles
        ?.map((fileName) => mediaIds.get(fileName))
        .find((mediaId): mediaId is string => Boolean(mediaId));
      await db.vocabularyEntry.create({
        data: {
          listId,
          expression: row.data.expression,
          reading: row.data.reading,
          meaning: row.data.meaning,
          partOfSpeech: row.data.partOfSpeech,
          exampleSentence: row.data.exampleSentence,
          exampleTranslation: row.data.exampleTranslation,
          commonUsage: row.data.commonUsage,
          pitchAccent: row.data.pitchAccent,
          audioUrl: row.data.audioUrl ?? (audioMediaId ? `/api/media/${audioMediaId}` : undefined),
          note: row.data.note,
          status: row.data.status ?? "new",
          sourceType,
        },
      });
      successCount += 1;
    } catch {
      errors.push({ rowNumber: row.rowNumber, rawContent: row.raw, message: "词语重复或无法保存" });
    }
  }

  const updated = await db.importJob.update({
    where: { id: job.id },
    data: {
      status: errors.length ? "completed_with_errors" : "completed",
      successCount,
      errorCount: errors.length,
      errors: { create: errors },
    },
    include: { errors: true },
  });
  return NextResponse.json({ job: updated });
}
