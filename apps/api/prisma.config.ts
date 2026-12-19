import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct connection: on Neon, DATABASE_URL is the pooled one (PgBouncer) used by
    // the running API, and DIRECT_URL the direct one. Locally and in Docker only DATABASE_URL is set.
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "",
  },
});
