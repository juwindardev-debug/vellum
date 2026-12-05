import { test, expect, type Page } from "@playwright/test";

async function openReports(page: Page) {
  await page.goto("/reports", { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: /reports/i })).toBeVisible();
}

test.describe("Reports", () => {
  test("catalogue and generation produce a derived table", async ({ page }) => {
    await openReports(page);
    await expect(page.locator("h1")).toHaveCount(1);
    // 7 report definitions.
    await expect(page.getByRole("button", { name: /Consolidated Asset Summary/i })).toBeVisible();
    await page.getByRole("button", { name: /Generate report/i }).click();
    await expect(page.locator("table").first()).toBeVisible();
    // Totals block + demonstration disclosure.
    await expect(page.getByText(/Total reported assets/i).first()).toBeVisible();
    await expect(page.getByText(/Demonstration data/i).first()).toBeVisible();
  });

  test("CSV preview contains disclosure, headers and rows", async ({ page }) => {
    await openReports(page);
    await page.getByRole("button", { name: /Generate report/i }).click();
    await page.getByRole("button", { name: /Preview CSV/i }).click();
    const pre = page.locator("pre").first();
    await expect(pre).toBeVisible();
    const text = await pre.innerText();
    expect(text).toMatch(/DEMONSTRATION DATA/);
    expect(text).toMatch(/As-of date:/);
    // Header row present (Category, Assets, ...).
    expect(text).toMatch(/Category/);
    // More than the metadata block + header => has data rows.
    expect(text.split(/\r?\n/).length).toBeGreaterThan(6);
  });

  test("filters scope the generated report", async ({ page }) => {
    await openReports(page);
    // Choose a report with a status filter and apply it.
    await page.getByRole("button", { name: /Document Governance Status/i }).click();
    const statusFilter = page.getByRole("combobox", { name: /Report filter: Status/i });
    await statusFilter.selectOption("expired");
    await page.getByRole("button", { name: /Generate report/i }).click();
    await expect(page.getByText(/Filters — Status: expired/i)).toBeVisible();
    // Every row should be Expired.
    const rows = page.locator("table tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await expect(rows.nth(i)).toContainText("Expired");
    }
  });
});
