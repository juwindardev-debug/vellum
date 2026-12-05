import { test, expect } from "@playwright/test";

/**
 * WS4.2 — Managed Better Auth integration (unauthenticated + UI flows).
 *
 * These run against a DATABASE-mode dev server with live Neon Auth configured.
 * They cover everything that does NOT require an outbound verification email or
 * creating a real user account:
 *   - protected routes redirect unauthenticated users to sign-in
 *   - the VELLUM sign-in / sign-up UIs render (premium, not generic)
 *   - invalid credentials are rejected with an honest message
 *   - a direct API request without a session is denied (401)
 *
 * The full signed-in lifecycle (sign-up → reload → sign-out) is verified manually
 * with an email the owner controls; see the report.
 */

test.describe("Unauthenticated access gates", () => {
  test("protected workspace route redirects to sign-in", async ({ page }) => {
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
    await expect(page.getByRole("heading", { name: /sign in to vellum/i })).toBeVisible();
  });

  test("onboarding requires authentication", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
  });

  test("direct API request without a session is denied", async ({ request }) => {
    const res = await request.post("/api/workspace/create", { data: { kind: "blank" } });
    expect(res.status()).toBe(401);
  });
});

test.describe("VELLUM auth UI (brand-preserving)", () => {
  test("sign-in page renders VELLUM UI with a sign-up link", async ({ page }) => {
    await page.goto("/auth/sign-in");
    await expect(page.getByRole("heading", { name: /sign in to vellum/i })).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.getByRole("link", { name: /create an account/i })).toBeVisible();
  });

  test("sign-up page renders VELLUM UI fields", async ({ page }) => {
    await page.goto("/auth/sign-up");
    await expect(page.getByRole("heading", { name: /create your vellum account/i })).toBeVisible();
    await expect(page.locator("#name")).toBeVisible();
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.locator("#confirm")).toBeVisible();
  });

  test("sign-in and sign-up pages link to each other", async ({ page }) => {
    await page.goto("/auth/sign-in");
    await page.getByRole("link", { name: /create an account/i }).click();
    await expect(page).toHaveURL(/\/auth\/sign-up/);
    await page.getByRole("link", { name: /^sign in$/i }).click();
    await expect(page).toHaveURL(/\/auth\/sign-in/);
  });

  test("sign-up validates mismatched passwords client-side", async ({ page }) => {
    await page.goto("/auth/sign-up");
    await page.locator("#name").fill("Test Person");
    await page.locator("#email").fill("not-a-real-user@example.invalid");
    await page.locator("#password").fill("Password123!");
    await page.locator("#confirm").fill("Different456!");
    await page.getByRole("button", { name: /create account/i }).click();
    await expect(page.locator("form p[role=alert], p[role=alert]").first()).toContainText(/passwords do not match/i);
  });
});

test.describe("Invalid credentials", () => {
  test("wrong email/password shows an invalid-credentials message", async ({ page }) => {
    await page.goto("/auth/sign-in");
    // Switch to password mode.
    await page.getByRole("button", { name: /^password$/i }).click();
    await page.locator("#email").fill("nonexistent-veilum-test@example.invalid");
    await page.locator("#password").fill("WrongPassword123!");
    await page.getByRole("button", { name: /^sign in$/i }).click();
    // Honest invalid-credentials message (scoped to the form's error paragraph;
    // excludes Next's route-announcer div[role=alert]).
    await expect(page.locator("p[role=alert]").first()).toContainText(/invalid email or password/i, { timeout: 20_000 });
  });
});
