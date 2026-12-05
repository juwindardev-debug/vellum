import { test, expect, type Page } from "@playwright/test";

const ROUTES = ["/operations", "/approvals", "/reports", "/audit", "/administration"];
const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "laptop-1280", width: 1280, height: 800 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "mobile-390", width: 390, height: 844 },
];

async function waitHydrated(page: Page) {
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
}

for (const vp of VIEWPORTS) {
  test(`no page-level horizontal overflow on WS3 routes at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await waitHydrated(page);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `overflow on ${route} @ ${vp.name}`).toBeLessThanOrEqual(1);
    }
  });
}

test("each WS3 route has exactly one h1 and a main landmark", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route, { waitUntil: "domcontentloaded" });
    await waitHydrated(page);
    await expect(page.locator("main#main-content")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
  }
});

test("mobile navigation regression: drawer opens and navigates on a WS3 route", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/operations", { waitUntil: "domcontentloaded" });
  await waitHydrated(page);
  const trigger = page.getByRole("button", { name: "Open navigation menu" });
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    if (!(await dialog.isVisible())) await trigger.click();
    await expect(dialog).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
  await dialog.getByRole("link", { name: "Audit & Activity", exact: true }).click();
  await expect(page).toHaveURL(/\/audit$/);
  await expect(page.getByRole("dialog")).toBeHidden();
});
