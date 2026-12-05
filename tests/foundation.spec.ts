import { test, expect } from "@playwright/test";

/** All navigable workspace routes. */
const ROUTES = [
  "/overview",
  "/portfolio",
  "/entities",
  "/documents",
  "/operations",
  "/approvals",
  "/reports",
  "/audit",
  "/administration",
] as const;

test.describe("Route integrity", () => {
  for (const route of ROUTES) {
    test(`renders ${route} with 200, one <h1> and a main landmark`, async ({
      page,
    }) => {
      const resp = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(resp?.status(), `HTTP status for ${route}`).toBe(200);
      await expect(page.locator("main#main-content")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
    });
  }

  test("unknown route returns 404 UI", async ({ page }) => {
    const resp = await page.goto("/this-route-does-not-exist");
    expect(resp?.status()).toBe(404);
    await expect(page.getByText(/could not be found/i)).toBeVisible();
  });

  test("/ redirects to /overview", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/overview$/);
  });

  test("design-system preview renders in development", async ({ page }) => {
    const resp = await page.goto("/dev/design-system", {
      waitUntil: "domcontentloaded",
    });
    expect(resp?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: /VELLUM Design System/i }),
    ).toBeVisible();
  });
});

test.describe("Navigation and active state", () => {
  test("sidebar breadcrumb + active state track the current route", async ({
    page,
  }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    // Breadcrumb current section
    const crumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumb).toContainText("Overview");

    // Active sidebar link uses aria-current
    const active = page.locator('a[aria-current="page"]');
    await expect(active).toHaveCount(1);
    await expect(active).toContainText("Overview");

    // Navigate via sidebar to Reports
    await page.getByRole("link", { name: "Reports", exact: true }).click();
    await expect(page).toHaveURL(/\/reports$/);
    await expect(page.locator('a[aria-current="page"]')).toContainText("Reports");
    await expect(
      page.getByRole("navigation", { name: "Breadcrumb" }),
    ).toContainText("Reports");
  });
});

test.describe("Accessibility — keyboard", () => {
  test("first Tab reveals the skip-to-content link and it targets main", async ({
    page,
  }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: /skip to main content/i });
    await expect(skip).toBeFocused();
    await expect(skip).toHaveAttribute("href", "#main-content");
  });

  test("icon-only mobile menu trigger has an accessible name", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("button", { name: "Open navigation menu" }),
    ).toBeVisible();
  });
});

test.describe("Mobile navigation drawer", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  /**
   * Opens the drawer robustly. The trigger is a <button> (no href fallback), so
   * a click issued before React hydration would be a no-op in dev mode. Retrying
   * the click until the dialog mounts keeps the test deterministic.
   */
  async function openDrawer(page: import("@playwright/test").Page) {
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    const dialog = page.getByRole("dialog");
    await expect(trigger).toBeVisible();
    await expect(async () => {
      if (!(await dialog.isVisible())) {
        await trigger.click();
      }
      await expect(dialog).toBeVisible({ timeout: 1500 });
    }).toPass({ timeout: 15_000 });
    return dialog;
  }

  test("opens, moves focus inside, closes on Escape and restores focus", async ({
    page,
  }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    const trigger = page.getByRole("button", { name: "Open navigation menu" });
    const dialog = await openDrawer(page);

    // Focus should move into the dialog (focus management)
    const focusInside = await page.evaluate(() => {
      const d = document.querySelector('[role="dialog"]');
      return !!d && d.contains(document.activeElement);
    });
    expect(focusInside).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("navigating from the drawer closes it", async ({ page }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    const dialog = await openDrawer(page);
    await dialog.getByRole("link", { name: "Entities", exact: true }).click();
    await expect(page).toHaveURL(/\/entities$/);
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});

test.describe("Responsive layout — no horizontal overflow", () => {
  const viewports = [
    { name: "desktop-1440", width: 1440, height: 900 },
    { name: "laptop-1280", width: 1280, height: 800 },
    { name: "tablet-768", width: 768, height: 1024 },
    { name: "mobile-390", width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    test(`no horizontal overflow at ${vp.name}`, async ({ page }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ["/overview", "/portfolio"]) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        );
        expect(overflow, `overflow on ${route} @ ${vp.name}`).toBeLessThanOrEqual(
          1,
        );
      }
    });
  }

  test("sidebar is hidden and mobile menu shown below lg; rail shown at desktop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    await expect(page.locator("aside[aria-label='Sidebar']")).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Open navigation menu" }),
    ).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect(page.locator("aside[aria-label='Sidebar']")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Open navigation menu" }),
    ).toBeHidden();
  });
});
