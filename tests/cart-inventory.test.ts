import { describe, expect, it } from "vitest";
import {
  addToCart,
  createBuyNowItem,
  isCartEmpty,
  removeFromCart,
  setSavedForLater,
  updateCartQuantity,
} from "@/lib/commerce/cart";
import { restockInventory, updateDemoInventory, adjustVariantStock } from "@/lib/commerce/inventory";
import { seedProducts } from "@/data/seed";

const product = seedProducts[0];
const variant = product.variants[0];
const originalStock = variant.stock;

describe("cart", () => {
  it("adds and merges variants", () => {
    let items = addToCart([], product, variant.id, 1).items;
    items = addToCart(items, product, variant.id, 2).items;
    expect(items).toHaveLength(1);
    expect(items[0].qty).toBe(3);
  });

  it("respects stock ceiling", () => {
    const result = addToCart([], product, variant.id, variant.stock + 5);
    expect(result.error).toBeTruthy();
    expect(result.items).toHaveLength(0);
  });

  it("rejects out-of-stock variant", () => {
    const empty = { ...product, variants: [{ ...variant, stock: 0 }] };
    expect(addToCart([], empty, variant.id, 1).error).toBeTruthy();
  });

  it("removes and clamps quantity", () => {
    let items = addToCart([], product, variant.id, 2).items;
    items = updateCartQuantity(items, product.id, variant.id, 1, variant.stock);
    expect(items[0].qty).toBe(1);
    items = updateCartQuantity(items, product.id, variant.id, 999, 9999);
    expect(items[0].qty).toBe(999); // ceiling enforced at store layer
    items = removeFromCart(items, product.id, variant.id);
    expect(items).toHaveLength(0);
    expect(isCartEmpty(items)).toBe(true);
  });

  it("saved-for-later items excluded from add merge", () => {
    let items = addToCart([], product, variant.id, 1).items;
    items = setSavedForLater(items, product.id, variant.id, true);
    items = addToCart(items, product, variant.id, 1).items;
    expect(items).toHaveLength(2); // one saved + one active
  });

  it("buy now builds a standalone item", () => {
    const buyNow = createBuyNowItem(product, variant.id, 2);
    expect(buyNow.qty).toBe(2);
    expect(buyNow.savedForLater).toBe(false);
  });
});

describe("inventory", () => {
  it("decrement stock never below zero", () => {
    const items = [
      {
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantName: variant.name,
        image: product.images[0],
        unitPrice: variant.price,
        mrp: variant.mrp,
        qty: originalStock + 100,
        categoryId: product.categoryId,
      },
    ];
    const next = updateDemoInventory([product], items);
    expect(next[0].variants.find((v) => v.id === variant.id)?.stock).toBe(0);
  });

  it("restock restores quantity", () => {
    const items = [
      {
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantName: variant.name,
        image: product.images[0],
        unitPrice: variant.price,
        mrp: variant.mrp,
        qty: 2,
        categoryId: product.categoryId,
      },
    ];
    const down = updateDemoInventory([product], items);
    const back = restockInventory(down, items);
    expect(back[0].variants.find((v) => v.id === variant.id)?.stock).toBe(originalStock);
  });

  it("adjustVariantStock clamps at zero", () => {
    const next = adjustVariantStock([product], product.id, variant.id, -10_000);
    expect(next[0].variants.find((v) => v.id === variant.id)?.stock).toBe(0);
  });
});
