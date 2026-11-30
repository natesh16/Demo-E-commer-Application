"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ActivityEntry, InventoryLog } from "@/data/types";
import { seedActivity, seedInventoryLogs, seedInventoryRecords } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { uid } from "@/lib/utils";
import { useProductsStore } from "@/store/products";

interface InventoryState {
  thresholds: Record<string, number>;
  logs: InventoryLog[];
  setThreshold: (key: string, threshold: number) => void;
  adjust: (
    productId: string,
    variantId: string,
    delta: number,
    reason: string,
    by?: string
  ) => { ok: boolean; error?: string };
  reset: () => void;
}

const initialThresholds = seedInventoryRecords.reduce<Record<string, number>>((acc, record) => {
  acc[record.key] = record.threshold;
  return acc;
}, {});

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set, get) => ({
      thresholds: initialThresholds,
      logs: seedInventoryLogs,
      setThreshold: (key, threshold) => {
        set({ thresholds: { ...get().thresholds, [key]: Math.max(0, threshold) } });
      },
      adjust: (productId, variantId, delta, reason, by = "admin@shopverse.dev") => {
        if (!Number.isInteger(delta) || delta === 0) {
          return { ok: false, error: "Enter a non-zero whole number." };
        }
        const product = useProductsStore.getState().products.find((p) => p.id === productId);
        const variant = product?.variants.find((v) => v.id === variantId);
        if (!product || !variant) return { ok: false, error: "Variant not found." };
        if (variant.stock + delta < 0) {
          return { ok: false, error: "Adjustment would make stock negative." };
        }
        useProductsStore.getState().adjustStock(productId, variantId, delta);
        const log: InventoryLog = {
          id: uid("log"),
          productId,
          productName: product.name,
          variantName: variant.name,
          delta,
          reason,
          at: new Date().toISOString(),
          by,
        };
        set({ logs: [log, ...get().logs] });
        useActivityStore.getState().log(
          `Adjusted stock for ${product.name} (${variant.name}) by ${delta > 0 ? "+" : ""}${delta}`
        );
        return { ok: true };
      },
      reset: () => set({ thresholds: initialThresholds, logs: seedInventoryLogs }),
    }),
    {
      name: STORAGE_KEYS.inventory,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ thresholds: initialThresholds, logs: seedInventoryLogs }),
      partialize: (state) => ({ thresholds: state.thresholds, logs: state.logs }),
    }
  )
);

interface ActivityState {
  entries: ActivityEntry[];
  log: (action: string, actor?: string) => void;
  reset: () => void;
}

export const useActivityStore = create<ActivityState>()(
  persist(
    (set, get) => ({
      entries: seedActivity,
      log: (action, actor = "admin@shopverse.dev") => {
        set({
          entries: [
            { id: uid("act"), actor, action, at: new Date().toISOString() },
            ...get().entries,
          ].slice(0, 200),
        });
      },
      reset: () => set({ entries: seedActivity }),
    }),
    {
      name: STORAGE_KEYS.activity,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ entries: seedActivity }),
      partialize: (state) => ({ entries: state.entries }),
    }
  )
);
