import type {
  Address,
  Coupon,
  DeliveryMethod,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
} from "@/data/types";
import {
  calculateCartSavings,
  calculateCouponDiscount,
  calculateFinalTotal,
  calculateShipping,
  calculateTax,
} from "@/lib/commerce/pricing";
import { uid } from "@/lib/utils";

export const ORDER_FLOW: OrderStatus[] = [
  "Placed",
  "Packed",
  "Shipped",
  "Out for delivery",
  "Delivered",
];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  Placed: ["Packed", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Out for delivery"],
  "Out for delivery": ["Delivered"],
  Delivered: ["Returned"],
  Cancelled: [],
  Returned: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return TRANSITIONS[from].includes(to);
}

export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  if (status === "Cancelled" || status === "Returned" || status === "Delivered") return null;
  const index = ORDER_FLOW.indexOf(status);
  return index >= 0 && index < ORDER_FLOW.length - 1 ? ORDER_FLOW[index + 1] : null;
}

/** Apply a status change only when it is a legal transition. */
export function updateDemoOrderStatus(
  order: Order,
  status: OrderStatus,
  at: Date = new Date(),
  note?: string
): Order {
  if (order.status === status) return order;
  if (!canTransition(order.status, status)) {
    throw new Error(`Invalid status transition: ${order.status} → ${status}`);
  }
  return {
    ...order,
    status,
    statusHistory: [...order.statusHistory, { status, at: at.toISOString(), note }],
  };
}

export interface CreateOrderInput {
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  address: Address;
  billingAddress?: Address;
  items: OrderItem[];
  coupon?: Coupon;
  deliveryMethod: DeliveryMethod;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  idempotencyKey?: string;
  paymentStatus?: "paid" | "pending" | "failed" | "refunded";
  now?: Date;
}

/**
 * Re-verify item prices, active status, and live variant stock against the catalog.
 * Ensures client-submitted item prices cannot override catalog pricing.
 */
export function resolveVerifiedOrderItems(
  items: OrderItem[],
  products: Product[]
): { ok: true; items: OrderItem[] } | { ok: false; error: string } {
  if (items.length === 0) {
    return { ok: false, error: "Your order has no items." };
  }
  const verified: OrderItem[] = [];
  for (const item of items) {
    if (!Number.isInteger(item.qty) || item.qty <= 0) {
      return { ok: false, error: `Invalid quantity for ${item.name}.` };
    }
    const product = products.find((p) => p.id === item.productId);
    if (!product || product.status !== "active") {
      return { ok: false, error: `${item.name} is no longer available.` };
    }
    const variant = product.variants.find((v) => v.id === item.variantId);
    if (!variant) {
      return { ok: false, error: `Selected option for ${product.name} is unavailable.` };
    }
    if (variant.stock < item.qty) {
      return {
        ok: false,
        error:
          variant.stock === 0
            ? `${product.name} (${variant.name}) is out of stock.`
            : `Only ${variant.stock} left in stock for ${product.name} (${variant.name}).`,
      };
    }
    verified.push({
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      variantName: variant.name,
      image: variant.image ?? product.images[0],
      unitPrice: variant.price,
      mrp: variant.mrp,
      qty: item.qty,
      categoryId: product.categoryId,
    });
  }
  return { ok: true, items: verified };
}

/** Enforce 7-day post-delivery return eligibility window. */
export function isReturnEligible(order: Order, now: Date = new Date()): { ok: boolean; error?: string } {
  if (order.status !== "Delivered") {
    return { ok: false, error: "Returns are available only after delivery." };
  }
  const deliveredEvent = [...order.statusHistory].reverse().find((e) => e.status === "Delivered");
  const deliveredAt = new Date(deliveredEvent?.at ?? order.createdAt).getTime();
  const days = (now.getTime() - deliveredAt) / 86_400_000;
  if (days > 7) {
    return { ok: false, error: "The 7-day return window for this order has expired." };
  }
  return { ok: true };
}

/** Build a complete demo order, computing every total from scratch. */
export function createDemoOrder(input: CreateOrderInput): Order {
  const now = input.now ?? new Date();
  const subtotal = input.items.reduce((total, item) => total + item.unitPrice * item.qty, 0);
  const savings = calculateCartSavings(
    input.items.map((item) => ({
      unitPrice: item.unitPrice,
      mrp: item.mrp,
      qty: item.qty,
      categoryId: item.categoryId,
    }))
  );
  const couponDiscount = input.coupon
    ? calculateCouponDiscount(
        input.coupon,
        subtotal,
        input.items.map((item) => ({
          unitPrice: item.unitPrice,
          qty: item.qty,
          categoryId: item.categoryId,
        }))
      )
    : 0;
  const baseShipping = calculateShipping(subtotal, input.deliveryMethod);
  const shipping = input.coupon?.type === "freeShipping" ? 0 : baseShipping;
  const tax = calculateTax(
    input.items.map((item) => ({
      unitPrice: item.unitPrice,
      qty: item.qty,
      categoryId: item.categoryId,
    }))
  );
  const total = calculateFinalTotal({ subtotal, couponDiscount, shipping, tax });

  return {
    id: uid("order"),
    number: `SV-${now.getFullYear()}-${now.getTime().toString().slice(-6)}`,
    userId: input.userId,
    customerName: input.customerName,
    email: input.email,
    phone: input.phone,
    items: input.items,
    subtotal,
    savings,
    couponCode: input.coupon?.code,
    couponDiscount,
    shipping,
    tax,
    total,
    status: "Placed",
    paymentMethod: input.paymentMethod,
    paymentLabel: input.paymentLabel,
    address: input.address,
    billingAddress: input.billingAddress ?? input.address,
    deliveryMethod: input.deliveryMethod,
    statusHistory: [{ status: "Placed", at: now.toISOString() }],
    createdAt: now.toISOString(),
    trackingId: `SVT${now.getTime().toString().slice(-8)}`,
    idempotencyKey: input.idempotencyKey,
    paymentStatus:
      input.paymentStatus ?? (input.paymentMethod === "cod" ? "pending" : "paid"),
  };
}

/** Demo auto-advance: move an order one step forward where legal. */
export function advanceDemoOrder(order: Order, now: Date = new Date()): Order {
  const next = nextOrderStatus(order.status);
  if (!next) return order;
  return updateDemoOrderStatus(order, next, now, "Auto-advanced by demo mode");
}

export function orderStatusTone(status: OrderStatus) {
  switch (status) {
    case "Delivered":
      return "success" as const;
    case "Cancelled":
    case "Returned":
      return "danger" as const;
    case "Shipped":
    case "Out for delivery":
      return "info" as const;
    default:
      return "warning" as const;
  }
}

export function estimatedDelivery(order: Order) {
  const days = order.deliveryMethod === "express" ? 2 : order.deliveryMethod === "pickup" ? 0 : 5;
  const date = new Date(new Date(order.createdAt).getTime() + days * 86_400_000);
  return date;
}
