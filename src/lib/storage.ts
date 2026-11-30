import { STORAGE_PREFIX } from "@/lib/constants";

export const STORAGE_KEYS = {
  cart: `${STORAGE_PREFIX}:cart`,
  wishlist: `${STORAGE_PREFIX}:wishlist`,
  auth: `${STORAGE_PREFIX}:auth`,
  orders: `${STORAGE_PREFIX}:orders`,
  products: `${STORAGE_PREFIX}:products`,
  coupons: `${STORAGE_PREFIX}:coupons`,
  inventory: `${STORAGE_PREFIX}:inventory`,
  ui: `${STORAGE_PREFIX}:ui`,
  compare: `${STORAGE_PREFIX}:compare`,
  recent: `${STORAGE_PREFIX}:recent`,
  reviews: `${STORAGE_PREFIX}:reviews`,
  categories: `${STORAGE_PREFIX}:categories`,
  newsletter: `${STORAGE_PREFIX}:newsletter`,
  activity: `${STORAGE_PREFIX}:activity`,
  checkout: `${STORAGE_PREFIX}:checkout`,
  addresses: `${STORAGE_PREFIX}:addresses`,
  customers: `${STORAGE_PREFIX}:customers`,
  cms: `${STORAGE_PREFIX}:cms`,
  reservations: `${STORAGE_PREFIX}:reservations`,
  recentSearches: `${STORAGE_PREFIX}:recent-searches`,
  supportChat: `${STORAGE_PREFIX}:support-chat`,
  newsletterShown: `${STORAGE_PREFIX}:newsletter-shown`,
} as const;

/** Remove every Shopverse key and reload into a clean seed. */
export function resetDemoData() {
  if (typeof window === "undefined") return;
  const legacyKeys = [
    "shopverse:support-chat",
    "shopverse:recent-searches",
    "shopverse:newsletter-shown",
  ];
  Object.keys(window.localStorage)
    .filter((key) => key.startsWith(`${STORAGE_PREFIX}:`) || legacyKeys.includes(key))
    .forEach((key) => window.localStorage.removeItem(key));
  Object.keys(window.sessionStorage)
    .filter((key) => key.startsWith(`${STORAGE_PREFIX}:`) || legacyKeys.includes(key))
    .forEach((key) => window.sessionStorage.removeItem(key));
  window.location.assign(window.location.origin + "/");
}
