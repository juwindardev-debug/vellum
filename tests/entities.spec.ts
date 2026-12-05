import { test, expect, type Page } from "@playwright/test";

/** Wait until React has hydrated before driving interactive controls. */
async function waitHydrated(page: Page) {
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
}

async function openEntities(page: Page) {
  await page.goto("/entities", { waitUntil: "domcontentloaded" });
  await waitHydrated(page);
  await expect(page.getByRole("heading", { level: 1, name: /entities & ownership/i })).toBeVisible();
}

test.describe("Entity Directory", () => {
  test("renders with a single H1, main landmark and the directory table", async ({ page }) => {
    await openEntities(page);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("tbody tr")).toHaveCount(8);
    // Honest synthetic-data disclosure.
    await expect(page.getByText(/demonstration data/i).first()).toBeVisible();
  });

  test("search filters the directory", async ({ page }) => {
    await openEntities(page);
    const search = page.getByRole("searchbox", { name: /search entities/i });
    await search.fill("Ventures");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("Aurelia Ventures");
    await search.fill("zzz-no-match");
    await expect(page.getByText(/No entities match these filters/i)).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).click();
    await expect(page.locator("tbody tr")).toHaveCount(8);
  });

  test("type and jurisdiction filters narrow the directory", async ({ page }) => {
    await openEntities(page);
    await page.getByRole("combobox", { name: /filter by entity type/i }).selectOption("Subsidiary");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.getByRole("combobox", { name: /filter by entity type/i }).selectOption("");
    await page.getByRole("combobox", { name: /filter by jurisdiction/i }).selectOption("Singapore");
    const rows = page.locator("tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await expect(rows.nth(i)).toContainText("Singapore");
    }
  });

  test("sorting by entity name reorders rows", async ({ page }) => {
    await openEntities(page);
    const header = page.getByRole("button", { name: /^Entity$/ });
    await expect(async () => {
      await header.click();
      await expect(page.locator('th[aria-sort="ascending"]')).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    const asc = await page.locator("tbody tr").first().innerText();
    await expect(async () => {
      await header.click();
      await expect(page.locator('th[aria-sort="descending"]')).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 10_000 });
    const desc = await page.locator("tbody tr").first().innerText();
    expect(asc).not.toBe(desc);
  });

  test("opening and closing entity detail restores focus (Escape)", async ({ page }) => {
    await openEntities(page);
    const trigger = page.getByRole("button", { name: /view details for aurelia ventures/i }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Direct ownership")).toBeVisible();
    await expect(dialog.getByText(/Effective ownership/i)).toBeVisible();
    await expect(dialog.getByText(/Recent entity history/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
});

test.describe("Ownership Intelligence", () => {
  async function openOwnership(page: Page) {
    await openEntities(page);
    await page.getByRole("button", { name: "Ownership", exact: true }).click();
    await expect(page.getByRole("button", { name: "Graph", exact: true })).toBeVisible();
  }

  test("graph renders custom nodes and edge percentage labels", async ({ page }) => {
    await openOwnership(page);
    await expect(page.locator(".react-flow__node")).toHaveCount(10);
    await expect(page.locator(".react-flow__controls")).toHaveCount(1);
    await expect(page.getByText("Selected path")).toBeVisible();
    // Edge labels carry direct percentages.
    const labels = await page.evaluate(() =>
      Array.from(document.querySelectorAll(".react-flow__edgelabel-renderer span")).map(
        (s) => s.textContent?.trim() ?? "",
      ),
    );
    expect(labels.length).toBe(11);
    expect(labels.every((l) => /^\d+%$/.test(l))).toBe(true);
  });

  test("selecting a node shows a contextual panel", async ({ page }) => {
    await openOwnership(page);
    const node = page.locator('.react-flow__node[aria-label*="Meridian"]').first();
    await node.click();
    await expect(page.getByRole("button", { name: /open full details/i })).toBeVisible();
  });

  test("graph percentage labels match the accessible list (equivalence)", async ({ page }) => {
    await openOwnership(page);
    const graphLabels = await page.evaluate(() =>
      Array.from(document.querySelectorAll(".react-flow__edgelabel-renderer span"))
        .map((s) => s.textContent?.trim() ?? "")
        .sort(),
    );
    // Switch to list alternative.
    await page.getByRole("button", { name: "List", exact: true }).click();
    const listRows = page.locator("table tbody tr");
    const listCount = await listRows.count();
    const listPercents = await page.evaluate(() =>
      Array.from(document.querySelectorAll("table tbody tr td:nth-child(3)"))
        .map((c) => c.textContent?.trim() ?? "")
        .sort(),
    );
    expect(listCount).toBe(11);
    expect(listPercents).toEqual(graphLabels);
  });

  test("nodes are keyboard focusable and the list conveys equivalent data", async ({ page }) => {
    await openOwnership(page);
    // Focus a node via keyboard traversal and confirm it becomes active.
    const node = page.locator('.react-flow__node[aria-label*="Aurelia Capital"]').first();
    await node.focus();
    const focused = await page.evaluate(
      () => !!document.activeElement?.classList?.contains("react-flow__node"),
    );
    expect(focused).toBe(true);
    // The list alternative is reachable and shows the same relationships.
    await page.getByRole("button", { name: "List", exact: true }).click();
    await expect(page.locator("table caption")).toContainText(/Ownership relationships/i);
    await expect(page.locator("table tbody tr")).toHaveCount(11);
  });
});
