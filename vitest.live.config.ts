import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/**
 * Vitest config for LIVE Neon integration tests (tests-live/). These require real
 * Neon credentials and skip with an explicit reason when absent. Kept separate
 * from the offline unit suite (src tests) and Playwright (browser E2E).
 */
export default defineConfig({
  test: {
    include: ["tests-live/**/*.live.test.ts"],
    environment: "node",
    globals: false,
    testTimeout: 30000,
    hookTimeout: 30000,
  },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
