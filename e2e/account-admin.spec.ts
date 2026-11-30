import { test, expect } from "./fixtures";

test("demo customer sign in → account", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Customer demo/i }).click();
  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByRole("heading", { name: /Welcome back/i })).toBeVisible();
});

test("register creates a local account", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel(/Full name/i).fill("Test User");
  await page.getByLabel(/Email/i).fill("test.user@example.com");
  await page.getByLabel(/Phone/i).fill("9876543210");
  await page.getByLabel(/^Password$/i).fill("secret123");
  await page.getByLabel(/Confirm/i).fill("secret123");
  await page.getByText(/I accept the demo terms/i).click();
  await page.getByRole("button", { name: /Create account/i }).click();
  await expect(page).toHaveURL(/\/account/);
});

test("admin can access dashboard", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Admin demo/i }).click();
  await expect(page).toHaveURL(/\/admin/);
  await expect(page.getByRole("heading", { name: /Overview/i })).toBeVisible();

  // admin products
  await page.goto("/admin/products");
  await expect(page.getByRole("heading", { name: /Products/i })).toBeVisible();

  // admin orders
  await page.goto("/admin/orders");
  await expect(page.getByRole("heading", { name: /Orders/i })).toBeVisible();
});

test("non-admin cannot see admin", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /Customer demo/i }).click();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/account/);
});
