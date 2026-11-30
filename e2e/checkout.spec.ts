import { test, expect } from "./fixtures";

test("add to bag → cart totals → checkout flow", async ({ page }) => {
  await page.goto("/products");
  const firstCard = page.locator("article").first();
  const name = await firstCard.locator("h3, a").first().textContent();

  await page.goto("/products");
  await page.locator("article").first().getByRole("button", { name: /Add to bag/i }).click();

  await page.goto("/cart");
  await expect(page.getByText(/in your bag/i)).toBeVisible();
  await expect(page.getByText(/Order summary/i)).toBeVisible();
  await expect(page.getByRole("button", { name: /Proceed to checkout/i })).toBeVisible();

  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: /Almost yours/i })).toBeVisible();

  // Step 1 contact
  await page.getByLabel(/Full name/i).fill("Aarav Sharma");
  await page.getByLabel(/Email/i).fill("aarav@example.com");
  await page.getByLabel(/Phone/i).fill("9876543210");
  await page.getByRole("button", { name: /Continue to address/i }).click();

  // Step 2 address
  await page.getByLabel(/Address line 1/i).fill("1 Indiranagar, Bengaluru");
  await page.getByLabel(/City/i).fill("Bengaluru");
  await page.getByLabel(/State/i).fill("Karnataka");
  await page.getByLabel(/PIN code/i).fill("560038");
  await page.getByLabel(/^Phone$/i).fill("9876543210");
  await page.getByRole("button", { name: /Continue to delivery/i }).click();

  // Step 3 delivery
  await page.getByRole("button", { name: /Continue to payment/i }).click();

  // Step 4 payment → COD
  await page.getByRole("button", { name: /Cash on delivery/i }).click();
  await page.getByRole("button", { name: /Review order/i }).click();

  // Step 5 review + place
  await page.getByLabel(/I understand this is a demo store/i).check();
  await page.getByRole("button", { name: /Place demo order/i }).click();

  await expect(page).toHaveURL(/\/checkout\/success\?order=/);
  await expect(page.getByRole("heading", { name: /Thank you/i })).toBeVisible();
  await expect(page.getByText(/Order timeline/i)).toBeVisible();

  if (name) await expect(page.locator("body")).toContainText(name.trim().slice(0, 12));
});

test("coupon WELCOME10 applies in cart", async ({ page }) => {
  await page.goto("/products");
  await page.locator("article").first().getByRole("button", { name: /Add to bag/i }).click();
  await page.goto("/cart");
  await page.getByPlaceholder(/Coupon code/i).fill("WELCOME10");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(page.getByText(/WELCOME10/i).first()).toBeVisible();
});
