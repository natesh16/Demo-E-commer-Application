import type { Coupon, DeliveryMethod } from "@/data/types";
import {
  DEFAULT_TAX_RATE,
  EXPRESS_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING,
  TAX_RATES,
} from "@/lib/constants";

/** A line used by the pure pricing functions. All money in integer paise. */
export interface PricedLine {
  unitPrice: number;
  qty: number;
  mrp?: number;
  categoryId?: string;
}

export interface DiscountInfo {
  amount: number;
  percent: number;
}

/** Savings of a single product against its MRP. */
export function calculateProductDiscount(price: number, mrp: number): DiscountInfo {
  if (mrp <= 0 || price >= mrp) return { amount: 0, percent: 0 };
  return {
    amount: mrp - price,
    percent: Math.round(((mrp - price) / mrp) * 100),
  };
}

/** Sum of unitPrice × qty. */
export function calculateCartSubtotal(lines: PricedLine[]) {
  return lines.reduce((total, line) => total + line.unitPrice * line.qty, 0);
}

/** Total MRP savings across a cart. */
export function calculateCartSavings(lines: PricedLine[]) {
  return lines.reduce(
    (total, line) =>
      total + Math.max(0, (line.mrp ?? line.unitPrice) - line.unitPrice) * line.qty,
    0
  );
}

/** Standard is free above the threshold; express is a flat fee; pickup is free. */
export function calculateShipping(subtotal: number, method: DeliveryMethod = "standard") {
  if (method === "pickup") return 0;
  if (method === "express") return EXPRESS_SHIPPING;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}

/** GST estimate, weighted per line category. */
export function calculateTax(lines: PricedLine[], overrideRate?: number) {
  const tax = lines.reduce((total, line) => {
    const rate = overrideRate ?? (line.categoryId ? TAX_RATES[line.categoryId] : undefined) ?? DEFAULT_TAX_RATE;
    return total + line.unitPrice * line.qty * rate;
  }, 0);
  return Math.round(tax);
}

export type CouponErrorCode =
  | "not-found"
  | "inactive"
  | "expired"
  | "min-order"
  | "category"
  | "usage-limit"
  | "stacking";

export interface CouponValidation {
  ok: boolean;
  code?: CouponErrorCode;
  message: string;
  eligibleSubtotal?: number;
}

/** Validate a coupon against the cart, with a friendly message for each failure. */
export function validateCoupon(
  coupon: Coupon | undefined,
  subtotal: number,
  lines: PricedLine[],
  options: { now?: Date; otherCoupon?: Coupon } = {}
): CouponValidation {
  if (!coupon) {
    return { ok: false, code: "not-found", message: "That coupon code does not exist. Check the spelling and try again." };
  }
  const now = options.now ?? new Date();
  if (!coupon.active) {
    return { ok: false, code: "inactive", message: `${coupon.code} is paused and cannot be used right now.` };
  }
  if (new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { ok: false, code: "expired", message: `${coupon.code} expired on ${new Date(coupon.expiresAt).toLocaleDateString("en-IN")}.` };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, code: "usage-limit", message: `${coupon.code} has reached its usage limit.` };
  }
  if (options.otherCoupon && !coupon.stackable && !options.otherCoupon.stackable) {
    return { ok: false, code: "stacking", message: `${coupon.code} cannot be combined with ${options.otherCoupon.code}.` };
  }

  const eligibleLines = coupon.categoryIds?.length
    ? lines.filter((line) => line.categoryId && coupon.categoryIds?.includes(line.categoryId))
    : lines;
  const eligibleSubtotal = calculateCartSubtotal(eligibleLines);

  if (coupon.categoryIds?.length && eligibleSubtotal === 0) {
    return {
      ok: false,
      code: "category",
      message: `${coupon.code} only applies to selected categories. Add an eligible item to use it.`,
    };
  }
  if (eligibleSubtotal < coupon.minOrder) {
    const shortfall = coupon.minOrder - eligibleSubtotal;
    return {
      ok: false,
      code: "min-order",
      message: `Add ${(shortfall / 100).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
      })} more to use ${coupon.code} (minimum order ₹${(coupon.minOrder / 100).toLocaleString("en-IN")}).`,
    };
  }
  return { ok: true, message: `${coupon.code} applied successfully.`, eligibleSubtotal };
}

/** Discount in paise. Free-shipping coupons return 0 (they affect shipping). */
export function calculateCouponDiscount(
  coupon: Coupon,
  subtotal: number,
  lines: PricedLine[]
): number {
  if (!coupon.active || coupon.type === "freeShipping") return 0;
  const eligibleLines = coupon.categoryIds?.length
    ? lines.filter((line) => line.categoryId && coupon.categoryIds?.includes(line.categoryId))
    : lines;
  const eligibleSubtotal = calculateCartSubtotal(eligibleLines);
  if (eligibleSubtotal <= 0) return 0;
  if (coupon.type === "percent") {
    return Math.round((eligibleSubtotal * coupon.value) / 100);
  }
  return Math.min(coupon.value, eligibleSubtotal);
}

export interface TotalInput {
  subtotal: number;
  couponDiscount: number;
  shipping: number;
  tax: number;
}

/** Final payable amount, clamped at zero. */
export function calculateFinalTotal({ subtotal, couponDiscount, shipping, tax }: TotalInput) {
  return Math.max(0, subtotal - couponDiscount + shipping + tax);
}
