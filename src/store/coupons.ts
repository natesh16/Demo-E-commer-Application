"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Coupon } from "@/data/types";
import { seedCoupons } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { uid } from "@/lib/utils";

interface CouponState {
  coupons: Coupon[];
  addCoupon: (input: Omit<Coupon, "id" | "usedCount">) => Coupon;
  updateCoupon: (id: string, patch: Partial<Coupon>) => void;
  removeCoupon: (id: string) => void;
  toggleCoupon: (id: string) => void;
  incrementUsage: (code: string) => void;
  reset: () => void;
}

export const useCouponsStore = create<CouponState>()(
  persist(
    (set, get) => ({
      coupons: seedCoupons,
      addCoupon: (input) => {
        const coupon: Coupon = { ...input, id: uid("cp"), usedCount: 0 };
        set({ coupons: [coupon, ...get().coupons] });
        return coupon;
      },
      updateCoupon: (id, patch) => {
        set({
          coupons: get().coupons.map((coupon) =>
            coupon.id === id ? { ...coupon, ...patch } : coupon
          ),
        });
      },
      removeCoupon: (id) => {
        set({ coupons: get().coupons.filter((coupon) => coupon.id !== id) });
      },
      toggleCoupon: (id) => {
        set({
          coupons: get().coupons.map((coupon) =>
            coupon.id === id ? { ...coupon, active: !coupon.active } : coupon
          ),
        });
      },
      incrementUsage: (code) => {
        set({
          coupons: get().coupons.map((coupon) =>
            coupon.code === code ? { ...coupon, usedCount: coupon.usedCount + 1 } : coupon
          ),
        });
      },
      reset: () => set({ coupons: seedCoupons }),
    }),
    {
      name: STORAGE_KEYS.coupons,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ coupons: seedCoupons }),
      partialize: (state) => ({ coupons: state.coupons }),
    }
  )
);
