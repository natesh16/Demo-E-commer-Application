import type { CartItem, Product } from "@/data/types";
import { uid } from "@/lib/utils";

export interface CartResult {
  items: CartItem[];
  error?: string;
}

/** Add a variant to the cart, respecting per-variant stock. */
export function addToCart(
  items: CartItem[],
  product: Product,
  variantId: string,
  qty = 1
): CartResult {
  if (product.status !== "active") {
    return { items, error: "This product is currently unavailable." };
  }
  if (!Number.isInteger(qty) || qty <= 0) {
    return { items, error: "Quantity must be at least 1." };
  }
  const variant = product.variants.find((v) => v.id === variantId);
  if (!variant) return { items, error: "Please choose a valid variant." };
  if (variant.stock <= 0) return { items, error: "That variant is out of stock." };

  const existing = items.find(
    (item) => item.productId === product.id && item.variantId === variantId && !item.savedForLater
  );
  const desired = (existing?.qty ?? 0) + qty;
  if (desired > variant.stock) {
    return { items, error: `Only ${variant.stock} left in stock for this option.` };
  }

  if (existing) {
    return {
      items: items.map((item) =>
        item === existing ? { ...item, qty: desired } : item
      ),
    };
  }
  return {
    items: [
      ...items,
      {
        productId: product.id,
        variantId,
        qty,
        savedForLater: false,
        addedAt: new Date().toISOString(),
      },
    ],
  };
}

export function removeFromCart(items: CartItem[], productId: string, variantId: string) {
  return items.filter(
    (item) => !(item.productId === productId && item.variantId === variantId)
  );
}

/** Update quantity, clamped to 1..stock. Passing 0 or having 0 stock removes the line. */
export function updateCartQuantity(
  items: CartItem[],
  productId: string,
  variantId: string,
  qty: number,
  stock: number
): CartItem[] {
  if (qty <= 0 || stock <= 0) return removeFromCart(items, productId, variantId);
  const next = Math.min(qty, stock);
  return items.map((item) =>
    item.productId === productId && item.variantId === variantId
      ? { ...item, qty: next }
      : item
  );
}

/** Switch a cart line to another variant of the same product, merging if already present. */
export function switchCartVariant(
  items: CartItem[],
  product: Product,
  oldVariantId: string,
  newVariantId: string
): CartResult {
  if (oldVariantId === newVariantId) return { items };
  const targetVariant = product.variants.find((v) => v.id === newVariantId);
  if (!targetVariant) return { items, error: "Selected option is invalid." };
  if (targetVariant.stock <= 0) return { items, error: "Selected option is out of stock." };
  const line = items.find(
    (item) => item.productId === product.id && item.variantId === oldVariantId && !item.savedForLater
  );
  if (!line) return { items };
  const existingTarget = items.find(
    (item) => item.productId === product.id && item.variantId === newVariantId && !item.savedForLater
  );
  const mergedQty = Math.min((existingTarget?.qty ?? 0) + line.qty, targetVariant.stock);
  const withoutOld = removeFromCart(items, product.id, oldVariantId);
  if (existingTarget) {
    return {
      items: withoutOld.map((item) =>
        item.productId === product.id && item.variantId === newVariantId && !item.savedForLater
          ? { ...item, qty: mergedQty }
          : item
      ),
    };
  }
  return {
    items: [
      ...withoutOld,
      { ...line, variantId: newVariantId, qty: Math.min(line.qty, targetVariant.stock) },
    ],
  };
}

/** Merge guest cart lines into an authenticated user's cart while respecting live stock. */
export function mergeGuestCart(
  guestItems: CartItem[],
  userItems: CartItem[],
  products: Product[]
): CartItem[] {
  const merged = [...userItems];
  for (const guest of guestItems) {
    const product = products.find((p) => p.id === guest.productId && p.status === "active");
    const variant = product?.variants.find((v) => v.id === guest.variantId);
    if (!product || !variant || variant.stock <= 0) continue;
    const idx = merged.findIndex(
      (item) =>
        item.productId === guest.productId &&
        item.variantId === guest.variantId &&
        item.savedForLater === guest.savedForLater
    );
    if (idx >= 0) {
      merged[idx] = {
        ...merged[idx],
        qty: Math.min(merged[idx].qty + guest.qty, variant.stock),
      };
    } else {
      merged.push({ ...guest, qty: Math.min(guest.qty, variant.stock) });
    }
  }
  return merged;
}

/** Move a line between the active cart and "saved for later". */
export function setSavedForLater(
  items: CartItem[],
  productId: string,
  variantId: string,
  savedForLater: boolean
) {
  return items.map((item) =>
    item.productId === productId && item.variantId === variantId
      ? { ...item, savedForLater }
      : item
  );
}

/** Pure wishlist toggle. */
export function toggleWishlist(ids: string[], productId: string) {
  return ids.includes(productId)
    ? ids.filter((id) => id !== productId)
    : [productId, ...ids];
}

/** Pure wishlist add (idempotent). */
export function addToWishlist(ids: string[], productId: string) {
  return ids.includes(productId) ? ids : [productId, ...ids];
}

export function removeFromWishlist(ids: string[], productId: string) {
  return ids.filter((id) => id !== productId);
}

/** Build a single-line cart for the Buy Now flow. */
export function createBuyNowItem(product: Product, variantId: string, qty = 1): CartItem {
  return {
    productId: product.id,
    variantId,
    qty,
    savedForLater: false,
    addedAt: new Date().toISOString(),
  };
}

export function makeCartItem(productId: string, variantId: string, qty = 1): CartItem {
  return {
    productId,
    variantId,
    qty,
    savedForLater: false,
    addedAt: new Date().toISOString(),
  };
}

/** Empty-cart guard used by checkout. */
export function isCartEmpty(items: CartItem[]) {
  return items.filter((item) => !item.savedForLater).length === 0;
}

export function newCartToken() {
  return uid("cart");
}
