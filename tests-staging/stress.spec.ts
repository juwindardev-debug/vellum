import { test, expect } from "@playwright/test";

/**
 * WS5-INC-02 STRESS: repeatedly hit DB-backed authenticated pages with delays so
 * deferred keepalive/close `ws.send()` timers fire during function teardown —
 * the exact condition that crashed before. Asserts the page never becomes the
 * Netlify crash page / server-error boundary across many invocations.
 */
test("stress: repeated authenticated overview/portfolio renders do not crash", async ({ page }) => {
  test.setTimeout(240_000);
  const email = `inc02-stress-${Date.now()}@vellum-staging.test`;
  const password = "Incident02!Strong#2026";
  const crash = /This function has crashed|An unhandled error in the function/i;
  const serverErr = /A server error occurred|This page couldn't load/i;
  const bad5xx: string[] = [];
  page.on("response", (r) => { if (r.status() >= 500) bad5xx.push(`${r.status()} ${r.url()}`); });

  await page.goto("/auth/sign-up", { waitUntil: "networkidle" });
  await page.locator("#name").fill("Stress Tester");
  await page.locator("#email").fill(email);
  await page.locator("#password").fill(password);
  await page.locator("#confirm").fill(password);
  await page.getByRole("button", { name: /create account/i }).click();
  await page.waitForURL(/\/onboarding|\/overview/, { timeout: 40_000 });
  if (page.url().includes("/onboarding")) {
    await page.getByRole("button", { name: /sample workspace/i }).click();
    await page.waitForURL(/\/overview/, { timeout: 60_000 });
  }

  const routes = ["/overview", "/portfolio", "/entities", "/documents", "/operations", "/reports", "/audit", "/administration"];
  for (let round = 0; round < 3; round++) {
    for (const r of routes) {
      await page.goto(r, { waitUntil: "domcontentloaded", timeout: 45_000 });
      await page.waitForSelector("main", { timeout: 20_000 });
      const body = await page.locator("body").innerText();
      expect(crash.test(body), `round ${round} ${r}: Netlify crash page`).toBe(false);
      expect(serverErr.test(body), `round ${round} ${r}: server-error boundary`).toBe(false);
      await expect(page.locator("main")).toHaveCount(1);
      // Wait so any deferred ws keepalive/close timers run before next invocation.
      await page.waitForTimeout(3000);
    }
  }
  expect(bad5xx, "no 5xx across stress").toEqual([]);
});
