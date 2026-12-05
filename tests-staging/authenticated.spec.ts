import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "docs", "ws5-screenshots", "authenticated");
test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

/**
 * Authenticated, database-mode E2E against the live staging URL.
 *
 * Covers the real user journey and the empty-workspace/DB-mode rendering that the
 * fixtures-based demo suite CANNOT catch (this is the class of bug that slipped
 * through — e.g. the WS5-INC-02b `/reports` empty-data crash).
 *
 *   signup -> onboarding -> create workspace
 *     -> every workspace module renders (empty-state safe, NO crash / NO 5xx)
 *     -> Overview & Portfolio render
 *     -> sign out -> sign in (returning user) -> Overview
 *
 * Creates ONE throwaway account per run (`@vellum-staging.test`). Purge with
 * `pnpm cleanup:staging-testdata` afterwards. Never uses the owner's credentials.
 */
test("authenticated DB-mode journey + empty-workspace module sweep (no crash)", async ({ page }) => {
  test.setTimeout(240_000);
  const email = `e2e-${Date.now()}@vellum-staging.test`;
  const password = "E2E!Strong#Pass2026";
  const crash = /This function has crashed|An unhandled error in the function/i;
  const serverErr = /A server error occurred|This page couldn't load/i;
  const bad5xx: string[] = [];
  page.on("response", (r) => { if (r.status() >= 500) bad5xx.push(`${r.status()} ${r.url()}`); });

  const assertHealthy = async (label: string) => {
    const body = await page.locator("body").innerText();
    expect(crash.test(body), `${label}: must NOT be Netlify crash page`).toBe(false);
    expect(serverErr.test(body), `${label}: must NOT show server-error boundary`).toBe(false);
    await expect(page.locator("main")).toHaveCount(1);
  };

  // 1) Sign up (email verification disabled on the dev branch → immediate session).
  await page.goto("/auth/sign-up", { waitUntil: "networkidle" });
  await page.locator("#name").fill("E2E Tester");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("#confirm").fill(password);
  await page.getByRole("button", { name: /create account/i }).click();
  await page.waitForURL(/\/onboarding|\/overview/, { timeout: 45_000 });

  // 2) Onboarding -> create workspace.
  if (page.url().includes("/onboarding")) {
    await assertHealthy("onboarding");
    await page.getByRole("button", { name: /sample workspace/i }).click();
    await page.waitForURL(/\/overview/, { timeout: 60_000 });
  }

  // 3) Overview (real SSR + DB).
  await page.waitForSelector("main h1", { timeout: 30_000 });
  await assertHealthy("overview");
  await page.screenshot({ path: join(OUT, "overview.png"), fullPage: true });

  // 4) Empty-workspace module sweep: EVERY module must render without crashing
  //    (this is the regression coverage for the /reports empty-data bug).
  const modules = ["/portfolio", "/entities", "/documents", "/operations", "/approvals", "/reports", "/audit", "/administration"];
  for (const r of modules) {
    await page.goto(r, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForSelector("main", { timeout: 20_000 });
    await assertHealthy(r);
  }
  // Reports specifically: empty-state message, not a crash.
  await page.goto("/reports", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("main", { timeout: 20_000 });
  await expect(page.getByText(/reports|report catalogue|no reports available yet|no report generated/i).first()).toBeVisible();

  // 5) Sign out -> sign in (returning user) -> Overview.
  await page.goto("/overview", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /sign out/i }).click();
  await page.waitForURL(/\/auth\/sign-in/, { timeout: 30_000 });
  await page.getByRole("button", { name: /^password$/i }).click();
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: /^sign in$/i }).click();
  await page.waitForURL(/\/overview/, { timeout: 45_000 });
  await page.waitForSelector("main h1", { timeout: 30_000 });
  await assertHealthy("overview (after login)");
  await page.screenshot({ path: join(OUT, "overview-after-login.png"), fullPage: true });

  expect(bad5xx, "no 5xx during authenticated journey").toEqual([]);
});
