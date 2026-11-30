import { describe, expect, it } from "vitest";
import {
  canTransition,
  createDemoOrder,
  estimatedDelivery,
  nextOrderStatus,
  ORDER_FLOW,
  updateDemoOrderStatus,
  type CreateOrderInput,
} from "@/lib/commerce/orders";
import type { Address, OrderItem } from "@/data/types";

const address: Address = {
  id: "a1",
  label: "Home",
  line1: "1 Indiranagar",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560038",
  phone: "9876543210",
  isDefault: true,
};

const item: OrderItem = {
  productId: "p01",
  variantId: "p01-v1",
  name: "Aurora ANC Wireless Earbuds",
  variantName: "Midnight",
  image: "/products/p01-1.jpg",
  unitPrice: 399900,
  mrp: 599900,
  qty: 1,
  categoryId: "audio",
};

const input: CreateOrderInput = {
  userId: "u-demo",
  customerName: "Aarav Sharma",
  email: "aarav@example.com",
  phone: "9876543210",
  address,
  items: [item],
  deliveryMethod: "standard",
  paymentMethod: "upi",
  paymentLabel: "UPI · demo@okhdfcbank",
  now: new Date("2026-10-01T10:00:00.000Z"),
};

describe("createDemoOrder", () => {
  it("computes totals in integer paise", () => {
    const order = createDemoOrder(input);
    expect(Number.isInteger(order.total)).toBe(true);
    expect(order.subtotal).toBe(399900);
    expect(order.savings).toBe(200000);
    expect(order.status).toBe("Placed");
    expect(order.statusHistory[0].status).toBe("Placed");
    expect(order.number).toMatch(/^SV-/);
    expect(order.trackingId.length).toBeGreaterThan(0);
  });

  it("applies coupon discount", () => {
    const order = createDemoOrder({
      ...input,
      coupon: {
        id: "cp",
        code: "TEST10",
        description: "10%",
        type: "percent",
        value: 10,
        minOrder: 0,
        expiresAt: "2099-01-01T00:00:00.000Z",
        usageLimit: null,
        usedCount: 0,
        stackable: false,
        active: true,
      },
    });
    expect(order.couponDiscount).toBe(39990);
    expect(order.couponCode).toBe("TEST10");
    expect(order.total).toBeLessThan(order.subtotal + order.shipping + order.tax);
  });
});

describe("order lifecycle", () => {
  it("follows ORDER_FLOW", () => {
    let order = createDemoOrder(input);
    expect(nextOrderStatus(order.status)).toBe("Packed");
    order = updateDemoOrderStatus(order, "Packed", new Date("2026-10-02"), "packed");
    order = updateDemoOrderStatus(order, "Shipped", new Date("2026-10-03"));
    order = updateDemoOrderStatus(order, "Out for delivery", new Date("2026-10-04"));
    order = updateDemoOrderStatus(order, "Delivered", new Date("2026-10-05"));
    expect(order.status).toBe("Delivered");
    expect(order.statusHistory.map((event) => event.status)).toEqual([
      "Placed",
      "Packed",
      "Shipped",
      "Out for delivery",
      "Delivered",
    ]);
    expect(nextOrderStatus(order.status)).toBeNull();
  });

  it("canTransition rules", () => {
    expect(canTransition("Placed", "Packed")).toBe(true);
    expect(canTransition("Placed", "Cancelled")).toBe(true);
    expect(canTransition("Shipped", "Cancelled")).toBe(false);
    expect(canTransition("Delivered", "Returned")).toBe(true);
    expect(canTransition("Cancelled", "Packed")).toBe(false);
    expect(ORDER_FLOW.length).toBe(5);
  });

  it("cancellation allowed pre-ship only", () => {
    expect(canTransition("Packed", "Cancelled")).toBe(true);
    expect(canTransition("Shipped", "Cancelled")).toBe(false);
  });

  it("throws on invalid transition", () => {
    const order = createDemoOrder(input);
    expect(() => updateDemoOrderStatus(order, "Delivered")).toThrow();
  });

  it("estimatedDelivery adds ETA days", () => {
    const order = createDemoOrder(input);
    expect(estimatedDelivery(order).getTime()).toBeGreaterThan(new Date(order.createdAt).getTime());
  });
});
