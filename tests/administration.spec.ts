import { test, expect, type Page } from "@playwright/test";

async function openAdmin(page: Page) {
  await page.goto("/administration", { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: /administration/i })).toBeVisible();
}

test.describe("Administration", () => {
  test("role–permission matrix is accessible and demo-only notice is visible", async ({ page }) => {
    await openAdmin(page);
    await expect(page.locator("h1")).toHaveCount(1);
    // Matrix table with a caption + column headers.
    await expect(page.getByRole("table", { name: /intended role access per module/i })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Overview" })).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "Principal" })).toBeVisible();
    // Demo-only boundary notice.
    await expect(page.getByText(/not an access-control boundary/i).first()).toBeVisible();
    await expect(page.getByText(/design reference · not enforced/i)).toBeVisible();
  });

  test("backend-dependent control shows deferred dialog, never false success", async ({ page }) => {
    await openAdmin(page);
    await page.getByRole("button", { name: /invite member/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/requires backend implementation planned for Workstream 4/i)).toBeVisible();
    await expect(dialog.getByText(/No change was made/i)).toBeVisible();
    // No false success claim.
    await expect(page.getByText(/invited successfully|invitation sent/i)).toHaveCount(0);
    await page.getByRole("button", { name: /understood/i }).click();
    await expect(dialog).toBeHidden();
  });

  test("members and integrations render honestly", async ({ page }) => {
    await openAdmin(page);
    await expect(page.getByRole("table", { name: /workspace members/i })).toBeVisible();
    await expect(page.getByText(/Neon PostgreSQL/)).toBeVisible();
    await expect(page.getByText(/Planned/).first()).toBeVisible();
  });
});
