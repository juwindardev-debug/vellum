import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const OUT = join(process.cwd(), "docs", "ws5-screenshots", "staging");
test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

test.describe("WS5 live staging smoke", () => {
  test("sign-in page renders VELLUM UI (desktop + mobile screenshots)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const resp = await page.goto("/auth/sign-in", { waitUntil: "networkidle" });
    expect(resp?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /sign in to vellum/i })).toBeVisible();
    await page.screenshot({ path: join(OUT, "desktop__sign-in.png"), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: join(OUT, "mobile__sign-in.png"), fullPage: true });
  });

  test("sign-up page renders all fields", async ({ page }) => {
    const resp = await page.goto("/auth/sign-up", { waitUntil: "networkidle" });
    expect(resp?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: /create your vellum account/i })).toBeVisible();
    for (const sel of ["#name", "#email", "#password", "#confirm"]) await expect(page.locator(sel)).toBeVisible();
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: join(OUT, "desktop__sign-up.png"), fullPage: true });
  });

  test("protected route redirects unauthenticated to sign-in", async ({ page }) => {
    await page.goto("/overview", { waitUntil: "networkidle" });
    await expect(page).toHaveURL(/\/auth\/sign-in/);
  });

  test("invalid credentials rejected by live Neon Auth", async ({ page }) => {
    await page.goto("/auth/sign-in", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^password$/i }).click();
    await page.locator("#email").fill("nonexistent-ws5-staging@example.invalid");
    await page.locator("#password").fill("WrongPassword123!");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    await expect(page.locator("p[role=alert]").first()).toContainText(/invalid email or password/i, { timeout: 25_000 });
  });

  test("no horizontal overflow on auth pages (mobile 360)", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const route of ["/auth/sign-in", "/auth/sign-up"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow on ${route}`).toBeLessThanOrEqual(1);
    }
  });

  test("no console errors on auth pages", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto("/auth/sign-in", { waitUntil: "networkidle" });
    await page.goto("/auth/sign-up", { waitUntil: "networkidle" });
    // ignore benign favicon/network noise
    const real = errors.filter((e) => !/favicon|net::ERR/i.test(e));
    expect(real, real.join(" | ")).toEqual([]);
  });
});
