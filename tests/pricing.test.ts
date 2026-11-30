import { describe, expect, it } from "vitest";
import {
  calculateCartSavings,
  calculateCartSubtotal,
  calculateCouponDiscount,
  calculateFinalTotal,
  calculateShipping,
  calculateTax,
  validateCoupon,
} from "@/lib/commerce/pricing";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING, EXPRESS_SHIPPING } from "@/lib/constants";
import type { Coupon } from "@/data/types";

const line = { unitPrice: 100000, qty: 2, mrp: 120000, categoryId: "audio" };

function coupon(partial: Partial<Coupon>): Coupon {
  return {
    id: "cp-test",
    code: "TEST",
    description: "test coupon",
    type: "percent",
    value: 10,
    minOrder: 0,
    expiresAt: "2099-01-01T00:00:00.000Z",
    usageLimit: null,
    usedCount: 0,
    stackable: false,
    active: true,
    ...partial,
  };
}

describe("pricing", () => {
  it("sums subtotal in paise", () => {
    expect(calculateCartSubtotal([line])).toBe(200000);
  });

  it("computes MRP savings", () => {
    expect(calculateCartSavings([line])).toBe(40000); // 20000 * 2
  });

  it("applies percent discount to eligible lines", () => {
    expect(calculateCouponDiscount(coupon({ type: "percent", value: 10 }), 200000, [line])).toBe(20000);
  });

  it("caps flat discount at subtotal", () => {
    expect(calculateCouponDiscount(coupon({ type: "flat", value: 99999900 }), 200000, [line])).toBe(200000);
  });

  it("flat discount in paise", () => {
    expect(calculateCouponDiscount(coupon({ type: "flat", value: 50000 }), 200000, [line])).toBe(50000);
  });

  it("freeShipping coupons give no amount discount", () => {
    expect(calculateCouponDiscount(coupon({ type: "freeShipping" }), 200000, [line])).toBe(0);
  });

  it("category-restricted coupons only count eligible lines", () => {
    const lines = [line, { ...line, categoryId: "fashion" }];
    const discount = calculateCouponDiscount(coupon({ type: "percent", value: 10, categoryIds: ["audio"] }), 400000, lines);
    expect(discount).toBe(20000); // only the audio line
  });

  it("GST rate per category", () => {
    expect(calculateTax([{ unitPrice: 100000, qty: 1, categoryId: "audio" }])).toBe(18000); // 18%
    expect(calculateTax([{ unitPrice: 100000, qty: 1, categoryId: "fashion" }])).toBe(12000); // 12%
  });

  it("free standard shipping over threshold", () => {
    expect(calculateShipping(FREE_SHIPPING_THRESHOLD, "standard")).toBe(0);
    expect(calculateShipping(FREE_SHIPPING_THRESHOLD - 1, "standard")).toBe(STANDARD_SHIPPING);
    expect(calculateShipping(0, "express")).toBe(EXPRESS_SHIPPING);
    expect(calculateShipping(99999999, "pickup")).toBe(0);
  });

  it("final total never negative", () => {
    expect(calculateFinalTotal({ subtotal: 1000, couponDiscount: 9999, shipping: 0, tax: 0 })).toBe(0);
    expect(calculateFinalTotal({ subtotal: 100000, couponDiscount: 10000, shipping: 4900, tax: 18000 })).toBe(112900);
  });
});

describe("coupon validation", () => {
  it("rejects unknown, inactive, expired", () => {
    expect(validateCoupon(undefined, 100000, [line]).ok).toBe(false);
    expect(validateCoupon(coupon({ active: false }), 100000, [line]).ok).toBe(false);
    expect(validateCoupon(coupon({ expiresAt: "2020-01-01T00:00:00.000Z" }), 100000, [line], { now: new Date("2026-01-01") }).ok).toBe(false);
  });

  it("enforces min order", () => {
    const result = validateCoupon(coupon({ minOrder: 500000 }), 100000, [line]);
    expect(result.ok).toBe(false);
    expect(result.code).toBe("min-order");
  });

  it("enforces usage limit", () => {
    const result = validateCoupon(coupon({ usageLimit: 5, usedCount: 5 }), 100000, [line]);
    expect(result.ok).toBe(false);
    expect(result.code).toBe("usage-limit");
  });

  it("enforces category restriction", () => {
    const result = validateCoupon(coupon({ categoryIds: ["fashion"] }), 100000, [line]);
    expect(result.ok).toBe(false);
    expect(result.code).toBe("category");
  });

  it("accepts a valid coupon", () => {
    expect(validateCoupon(coupon({}), 100000, [line]).ok).toBe(true);
  });
});
