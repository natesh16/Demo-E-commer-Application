import { test, expect } from "./fixtures";

test("help center filters FAQs and opens chat", async ({ page }) => {
  await page.goto("/help");
  await expect(page.getByRole("heading", { name: /How can we help/i })).toBeVisible();

  await page.getByLabel(/Search help topics/i).fill("refund");
  await expect(page.getByText(/What is the return policy/i)).toBeVisible();
  await expect(page.getByText(/How long does delivery take/i)).toBeHidden();

  await page.getByRole("button", { name: /Start chat/i }).click();
  await expect(page.getByRole("dialog", { name: /Shopverse support/i })).toBeVisible();
});

test("design system page renders tokens and overlays", async ({ page }) => {
  await page.goto("/design");
  await expect(page.getByRole("heading", { name: /Design system/i })).toBeVisible();
  await expect(page.getByText("--primary", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Open modal/i }).click();
  await expect(page.getByRole("dialog", { name: /Modal specimen/i })).toBeVisible();
  await page.getByRole("button", { name: /Close dialog/i }).click();
  await expect(page.getByRole("dialog", { name: /Modal specimen/i })).toBeHidden();
});

test("guest can track a seeded order", async ({ page }) => {
  await page.goto("/track");
  await expect(page.getByRole("heading", { name: /Track your order/i })).toBeVisible();

  await page.getByRole("button", { name: /Fill these details/i }).click();
  await page.getByRole("button", { name: /^Track$/i }).click();

  await expect(page).toHaveURL(/order=SV-2026-1001/);
  await expect(page.getByRole("heading", { name: "SV-2026-1001" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Items in this order/i })).toBeVisible();
  await expect(page.getByText(/Delivering to/i)).toBeVisible();
});

test("unknown tracking details show a helpful empty state", async ({ page }) => {
  await page.goto("/track?order=SV-2026-9999&email=nobody@example.com");
  await expect(page.getByText(/No matching order in this browser/i)).toBeVisible();
});
