"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Category, SeoMeta } from "@/data/types";
import { seedCategories } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { slugify, uid } from "@/lib/utils";

interface CategoryState {
  categories: Category[];
  addCategory: (input: {
    name: string;
    description: string;
    icon: string;
    palette?: [string, string];
    parentId?: string | null;
    image?: string;
    status?: "active" | "inactive";
    seo?: SeoMeta;
  }) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  removeCategory: (id: string) => { ok: boolean; error?: string };
  moveCategory: (id: string, direction: -1 | 1) => void;
  reset: () => void;
}

export const useCategoriesStore = create<CategoryState>()(
  persist(
    (set, get) => ({
      categories: seedCategories,
      addCategory: (input) => {
        const baseSlug = slugify(input.name) || uid("cat");
        const exists = get().categories.some((c) => c.id === baseSlug || c.slug === baseSlug);
        const id = exists ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;
        const category: Category = {
          id,
          name: input.name,
          slug: id,
          description: input.description,
          icon: input.icon,
          palette: input.palette ?? ["#2563eb", "#1d4ed8"],
          parentId: input.parentId ?? null,
          image: input.image || undefined,
          status: input.status ?? "active",
          seo: input.seo,
        };
        set({ categories: [...get().categories, category] });
        return category;
      },
      updateCategory: (id, patch) => {
        set({
          categories: get().categories.map((category) => {
            if (category.id !== id) return category;
            const next: Category = { ...category, ...patch };
            if (patch.name && patch.name !== category.name && !patch.slug) {
              next.slug = slugify(patch.name) || category.slug;
            }
            return next;
          }),
        });
      },
      removeCategory: (id) => {
        if (get().categories.length <= 1) {
          return { ok: false, error: "Keep at least one category." };
        }
        set({
          categories: get()
            .categories.filter((category) => category.id !== id)
            .map((category) =>
              category.parentId === id ? { ...category, parentId: null } : category
            ),
        });
        return { ok: true };
      },
      moveCategory: (id, direction) => {
        const categories = [...get().categories];
        const index = categories.findIndex((category) => category.id === id);
        const target = index + direction;
        if (index < 0 || target < 0 || target >= categories.length) return;
        const [item] = categories.splice(index, 1);
        categories.splice(target, 0, item);
        set({ categories });
      },
      reset: () => set({ categories: seedCategories }),
    }),
    {
      name: STORAGE_KEYS.categories,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => {
        const p = persisted as Partial<CategoryState> | undefined;
        return {
          categories:
            Array.isArray(p?.categories) && p.categories.length > 0
              ? p.categories
              : seedCategories,
        };
      },
      partialize: (state) => ({ categories: state.categories }),
    }
  )
);
