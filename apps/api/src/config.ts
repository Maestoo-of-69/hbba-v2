import { z } from "zod";
import { loadLocalEnv } from "./env.js";

loadLocalEnv();

// Secrets have no defaults on purpose: a known default lets anyone forge sessions.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4100),
  DATABASE_URL: z.string().min(1, "is required"),
  // Comma-separated list of origins allowed to send state-changing requests.
  // On Render the site's public URL is RENDER_EXTERNAL_URL (set by Render).
  WEB_ORIGIN: z.string().min(1).default(process.env.RENDER_EXTERNAL_URL || "http://localhost:3100"),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  COOKIE_SECURE: z.enum(["true", "false"]).optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Names and reasons only: never print the values.
  const problems = parsed.error.issues.map((issue) => `  ${issue.path.join(".")}: ${issue.message}`).join("\n");
  console.error(`Invalid configuration:\n${problems}`);
  process.exit(1);
}

export const config = {
  ...parsed.data,
  WEB_ORIGINS: parsed.data.WEB_ORIGIN.split(",").map((origin) => origin.trim().replace(/\/$/, "")),
  COOKIE_SECURE: parsed.data.COOKIE_SECURE ? parsed.data.COOKIE_SECURE === "true" : parsed.data.NODE_ENV === "production",
};
