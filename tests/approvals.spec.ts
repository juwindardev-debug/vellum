import { test, expect, type Page } from "@playwright/test";

async function openApprovals(page: Page) {
  await page.goto("/approvals", { waitUntil: "domcontentloaded" });
  await page.locator("html[data-hydrated='true']").waitFor({ state: "attached", timeout: 20_000 });
  await expect(page.getByRole("heading", { level: 1, name: /approval center/i })).toBeVisible();
}

test.describe("Approval Center", () => {
  test("route integrity and status views", async ({ page }) => {
    await openApprovals(page);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.getByRole("button", { name: /^Pending/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/demonstration data/i).first()).toBeVisible();
  });

  test("detail shows before/proposed comparison", async ({ page }) => {
    await openApprovals(page);
    await page.getByRole("button", { name: /review approval/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Proposed change/i)).toBeVisible();
    await expect(dialog.getByRole("columnheader", { name: "Before" })).toBeVisible();
    await expect(dialog.getByRole("columnheader", { name: "Proposed" })).toBeVisible();
  });

  test("demo decision requires confirmation and is marked non-persistent", async ({ page }) => {
    await openApprovals(page);
    // Use the "All" view so the row persists after the demo decision (a decision
    // removes the item from "Pending"), which lets us verify focus restoration.
    await page.getByRole("button", { name: /^All/ }).click();
    const trigger = page.getByRole("button", { name: /review approval/i }).first();
    await trigger.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    // Approve → confirmation step appears (not immediately decided).
    await dialog.getByRole("button", { name: /^Approve$/ }).click();
    await expect(dialog.getByText(/Confirm approval/i)).toBeVisible();
    await dialog.getByRole("button", { name: /confirm demo decision/i }).click();
    // Demo-only notice, no persistence / notification claim.
    await expect(dialog.getByText(/not persisted/i).first()).toBeVisible();
    await expect(dialog.getByText(/no audit event or notification was created/i)).toBeVisible();
    // Close + focus restore.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("reject requires a reason before it can be confirmed", async ({ page }) => {
    await openApprovals(page);
    await page.getByRole("button", { name: /review approval/i }).first().click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: /^Reject$/ }).click();
    // Confirming without a reason surfaces a validation error and does not decide.
    await dialog.getByRole("button", { name: /confirm demo decision/i }).click();
    await expect(dialog.getByText(/reason is required to reject/i)).toBeVisible();
  });
});
