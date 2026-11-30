"use client";

import { useEffect } from "react";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useAuthStore, useCompareStore, useRecentStore } from "@/store/user";
import { useProductsStore } from "@/store/products";
import { useOrdersStore } from "@/store/orders";
import { useCouponsStore } from "@/store/coupons";
import { useInventoryStore, useActivityStore } from "@/store/inventory";
import { useUiStore } from "@/store/ui";
import { useReviewsStore } from "@/store/reviews";
import { useCheckoutStore } from "@/store/checkout";
import { useNewsletterStore } from "@/store/newsletter";
import { useCategoriesStore } from "@/store/categories";
import { useAddressStore } from "@/store/addresses";
import { useCustomersStore } from "@/store/customers";
import { useCmsStore } from "@/store/cms";

/**
 * Rehydrates every persisted store after mount. Combined with
 * skipHydration this guarantees server HTML matches the first client render.
 */
export function StoreHydrator() {
  useEffect(() => {
    void useCartStore.persist.rehydrate();
    void useWishlistStore.persist.rehydrate();
    void useCompareStore.persist.rehydrate();
    void useRecentStore.persist.rehydrate();
    void useAuthStore.persist.rehydrate();
    void useProductsStore.persist.rehydrate();
    void useOrdersStore.persist.rehydrate();
    void useCouponsStore.persist.rehydrate();
    void useInventoryStore.persist.rehydrate();
    void useActivityStore.persist.rehydrate();
    void useUiStore.persist.rehydrate();
    void useReviewsStore.persist.rehydrate();
    void useCheckoutStore.persist.rehydrate();
    void useNewsletterStore.persist.rehydrate();
    void useCategoriesStore.persist.rehydrate();
    void useAddressStore.persist.rehydrate();
    void useCustomersStore.persist.rehydrate();
    void useCmsStore.persist.rehydrate();
  }, []);

  return null;
}
