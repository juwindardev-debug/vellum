import { test, expect, type Page } from "@playwright/test";

async function waitHydrated(page: Page) {
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
}

async function openDocuments(page: Page) {
  await page.goto("/documents", { waitUntil: "domcontentloaded" });
  await waitHydrated(page);
  await expect(page.getByRole("heading", { level: 1, name: /document vault/i })).toBeVisible();
  await expect(page.locator("tbody tr").first()).toBeVisible();
}

test.describe("Document Vault", () => {
  test("renders with single H1, summary and a populated directory", async ({ page }) => {
    await openDocuments(page);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    // Summary tiles derived from fixtures.
    await expect(page.getByText("Total records", { exact: true })).toBeVisible();
    await expect(page.getByText("Expiring soon", { exact: true }).first()).toBeVisible();
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await expect(page.getByText(/demonstration data/i).first()).toBeVisible();
  });

  test("search filters documents", async ({ page }) => {
    await openDocuments(page);
    const search = page.getByRole("searchbox", { name: /search documents/i });
    await search.fill("Certificate of Title");
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("Certificate of Title");
    await search.fill("zzz-no-match");
    await expect(page.getByText(/No documents match these filters/i)).toBeVisible();
    await page.getByRole("button", { name: /clear filters/i }).click();
    await expect(page.locator("tbody tr")).toHaveCount(10);
  });

  test("saved views and status filters work", async ({ page }) => {
    await openDocuments(page);
    await page.getByRole("button", { name: /^Expired/ }).click();
    const rows = page.locator("tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await expect(rows.nth(i)).toContainText("Expired");
    }
    // Toggle off restores the full list page.
    await page.getByRole("button", { name: /^Expired/ }).click();
    await expect(page.locator("tbody tr")).toHaveCount(10);
  });

  test("status and expiry labels use text, not colour alone", async ({ page }) => {
    await openDocuments(page);
    // There is at least one expired/expiring record with an explicit text label.
    await expect(page.getByText(/Expired \d+d ago|Expires in \d+d/).first()).toBeVisible();
  });

  test("document detail shows synthetic-data warning, version history and role access", async ({ page }) => {
    await openDocuments(page);
    const trigger = page.getByRole("button", { name: /open document certificate of title/i }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Sample document \/ synthetic data/i)).toBeVisible();
    await expect(dialog.getByText(/Version history/i)).toBeVisible();
    // Version table has rows (current + superseded).
    await expect(dialog.locator("table tbody tr").first()).toBeVisible();
    await expect(dialog.getByText(/Demo preview only/i)).toBeVisible();
    // Read-only note.
    await expect(dialog.getByText(/Historical versions are read-only/i)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("upload affordance never reports false success and states storage is deferred", async ({ page }) => {
    await openDocuments(page);
    await page.getByRole("button", { name: /upload document/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/not available yet/i)).toBeVisible();
    await expect(dialog.getByText(/Workstream 4/i).first()).toBeVisible();
    await expect(dialog.getByText(/No file was uploaded/i)).toBeVisible();
    // No success toast appears.
    await expect(page.getByText(/uploaded successfully/i)).toHaveCount(0);
    await page.getByRole("button", { name: /understood/i }).click();
    await expect(dialog).toBeHidden();
  });
});
