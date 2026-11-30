import type { OrderItem, Product } from "@/data/types";

/**
 * Decrement variant stock for a set of order items.
 * Never goes below zero; returns a new product array.
 */
export function updateDemoInventory(products: Product[], items: OrderItem[]): Product[] {
  return products.map((product) => {
    const relevant = items.filter((item) => item.productId === product.id);
    if (relevant.length === 0) return product;
    const variants = product.variants.map((variant) => {
      const line = relevant.find((item) => item.variantId === variant.id);
      if (!line) return variant;
      return { ...variant, stock: Math.max(0, variant.stock - line.qty) };
    });
    return {
      ...product,
      variants,
      stock: variants.reduce((total, variant) => total + variant.stock, 0),
    };
  });
}

/** Restock items back into inventory (used by cancellations). */
export function restockInventory(products: Product[], items: OrderItem[]): Product[] {
  return products.map((product) => {
    const relevant = items.filter((item) => item.productId === product.id);
    if (relevant.length === 0) return product;
    const variants = product.variants.map((variant) => {
      const line = relevant.find((item) => item.variantId === variant.id);
      if (!line) return variant;
      return { ...variant, stock: variant.stock + line.qty };
    });
    return {
      ...product,
      variants,
      stock: variants.reduce((total, variant) => total + variant.stock, 0),
    };
  });
}

/** Adjust a single variant by delta, clamped at zero. */
export function adjustVariantStock(
  products: Product[],
  productId: string,
  variantId: string,
  delta: number
): Product[] {
  return products.map((product) => {
    if (product.id !== productId) return product;
    const variants = product.variants.map((variant) =>
      variant.id === variantId
        ? { ...variant, stock: Math.max(0, variant.stock + delta) }
        : variant
    );
    return {
      ...product,
      variants,
      stock: variants.reduce((total, variant) => total + variant.stock, 0),
    };
  });
}

export function lowStockVariants(products: Product[], threshold = 5) {
  return products.flatMap((product) =>
    product.variants
      .filter((variant) => variant.stock <= threshold)
      .map((variant) => ({ product, variant }))
  );
}
