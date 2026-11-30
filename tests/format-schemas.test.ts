import { describe, expect, it } from "vitest";
import { discountPercent, formatDate, formatMoney, formatNumber } from "@/lib/format";
import { cn, slugify as slugifyUtil } from "@/lib/utils";
import { reviewSchema, addressSchema, cardSchema, couponSchema, productSchema } from "@/lib/schemas";

describe("formatMoney", () => {
  it("formats integer paise as rupees", () => {
    expect(formatMoney(99900, "INR")).toBe("₹999");
    expect(formatMoney(0, "INR")).toBe("₹0");
    expect(formatMoney(123456, "INR")).toBe("₹1,235"); // ₹1234.56 rounds to ₹1,235
  });

  it("converts with demo FX for USD/EUR", () => {
    expect(formatMoney(99900, "USD")).toContain("$");
    expect(formatMoney(99900, "EUR")).toContain("€");
  });

  it("discountPercent", () => {
    expect(discountPercent(50000, 100000)).toBe(50);
    expect(discountPercent(100000, 100000)).toBe(0);
    expect(discountPercent(150000, 100000)).toBe(0);
  });

  it("formatNumber + formatDate", () => {
    expect(formatNumber(123456)).toBe("1,23,456");
    expect(formatDate("2026-10-01T00:00:00.000Z")).toContain("2026");
  });
});

describe("slugify", () => {
  it("normalises names", () => {
    expect(slugifyUtil("Aurora ANC Wireless Earbuds!")).toBe("aurora-anc-wireless-earbuds");
    expect(slugifyUtil("  Hello   World ")).toBe("hello-world");
  });
});

describe("cn", () => {
  it("merges classes", () => {
    expect(cn("px-2", false && "hidden", "px-4")).toBe("px-4");
  });
});

describe("schemas", () => {
  it("review requires rating 1-5 + content", () => {
    expect(reviewSchema.safeParse({ rating: 5, title: "Great product", body: "Works really well" }).success).toBe(true);
    expect(reviewSchema.safeParse({ rating: 6, title: "Great", body: "works really well" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 5, title: "no", body: "short" }).success).toBe(false);
  });

  it("address requires Indian pincode + phone", () => {
    const base = { label: "Home", line1: "1 Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038", phone: "9876543210" };
    expect(addressSchema.safeParse(base).success).toBe(true);
    expect(addressSchema.safeParse({ ...base, pincode: "1234" }).success).toBe(false);
    expect(addressSchema.safeParse({ ...base, phone: "12345" }).success).toBe(false);
  });

  it("card requires 16 digits, MM/YY, cvv", () => {
    const card = { number: "4242 4242 4242 4242", name: "AARAV SHARMA", expiry: "12/30", cvv: "123" };
    expect(cardSchema.safeParse(card).success).toBe(true);
    expect(cardSchema.safeParse({ ...card, number: "4242" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...card, expiry: "13/30" }).success).toBe(false);
    expect(cardSchema.safeParse({ ...card, expiry: "01/20" }).success).toBe(false); // expired
  });

  it("coupon schema", () => {
    const coupon = { code: "save20", description: "20% off everything", type: "percent", value: 20, minOrderRupees: 0, expiresAt: "2027-01-01" };
    const parsed = couponSchema.safeParse(coupon);
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.code).toBe("SAVE20"); // uppercased
  });

  it("product schema paise conversion inputs", () => {
    const product = { name: "Test Product", categoryId: "audio", brandId: "b1", priceRupees: 999, mrpRupees: 1299, stock: 5, description: "A long enough description here", status: "active" };
    expect(productSchema.safeParse(product).success).toBe(true);
    expect(productSchema.safeParse({ ...product, mrpRupees: 100 }).success).toBe(false); // MRP < price
  });
});
