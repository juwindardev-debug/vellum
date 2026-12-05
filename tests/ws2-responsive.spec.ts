import { test, expect, type Page } from "@playwright/test";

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
  test(`no page-level horizontal overflow on WS2 routes at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const route of ["/entities", "/documents"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await waitHydrated(page);
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `overflow on ${route} @ ${vp.name}`).toBeLessThanOrEqual(1);
    }
  });
}

test("ownership defaults to the accessible list on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/entities", { waitUntil: "domcontentloaded" });
  await waitHydrated(page);
  await page.getByRole("button", { name: "Ownership", exact: true }).click();
  // On mobile the list alternative is the default presentation.
  await expect(page.locator("table caption")).toContainText(/Ownership relationships/i);
});
