import { defineConfig } from "vitest/config";
import { TEST_DATABASE_URL, assertTestDatabase } from "./test/test-db.mts";

assertTestDatabase(TEST_DATABASE_URL);

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    globalSetup: ["./test/global-setup.ts"],
    // Test files share one database, so they run one after another.
    fileParallelism: false,
    unstubGlobals: true,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: "test-secret-that-is-long-enough-for-hs256-0123456789",
      NASA_API_KEY: "TEST_KEY",
    },
  },
});
