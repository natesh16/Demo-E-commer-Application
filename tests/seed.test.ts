import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  seedAnalytics,
  seedBrands,
  seedCategories,
  seedCoupons,
  seedCustomers,
  seedOrders,
  seedProducts,
  seedReviews,
  seedUsers,
} from "@/data/seed";

describe("seed data", () => {
  it("has 60 products", () => {
    expect(seedProducts).toHaveLength(60);
  });

  it("has 8 categories", () => {
    expect(seedCategories).toHaveLength(8);
  });

  it("has 12 brands", () => {
    expect(seedBrands).toHaveLength(12);
  });

  it("has 24 customers", () => {
    expect(seedCustomers).toHaveLength(24);
  });

  it("has 30 orders", () => {
    expect(seedOrders).toHaveLength(30);
  });

  it("has 10 coupons", () => {
    expect(seedCoupons).toHaveLength(10);
  });

  it("has 200+ reviews", () => {
    expect(seedReviews.length).toBeGreaterThanOrEqual(200);
  });

  it("money is integer paise", () => {
    for (const product of seedProducts) {
      expect(Number.isInteger(product.price)).toBe(true);
      expect(Number.isInteger(product.mrp)).toBe(true);
      expect(product.price).toBeGreaterThan(0);
      expect(product.mrp).toBeGreaterThanOrEqual(product.price);
      for (const variant of product.variants) {
        expect(Number.isInteger(variant.price)).toBe(true);
        expect(Number.isInteger(variant.stock)).toBe(true);
      }
    }
  });

  it("products reference valid category + brand + local images", () => {
    const categoryIds = new Set(seedCategories.map((category) => category.id));
    const brandIds = new Set(seedBrands.map((brand) => brand.id));
    for (const product of seedProducts) {
      expect(categoryIds.has(product.categoryId)).toBe(true);
      expect(brandIds.has(product.brandId)).toBe(true);
      expect(product.images[0].startsWith("/products/")).toBe(true);
      expect(product.images[0]).toMatch(/\.(jpg|jpeg|png|webp)$/i);
      const localPath = path.join(process.cwd(), "public", product.images[0].replace(/^\//, ""));
      expect(fs.existsSync(localPath)).toBe(true);
    }
  });

  it("unique slugs + ids", () => {
    expect(new Set(seedProducts.map((product) => product.slug)).size).toBe(60);
    expect(new Set(seedProducts.map((product) => product.id)).size).toBe(60);
  });

  it("coupons: minOrder + value in paise where applicable", () => {
    for (const coupon of seedCoupons) {
      expect(Number.isInteger(coupon.minOrder)).toBe(true);
      expect(coupon.code).toBe(coupon.code.toUpperCase());
    }
  });

  it("orders reference valid products", () => {
    const ids = new Set(seedProducts.map((product) => product.id));
    for (const order of seedOrders) {
      expect(order.items.length).toBeGreaterThan(0);
      expect(Number.isInteger(order.total)).toBe(true);
      for (const item of order.items) expect(ids.has(item.productId)).toBe(true);
    }
  });

  it("demo users", () => {
    const emails = seedUsers.map((user) => user.email);
    expect(emails).toContain("aarav@example.com");
    expect(emails).toContain("admin@shopverse.dev");
    expect(seedUsers.find((user) => user.email === "admin@shopverse.dev")?.role).toBe("admin");
  });

  it("analytics has 12 months", () => {
    expect(seedAnalytics).toHaveLength(12);
  });
});
