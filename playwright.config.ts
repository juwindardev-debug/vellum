import { defineConfig, devices } from "@playwright/test";

/**
 * VELLUM — Playwright regression config.
 *
 * Runs against a dedicated dev server on port 3100 so it never clashes with a
 * manually-started dev/prod server. Locally an already-running server is reused.
 */
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests",
  // Only Playwright specs here; Vitest unit tests live in src/**/*.test.ts.
  testMatch: "**/*.spec.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retries absorb occasional headless-Chrome launch crashes on constrained
  // Windows dev machines (the retry relaunches the browser); CI uses 1 too.
  retries: 1,
  // Cap workers: the first hit to each route triggers an on-demand Turbopack
  // compile, and a small pool avoids browser-launch resource pressure.
  workers: process.env.CI ? 1 : 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      // Use the locally-installed Google Chrome for deterministic, download-free runs.
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
  ],
  webServer: {
    command: `next dev -p ${PORT}`,
    url: `${baseURL}/overview`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // The regression suite exercises the synthetic DEMO dataset and must not
    // depend on live Neon/Auth. Force explicit demo/fixtures mode: getDataMode()
    // returns "fixtures" first, so pages render deterministic demo data and the
    // proxy bypasses the live-auth gate — no DB connection or auth is touched.
    env: {
      VELLUM_DEMO_MODE: "true",
    },
  },
});
