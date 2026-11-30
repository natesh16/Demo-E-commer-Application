import type { Order, OrderStatus } from "@/data/types";
import { ORDER_FLOW } from "@/lib/commerce/orders";

export interface TrackingStage {
  status: OrderStatus;
  reached: boolean;
  current: boolean;
  at?: string;
  note?: string;
}

/** Order numbers are compared without whitespace and case. */
export function normalizeOrderNumber(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

/**
 * Guest order lookup: both the order number and the email on the order must
 * match. Only the orders already stored in this browser are searched.
 */
export function findOrderForTracking(
  orders: Order[],
  orderNumber: string,
  email: string
): Order | null {
  const number = normalizeOrderNumber(orderNumber);
  const mail = normalizeEmail(email);
  if (!number || !mail) return null;
  return (
    orders.find(
      (order) =>
        normalizeOrderNumber(order.number) === number &&
        normalizeEmail(order.email) === mail
    ) ?? null
  );
}

/**
 * Turn an order into timeline stages. Cancelled and returned orders are
 * exceptions, so no forward stage is marked current.
 */
export function trackingStages(order: Order): TrackingStage[] {
  const isException = order.status === "Cancelled" || order.status === "Returned";
  const latest = new Map<OrderStatus, { at: string; note?: string }>();
  for (const event of order.statusHistory) {
    latest.set(event.status, { at: event.at, note: event.note });
  }

  return ORDER_FLOW.map((status) => {
    const event = latest.get(status);
    const current = !isException && order.status === status;
    const reached = !isException && ORDER_FLOW.indexOf(order.status) >= ORDER_FLOW.indexOf(status);
    return {
      status,
      reached: reached || Boolean(event),
      current,
      at: event?.at,
      note: event?.note,
    };
  });
}

/** Where the order is in the happy-path flow, or -1 for exceptions. */
export function trackingProgress(order: Order): number {
  return ORDER_FLOW.indexOf(order.status);
}
