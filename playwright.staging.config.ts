import { defineConfig, devices } from "@playwright/test";

/**
 * WS5 post-deployment smoke config — runs against the LIVE Netlify staging URL
 * (no local web server). Read-only public flows + protection checks + live auth
 * (wrong-credentials) so no real account is needed.
 */
const BASE = process.env.STAGING_URL || "https://staging--vellum-staging.netlify.app";

export default defineConfig({
  testDir: "./tests-staging",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: [["list"]],
  use: { baseURL: BASE, trace: "off", screenshot: "off" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
});
