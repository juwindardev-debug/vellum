import { test, expect, type Page } from "@playwright/test";

async function open(page: Page, path: string, h1: RegExp) {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();
}

test.describe("Operations", () => {
  test("route integrity: single H1, main landmark, summary", async ({ page }) => {
    await open(page, "/operations", /operations/i);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByText("Open tasks", { exact: true })).toBeVisible();
    await expect(page.getByText("Overdue obligations", { exact: true })).toBeVisible();
    await expect(page.getByText(/demonstration data/i).first()).toBeVisible();
  });

  test("task search, filter and sort", async ({ page }) => {
    await open(page, "/operations", /operations/i);
    const search = page.getByRole("searchbox", { name: /search tasks/i });
    await search.fill("insurance");
    await expect(page.locator("tbody tr").first()).toBeVisible();
    const count = await page.locator("tbody tr").count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await expect(page.locator("tbody tr").nth(i)).toContainText(/insurance/i);
    }
    await search.fill("");
    // Status filter
    await page.getByRole("combobox", { name: /filter by task status/i }).selectOption("blocked");
    const blocked = page.locator("tbody tr");
    const bc = await blocked.count();
    for (let i = 0; i < bc; i += 1) {
      await expect(blocked.nth(i)).toContainText("Blocked");
    }
  });

  test("task detail opens, shows activity, closes with focus restore, demo note", async ({ page }) => {
    await open(page, "/operations", /operations/i);
    const trigger = page.getByRole("button", { name: /view task /i }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Activity & comments/i)).toBeVisible();
    // Demo status change is visibly non-persistent.
    await dialog.getByRole("combobox", { name: /set task status/i }).selectOption("completed");
    await dialog.getByRole("button", { name: /update status/i }).click();
    await expect(dialog.getByText(/not persisted/i).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("obligation views derive due/overdue/completed counts and filter", async ({ page }) => {
    await open(page, "/operations", /operations/i);
    await page.getByRole("button", { name: "Obligations", exact: true }).click();
    // Overdue view
    await page.getByRole("button", { name: /^Overdue/ }).click();
    const rows = page.locator("tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await expect(rows.nth(i)).toContainText("Overdue");
    }
    // Completed view should not include overdue
    await page.getByRole("button", { name: /^Completed/ }).click();
    const completed = page.locator("tbody tr");
    const cc = await completed.count();
    for (let i = 0; i < cc; i += 1) {
      await expect(completed.nth(i)).not.toContainText("Overdue");
    }
  });
});
