"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CartItem, Product } from "@/data/types";
import {
  addToCart,
  mergeGuestCart,
  removeFromCart,
  setSavedForLater,
  switchCartVariant,
  updateCartQuantity,
} from "@/lib/commerce/cart";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { useProductsStore } from "@/store/products";

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  userCarts: Record<string, CartItem[]>;
  addItem: (product: Product, variantId: string, qty?: number) => { ok: boolean; error?: string };
  removeItem: (productId: string, variantId: string) => CartItem | undefined;
  updateQty: (productId: string, variantId: string, qty: number, stock: number) => void;
  switchVariant: (
    product: Product,
    oldVariantId: string,
    newVariantId: string
  ) => { ok: boolean; error?: string };
  toggleSaved: (
    productId: string,
    variantId: string,
    saved: boolean,
    stock?: number
  ) => { ok: boolean; error?: string };
  syncOnLogin: (email: string) => void;
  saveForUser: (email: string) => void;
  setCoupon: (code: string | null) => void;
  clear: () => void;
}

const initial = {
  items: [] as CartItem[],
  couponCode: null as string | null,
  userCarts: {} as Record<string, CartItem[]>,
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      ...initial,
      addItem: (product, variantId, qty = 1) => {
        const result = addToCart(get().items, product, variantId, qty);
        if (result.error) return { ok: false, error: result.error };
        set({ items: result.items });
        return { ok: true };
      },
      removeItem: (productId, variantId) => {
        const removed = get().items.find(
          (item) => item.productId === productId && item.variantId === variantId
        );
        set({ items: removeFromCart(get().items, productId, variantId) });
        return removed;
      },
      updateQty: (productId, variantId, qty, stock) => {
        set({ items: updateCartQuantity(get().items, productId, variantId, qty, stock) });
      },
      switchVariant: (product, oldVariantId, newVariantId) => {
        const result = switchCartVariant(get().items, product, oldVariantId, newVariantId);
        if (result.error) return { ok: false, error: result.error };
        set({ items: result.items });
        return { ok: true };
      },
      toggleSaved: (productId, variantId, saved, stock) => {
        if (!saved && typeof stock === "number" && stock <= 0) {
          return { ok: false, error: "This option is currently out of stock." };
        }
        set({ items: setSavedForLater(get().items, productId, variantId, saved) });
        return { ok: true };
      },
      syncOnLogin: (email) => {
        const key = email.trim().toLowerCase();
        const saved = get().userCarts[key] ?? [];
        const guest = get().items;
        if (guest.length === 0 && saved.length === 0) return;
        const products = useProductsStore.getState().products;
        const merged = mergeGuestCart(guest, saved, products);
        set({
          items: merged,
          userCarts: { ...get().userCarts, [key]: merged },
        });
      },
      saveForUser: (email) => {
        const key = email.trim().toLowerCase();
        set({
          userCarts: { ...get().userCarts, [key]: get().items },
          items: [],
          couponCode: null,
        });
      },
      setCoupon: (code) => set({ couponCode: code }),
      clear: () => set({ items: [], couponCode: null }),
    }),
    {
      name: STORAGE_KEYS.cart,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => {
        const p = persisted as Partial<CartState> | undefined;
        return {
          items: Array.isArray(p?.items) ? p.items : [],
          couponCode: typeof p?.couponCode === "string" ? p.couponCode : null,
          userCarts: p?.userCarts && typeof p.userCarts === "object" ? p.userCarts : {},
        };
      },
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        userCarts: state.userCarts,
      }),
    }
  )
);
