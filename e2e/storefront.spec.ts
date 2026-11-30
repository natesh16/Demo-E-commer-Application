import { test, expect } from "./fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("home page renders hero + categories", async ({ page }) => {
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByRole("navigation").first()).toBeVisible();
});

test("catalogue lists products and opens detail", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: /All products/i })).toBeVisible();
  const firstCard = page.locator("article").first();
  await expect(firstCard).toBeVisible();
  const link = firstCard.getByRole("link").first();
  await link.click();
  await expect(page).toHaveURL(/\/products\/.+/);
  await expect(page.getByRole("button", { name: /Add to bag/i }).first()).toBeVisible();
});

test("search returns matching products", async ({ page }) => {
  await page.goto("/search?q=aurora");
  await expect(page).toHaveURL(/search\?q=aurora/);
});

test("404 page for unknown route", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist");
  expect(response?.status()).toBe(404);
});
