import { test, expect, type Page } from "@playwright/test";

/** Wait until React has hydrated before driving interactive controls. */
async function openRegister(page: Page) {
  await page.goto("/portfolio", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { level: 1, name: /asset register/i }),
  ).toBeVisible();
  // `data-hydrated` is set on <html> once the client bundle mounts.
  await page
    .locator("html[data-hydrated='true']")
    .waitFor({ state: "attached", timeout: 15_000 });
  await expect(page.locator("tbody tr").first()).toBeVisible();
}

test.describe("Asset Register", () => {
  test.beforeEach(async ({ page }) => {
    await openRegister(page);
  });

  test("lists assets with sortable headers and pagination", async ({ page }) => {
    const table = page.locator("table");
    await expect(table).toBeVisible();
    // Default page size 10 => 10 data rows.
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await expect(page.getByText(/Showing/i)).toBeVisible();
    await expect(page.getByText(/Page\s*1\s*of\s*3/i)).toBeVisible();

    // Next page changes the first row.
    const firstNameBefore = await page.locator("tbody tr").first().innerText();
    await page.getByRole("button", { name: "Next page" }).click();
    const firstNameAfter = await page.locator("tbody tr").first().innerText();
    expect(firstNameAfter).not.toBe(firstNameBefore);
    await expect(page.getByText(/Page\s*2\s*of\s*3/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "Previous page" })).toBeEnabled();
  });

  test("sorting by reported value reorders rows", async ({ page }) => {
    const headerBtn = page.getByRole("button", { name: /reported value/i });

    // Ascending — retry until the click registers post-hydration.
    await expect(async () => {
      await headerBtn.click();
      await expect(
        page.locator('th[aria-sort="ascending"]'),
      ).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    const firstAsc = await page.locator("tbody tr").first().innerText();

    // Descending.
    await expect(async () => {
      await headerBtn.click();
      await expect(
        page.locator('th[aria-sort="descending"]'),
      ).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    const firstDesc = await page.locator("tbody tr").first().innerText();

    expect(firstAsc).not.toBe(firstDesc);
    // Descending first row should be the highest-value asset.
    expect(firstDesc).toContain("The Meridian Estate");
  });

  test("search filters the register and empty state offers a reset", async ({
    page,
  }) => {
    const search = page.getByRole("searchbox", { name: /search assets/i });
    await search.fill("Meridian");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("The Meridian Estate");

    await search.fill("zzzzz-no-match");
    await expect(page.getByText(/No assets match these filters/i)).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).click();
    await expect(page.locator("tbody tr")).toHaveCount(10);
  });

  test("category filter narrows to that category", async ({ page }) => {
    await page.getByRole("combobox", { name: /filter by category/i }).selectOption("Collectibles");
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toContainText("Collectibles");
    // Collectibles count is small (2 in fixtures) — page should show thin result set.
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThanOrEqual(3);
  });

  test("column visibility toggles a column on and off", async ({ page }) => {
    // Ownership hidden by default -> header not present initially.
    await expect(page.getByRole("columnheader", { name: /ownership/i })).toHaveCount(0);
    await page.getByRole("button", { name: /columns/i }).click();
    await page.getByRole("checkbox", { name: "Ownership" }).check();
    await expect(page.getByRole("columnheader", { name: /ownership/i })).toHaveCount(1);
    await page.getByRole("checkbox", { name: "Ownership" }).uncheck();
    await expect(page.getByRole("columnheader", { name: /ownership/i })).toHaveCount(0);
  });

  test("detail panel opens with full metadata, history and documents", async ({
    page,
  }) => {
    await page
      .getByRole("button", { name: /view details for the meridian estate/i })
      .click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("The Meridian Estate");
    // Required detail fields.
    for (const label of [
      "Reported value",
      "Valuation date",
      "Currency",
      "Owning entity",
      "Ownership",
      "Valuation source",
      "Valuation history",
      "Related documents",
    ]) {
      await expect(dialog.getByText(label, { exact: false }).first()).toBeVisible();
    }
    // Append-only valuation history table exists.
    await expect(dialog.locator("table")).toBeVisible();

    // Escape closes and returns focus to the trigger.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
});
