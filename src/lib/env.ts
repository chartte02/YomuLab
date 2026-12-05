import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),
  SESSION_SECRET: z.string().min(16),
  YOMULAB_TIMEZONE: z.string().min(1).default("Asia/Shanghai"),
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL ?? "file:./dev.db",
  SESSION_SECRET:
    process.env.SESSION_SECRET ??
    "local-development-secret-change-before-deployment",
  YOMULAB_TIMEZONE: process.env.YOMULAB_TIMEZONE ?? "Asia/Shanghai",
});
