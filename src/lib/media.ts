import path from "node:path";

const MEDIA_TYPES: Record<string, string> = {
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".m4a": "audio/mp4",
  ".mp3": "audio/mpeg",
  ".oga": "audio/ogg",
  ".ogg": "audio/ogg",
  ".opus": "audio/opus",
  ".wav": "audio/wav",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

export function mediaMimeType(fileName: string) {
  return MEDIA_TYPES[path.extname(fileName).toLocaleLowerCase()] ?? "application/octet-stream";
}

export function isSupportedMediaName(fileName: string) {
  return fileName === path.basename(fileName)
    && !fileName.includes("\0")
    && Boolean(MEDIA_TYPES[path.extname(fileName).toLocaleLowerCase()]);
}
