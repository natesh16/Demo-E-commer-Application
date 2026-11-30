"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { addToWishlist, removeFromWishlist, toggleWishlist } from "@/lib/commerce/cart";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";

interface WishlistState {
  ids: string[];
  toggle: (productId: string) => boolean;
  add: (productId: string) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (productId) => {
        const wasSaved = get().ids.includes(productId);
        set({ ids: toggleWishlist(get().ids, productId) });
        return !wasSaved;
      },
      add: (productId) => set({ ids: addToWishlist(get().ids, productId) }),
      remove: (productId) => set({ ids: removeFromWishlist(get().ids, productId) }),
      clear: () => set({ ids: [] }),
    }),
    {
      name: STORAGE_KEYS.wishlist,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ ids: [] }),
      partialize: (state) => ({ ids: state.ids }),
    }
  )
);
