import { test, expect, type Page } from "@playwright/test";

async function openAudit(page: Page) {
  await page.goto("/audit", { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: /audit & activity/i })).toBeVisible();
}

test.describe("Audit & Activity", () => {
  test("route integrity and read-only notice", async ({ page }) => {
    await openAudit(page);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByText(/read-only/i).first()).toBeVisible();
    await expect(page.locator("tbody tr").first()).toBeVisible();
  });

  test("search and category filter narrow events", async ({ page }) => {
    await openAudit(page);
    const search = page.getByRole("searchbox", { name: /search audit events/i });
    await search.fill("Approved");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    const n = await page.locator("tbody tr").count();
    expect(n).toBeGreaterThan(0);
    expect(n).toBeLessThan(15);
    await search.fill("");
    await page.getByRole("combobox", { name: /filter by category/i }).selectOption("approval");
    const rows = page.locator("tbody tr");
    const c = await rows.count();
    for (let i = 0; i < c; i += 1) {
      await expect(rows.nth(i)).toContainText("Approval");
    }
  });

  test("event detail is read-only and closes with focus restore", async ({ page }) => {
    await openAudit(page);
    const trigger = page.getByRole("button", { name: /view audit event/i }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/seeded demonstration event shown read-only/i)).toBeVisible();
    await expect(dialog.getByText(/planned for Workstream 4/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("sort order toggle is present and functional", async ({ page }) => {
    await openAudit(page);
    const first = await page.locator("tbody tr").first().innerText();
    await page.getByRole("combobox", { name: /sort order/i }).selectOption("oldest");
    const firstOldest = await page.locator("tbody tr").first().innerText();
    expect(firstOldest).not.toBe(first);
  });
});
