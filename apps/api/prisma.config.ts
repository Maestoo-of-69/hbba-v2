import { defineConfig } from "prisma/config";

// Local runs: read .env if present (Docker passes real variables). Inlined because
// this file is also loaded in the runtime image, which has no src/ folder.
for (const path of [".env", "../../.env"]) {
  try {
    process.loadEnvFile(path);
  } catch {
    // no file here
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // `prisma generate` runs at build time without a database; migrate needs the real URL.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
