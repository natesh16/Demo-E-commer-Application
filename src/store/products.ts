"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { OrderItem, Product, ProductStatus } from "@/data/types";
import { CATEGORY_FALLBACK_IMAGES, seedProducts } from "@/data/seed";
import {
  adjustVariantStock,
  restockInventory,
  updateDemoInventory,
} from "@/lib/commerce/inventory";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { slugify, uid } from "@/lib/utils";

export interface ProductInput {
  name: string;
  categoryId: string;
  brandId: string;
  price: number;
  mrp: number;
  stock: number;
  description: string;
  tags: string[];
  status: ProductStatus;
  featured?: boolean;
  images?: string[];
  seo?: import("@/data/types").SeoMeta;
}

interface ProductState {
  products: Product[];
  addProduct: (input: ProductInput) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  removeProduct: (id: string) => void;
  bulkRemove: (ids: string[]) => void;
  duplicateProduct: (id: string) => Product | undefined;
  toggleStatus: (id: string) => void;
  adjustStock: (productId: string, variantId: string, delta: number) => void;
  decrementStock: (items: OrderItem[]) => void;
  restockStock: (items: OrderItem[]) => void;
  updateRating: (productId: string, rating: number, reviewCount: number) => void;
  reset: () => void;
}

function distributeStock(total: number, count: number) {
  if (count <= 0) return [];
  const base = Math.floor(total / count);
  const remainder = total - base * count;
  return Array.from({ length: count }, (_, index) => base + (index === 0 ? remainder : 0));
}

function uniqueSlug(name: string, products: Product[], ignoreId?: string) {
  const base = slugify(name) || `product-${Date.now().toString(36)}`;
  let candidate = base;
  let suffix = 2;
  while (products.some((product) => product.slug === candidate && product.id !== ignoreId)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function buildVariants(input: ProductInput, productId: string) {
  const stock = distributeStock(input.stock, 2);
  return [
    {
      id: `${productId}-v1`,
      name: "Standard",
      color: "Standard",
      colorHex: "#4f46e5",
      price: input.price,
      mrp: input.mrp,
      stock: stock[0] ?? 0,
      sku: `${productId.toUpperCase()}-STD`,
    },
    {
      id: `${productId}-v2`,
      name: "Limited",
      color: "Limited",
      colorHex: "#0f766e",
      price: input.price,
      mrp: input.mrp,
      stock: stock[1] ?? 0,
      sku: `${productId.toUpperCase()}-LTD`,
    },
  ];
}

export const useProductsStore = create<ProductState>()(
  persist(
    (set, get) => ({
      products: seedProducts,
      addProduct: (input) => {
        const id = uid("p");
        const product: Product = {
          id,
          slug: uniqueSlug(input.name, get().products),
          name: input.name,
          brandId: input.brandId,
          categoryId: input.categoryId,
          description: input.description,
          highlights: [...input.tags, "Free delivery over ₹499", "7-day easy returns"],
          specs: {
            Brand: input.brandId,
            Category: input.categoryId,
            Warranty: "1 year limited warranty",
            "In the box": "Product, quick-start guide, warranty card",
          },
          images:
            input.images && input.images.length > 0
              ? input.images
              : [
                  CATEGORY_FALLBACK_IMAGES[input.categoryId] ??
                    "/products/fallback-audio-1.jpg",
                ],
          price: input.price,
          mrp: input.mrp,
          variants: buildVariants(input, id),
          tags: input.tags,
          rating: 0,
          reviewCount: 0,
          stock: input.stock,
          status: input.status,
          featured: Boolean(input.featured),
          isNew: true,
          bestSeller: false,
          createdAt: new Date().toISOString(),
          seo: input.seo,
        };
        set({ products: [product, ...get().products] });
        return product;
      },
      updateProduct: (id, patch) => {
        set({
          products: get().products.map((product) => {
            if (product.id !== id) return product;
            const next: Product = { ...product, ...patch };
            if (patch.name && patch.name !== product.name && !patch.slug) {
              next.slug = uniqueSlug(patch.name, get().products, id);
            }
            if (patch.variants) {
              next.variants = patch.variants;
              next.stock = patch.variants.reduce((total, variant) => total + variant.stock, 0);
            } else if (
              patch.price !== undefined ||
              patch.mrp !== undefined ||
              patch.stock !== undefined
            ) {
              const price = patch.price ?? product.price;
              const mrp = patch.mrp ?? product.mrp;
              const total = patch.stock ?? product.stock;
              const stocks = distributeStock(total, product.variants.length || 1);
              next.variants = product.variants.map((variant, index) => ({
                ...variant,
                price,
                mrp,
                stock: stocks[index] ?? 0,
              }));
              next.stock = total;
            }
            return next;
          }),
        });
      },
      removeProduct: (id) => {
        set({ products: get().products.filter((product) => product.id !== id) });
      },
      bulkRemove: (ids) => {
        set({ products: get().products.filter((product) => !ids.includes(product.id)) });
      },
      duplicateProduct: (id) => {
        const source = get().products.find((product) => product.id === id);
        if (!source) return undefined;
        const newId = uid("p");
        const copy: Product = {
          ...source,
          id: newId,
          name: `${source.name} (Copy)`,
          slug: uniqueSlug(`${source.name} Copy`, get().products),
          status: "draft",
          isNew: true,
          createdAt: new Date().toISOString(),
          variants: source.variants.map((variant, index) => ({
            ...variant,
            id: `${newId}-v${index + 1}`,
            sku: `${newId.toUpperCase()}-${index + 1}`,
          })),
        };
        set({ products: [copy, ...get().products] });
        return copy;
      },
      toggleStatus: (id) => {
        set({
          products: get().products.map((product) =>
            product.id === id
              ? { ...product, status: product.status === "active" ? "draft" : "active" }
              : product
          ),
        });
      },
      adjustStock: (productId, variantId, delta) => {
        set({ products: adjustVariantStock(get().products, productId, variantId, delta) });
      },
      decrementStock: (items) => {
        set({ products: updateDemoInventory(get().products, items) });
      },
      restockStock: (items) => {
        set({ products: restockInventory(get().products, items) });
      },
      updateRating: (productId, rating, reviewCount) => {
        set({
          products: get().products.map((product) =>
            product.id === productId ? { ...product, rating, reviewCount } : product
          ),
        });
      },
      reset: () => set({ products: seedProducts }),
    }),
    {
      name: STORAGE_KEYS.products,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ products: seedProducts }),
      partialize: (state) => ({ products: state.products }),
    }
  )
);
