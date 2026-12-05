import { defineConfig, devices } from "@playwright/test";

/**
 * VELLUM — Playwright AUTH integration config (WS4.2).
 *
 * Runs against a dedicated dev server in DATABASE mode with the live Managed
 * Better Auth configuration from .env.local (Neon Auth on the development
 * branch). It exercises unauthenticated gates + UI flows that do not need an
 * outbound verification email.
 *
 * A full signed-in lifecycle (sign-up → reload → sign-out) requires an email the
 * owner controls and is intentionally NOT automated here; see the report's
 * manual steps.
 */
const PORT = 3101;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./tests-auth",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
  ],
  webServer: {
    command: `next dev -p ${PORT}`,
    url: `${baseURL}/auth/sign-in`,
    reuseExistingServer: false,
    timeout: 120_000,
    // Database mode with live auth: inherit DATABASE_URL / NEON_AUTH_* from the
    // environment (sourced from .env.local by the runner). Do not force demo mode.
    env: {
      VELLUM_DEMO_MODE: "false",
    },
  },
});
