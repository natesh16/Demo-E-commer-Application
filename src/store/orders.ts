"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Order, OrderStatus } from "@/data/types";
import { seedOrders } from "@/data/seed";
import {
  canTransition,
  createDemoOrder,
  isReturnEligible,
  nextOrderStatus,
  resolveVerifiedOrderItems,
  updateDemoOrderStatus,
  type CreateOrderInput,
} from "@/lib/commerce/orders";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { useProductsStore } from "@/store/products";

interface OrdersState {
  orders: Order[];
  placeOrder: (input: CreateOrderInput) => Order;
  updateStatus: (id: string, status: OrderStatus, note?: string) => { ok: boolean; error?: string };
  cancelOrder: (id: string) => { ok: boolean; error?: string };
  requestReturn: (id: string, reason: string) => { ok: boolean; error?: string };
  advanceOrder: (id: string) => void;
  autoAdvance: () => void;
  reset: () => void;
}

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: seedOrders,
      placeOrder: (input) => {
        if (input.idempotencyKey) {
          const duplicate = get().orders.find(
            (candidate) => candidate.idempotencyKey === input.idempotencyKey
          );
          if (duplicate) return duplicate;
        }
        const catalogProducts = useProductsStore.getState().products;
        const verified = resolveVerifiedOrderItems(input.items, catalogProducts);
        if (!verified.ok) {
          throw new Error(verified.error);
        }
        const order = createDemoOrder({ ...input, items: verified.items });
        set({ orders: [order, ...get().orders] });
        useProductsStore.getState().decrementStock(order.items);
        return order;
      },
      updateStatus: (id, status, note) => {
        const order = get().orders.find((candidate) => candidate.id === id);
        if (!order) return { ok: false, error: "Order not found." };
        if (!canTransition(order.status, status)) {
          return {
            ok: false,
            error: `Cannot move an order from ${order.status} to ${status}.`,
          };
        }
        set({
          orders: get().orders.map((candidate) => {
            if (candidate.id !== id) return candidate;
            const updated = updateDemoOrderStatus(candidate, status, new Date(), note);
            if (status === "Cancelled" || status === "Returned") {
              return { ...updated, paymentStatus: "refunded" };
            }
            if (status === "Delivered" && updated.paymentMethod === "cod") {
              return { ...updated, paymentStatus: "paid" };
            }
            return updated;
          }),
        });
        if (status === "Cancelled" || status === "Returned") {
          useProductsStore.getState().restockStock(order.items);
        }
        return { ok: true };
      },
      cancelOrder: (id) => {
        const order = get().orders.find((candidate) => candidate.id === id);
        if (!order) return { ok: false, error: "Order not found." };
        if (!canTransition(order.status, "Cancelled")) {
          return { ok: false, error: "Orders can only be cancelled before they ship." };
        }
        return get().updateStatus(id, "Cancelled", "Cancelled by customer");
      },
      requestReturn: (id, reason) => {
        const order = get().orders.find((candidate) => candidate.id === id);
        if (!order) return { ok: false, error: "Order not found." };
        const eligible = isReturnEligible(order);
        if (!eligible.ok) {
          return { ok: false, error: eligible.error ?? "Returns are available within 7 days of delivery." };
        }
        set({
          orders: get().orders.map((candidate) =>
            candidate.id === id
              ? {
                  ...updateDemoOrderStatus(candidate, "Returned", new Date(), reason),
                  returnReason: reason,
                  paymentStatus: "refunded",
                }
              : candidate
          ),
        });
        useProductsStore.getState().restockStock(order.items);
        return { ok: true };
      },
      advanceOrder: (id) => {
        const order = get().orders.find((candidate) => candidate.id === id);
        if (!order) return;
        const next = nextOrderStatus(order.status);
        if (!next) return;
        set({
          orders: get().orders.map((candidate) =>
            candidate.id === id
              ? updateDemoOrderStatus(candidate, next, new Date(), "Advanced in demo mode")
              : candidate
          ),
        });
      },
      autoAdvance: () => {
        const candidate = [...get().orders]
          .filter((order) => ["Placed", "Packed", "Shipped", "Out for delivery"].includes(order.status))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
        if (!candidate) return;
        const next = nextOrderStatus(candidate.status);
        if (!next) return;
        set({
          orders: get().orders.map((order) =>
            order.id === candidate.id
              ? updateDemoOrderStatus(order, next, new Date(), "Auto-advanced by demo mode")
              : order
          ),
        });
      },
      reset: () => set({ orders: seedOrders }),
    }),
    {
      name: STORAGE_KEYS.orders,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => {
        const p = persisted as Partial<OrdersState> | undefined;
        return { orders: Array.isArray(p?.orders) && p.orders.length > 0 ? p.orders : seedOrders };
      },
      partialize: (state) => ({ orders: state.orders }),
    }
  )
);
