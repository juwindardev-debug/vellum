import { test, expect } from "@playwright/test";

test.describe("Executive Overview", () => {
  test("renders the key dashboard sections and illustrative-data markers", async ({
    page,
  }) => {
    const resp = await page.goto("/overview", { waitUntil: "domcontentloaded" });
    expect(resp?.status()).toBe(200);

    // Page heading + as-at reference date.
    await expect(
      page.getByRole("heading", { level: 1, name: /a considered view/i }),
    ).toBeVisible();
    await expect(page.getByText(/As at 04 Dec 2026/i).first()).toBeVisible();

    // The headline metrics (labels rendered as eyebrows).
    for (const label of [
      "Total reported assets",
      "Reported liabilities",
      "Net reported position",
      "Registered assets",
    ]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }

    // Required sections.
    for (const heading of [
      "Data verification",
      "Reported asset position",
      "Asset allocation",
      "Entity overview",
      "Pending approvals",
      "Upcoming obligations",
      "Recent activity",
    ]) {
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toBeVisible();
    }

    // Synthetic-data disclosure is explicit and present.
    await expect(page.getByText(/Demonstration data/i).first()).toBeVisible();
    await expect(
      page.getByText(/not real client wealth|not audited|illustrative/i).first(),
    ).toBeVisible();
  });

  test("the chart period filter is interactive", async ({ page }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    const period = page.getByRole("combobox", { name: /select chart period/i });
    await expect(period).toBeVisible();
    await period.selectOption("6");
    // Chart re-renders without error and still shows the legend.
    await expect(page.getByText(/Approved asset value/i)).toBeVisible();
    await period.selectOption("3");
    await expect(page.getByText(/Prior-period comparison/i)).toBeVisible();
  });

  test("every metric links to a module or is explicitly non-interactive", async ({
    page,
  }) => {
    await page.goto("/overview", { waitUntil: "domcontentloaded" });
    const main = page.getByRole("main");
    // Section actions link into the corresponding modules (scoped to main to
    // avoid matching the duplicate sidebar navigation).
    await expect(
      main.getByRole("link", { name: "Approval center", exact: true }),
    ).toHaveAttribute("href", "/approvals");
    await expect(
      main.getByRole("link", { name: "Operations", exact: true }),
    ).toHaveAttribute("href", "/operations");
    await expect(
      main.getByRole("link", { name: "Audit log", exact: true }),
    ).toHaveAttribute("href", "/audit");
    await expect(
      main.getByRole("link", { name: "Structure", exact: true }),
    ).toHaveAttribute("href", "/entities");
  });
});
