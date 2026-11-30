import { test, expect } from "./fixtures";

test("wishlist + compare flows", async ({ page }) => {
  await page.goto("/products");

  // wishlist
  await page.locator("article").first().getByRole("button", { name: /to wishlist/i }).click();
  await page.goto("/wishlist");
  await expect(page.getByRole("heading", { name: /Your wishlist/i })).toBeVisible();
  await expect(page.getByRole("button", { name: /Add to bag/i }).first()).toBeVisible();

  // compare
  await page.goto("/products");
  await page.locator("article").first().getByRole("button", { name: /^Compare/i }).click();
  await page.goto("/compare");
  await expect(page.getByRole("heading", { name: /Compare products/i })).toBeVisible();
});

test("coupons page lists active offers", async ({ page }) => {
  await page.goto("/coupons");
  await expect(page.getByRole("heading", { name: /Coupons/i })).toBeVisible();
});
