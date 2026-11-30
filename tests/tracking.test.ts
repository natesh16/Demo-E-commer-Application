import { describe, expect, it } from "vitest";
import { createDemoOrder, updateDemoOrderStatus, type CreateOrderInput } from "@/lib/commerce/orders";
import {
  findOrderForTracking,
  normalizeEmail,
  normalizeOrderNumber,
  trackingProgress,
  trackingStages,
} from "@/lib/commerce/tracking";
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
  email: "Aarav@Example.com",
  phone: "9876543210",
  address,
  items: [item],
  deliveryMethod: "standard",
  paymentMethod: "upi",
  paymentLabel: "UPI · demo@okhdfcbank",
  now: new Date("2026-10-01T10:00:00.000Z"),
};

function makeOrder() {
  return createDemoOrder(input);
}

describe("tracking normalisation", () => {
  it("normalises order numbers and email", () => {
    expect(normalizeOrderNumber("  sv-2026-1001 ")).toBe("SV-2026-1001");
    expect(normalizeOrderNumber("SV 2026 1001")).toBe("SV20261001");
    expect(normalizeEmail("  Aarav@Example.COM ")).toBe("aarav@example.com");
  });
});

describe("findOrderForTracking", () => {
  it("matches an order by number and email regardless of case or spaces", () => {
    const order = makeOrder();
    expect(findOrderForTracking([order], ` ${order.number.toLowerCase()} `, " AARAV@example.com ")).toBe(order);
  });

  it("requires both the number and the email to match", () => {
    const order = makeOrder();
    expect(findOrderForTracking([order], order.number, "someone@else.com")).toBeNull();
    expect(findOrderForTracking([order], "SV-2026-9999", order.email)).toBeNull();
  });

  it("returns null for blank input", () => {
    const order = makeOrder();
    expect(findOrderForTracking([order], "", order.email)).toBeNull();
    expect(findOrderForTracking([order], order.number, "")).toBeNull();
  });
});

describe("tracking timeline", () => {
  it("marks the first stage current for a new order", () => {
    const stages = trackingStages(makeOrder());
    expect(stages).toHaveLength(5);
    expect(stages[0]).toMatchObject({ status: "Placed", reached: true, current: true });
    expect(stages.slice(1).every((stage) => !stage.reached && !stage.current)).toBe(true);
  });

  it("advances the current stage with the order status", () => {
    const packed = updateDemoOrderStatus(makeOrder(), "Packed", new Date("2026-10-02"));
    const stages = trackingStages(packed);
    expect(stages[0]).toMatchObject({ status: "Placed", reached: true, current: false });
    expect(stages[1]).toMatchObject({ status: "Packed", reached: true, current: true });
    expect(stages[2].reached).toBe(false);
    expect(trackingProgress(packed)).toBe(1);
  });

  it("keeps history reachable and marks no stage current for cancellations", () => {
    const cancelled = updateDemoOrderStatus(
      makeOrder(),
      "Cancelled",
      new Date("2026-10-02"),
      "Changed my mind"
    );
    const stages = trackingStages(cancelled);
    expect(stages.some((stage) => stage.current)).toBe(false);
    expect(stages[0].reached).toBe(true);
    expect(trackingProgress(cancelled)).toBe(-1);
  });

  it("records timestamps from status history", () => {
    const shipped = updateDemoOrderStatus(
      updateDemoOrderStatus(makeOrder(), "Packed", new Date("2026-10-02")),
      "Shipped",
      new Date("2026-10-03")
    );
    const stages = trackingStages(shipped);
    expect(stages[2].at).toBe("2026-10-03T00:00:00.000Z");
  });
});
