"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Clock, LayoutGrid, List, Search, SlidersHorizontal, TrendingUp, X } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { Badge, Button, Checkbox, EmptyState, Input, Pagination, Select, Skeleton } from "@/components/ui/primitives";
import { Drawer } from "@/components/ui/overlays";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { seedBrands } from "@/data/seed";
import { PAGE_SIZE } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { discountPercent, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Category } from "@/data/types";

const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
  { value: "discount", label: "Biggest discount" },
];

const POPULAR_SEARCHES = ["ANC earbuds", "Smartwatch", "4K monitor", "Sneakers", "Coffee maker"];

function readRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.recentSearches);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function CatalogView({ title }: { title?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hydrated = useHydrated();
  const { format } = useCurrency();
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [draftQ, setDraftQ] = useState<string | null>(null);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(readRecentSearches);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  const q = searchParams.get("q") ?? "";
  const searchTerm = draftQ ?? q;

  const activeCategories = useMemo(
    () => categories.filter((c) => c.status !== "inactive"),
    [categories]
  );

  // Resolve URL category tokens against both category.id and category.slug,
  // and expand parent categories to include their active child categories.
  const rawCategoryTokens = useMemo(
    () => (searchParams.get("category") ?? "").split(",").filter(Boolean),
    [searchParams]
  );

  const selectedCategoryIds = useMemo(() => {
    const ids = new Set<string>();
    for (const token of rawCategoryTokens) {
      const cat = categories.find((c) => c.id === token || c.slug === token);
      const id = cat?.id ?? token;
      ids.add(id);
    }
    return Array.from(ids);
  }, [rawCategoryTokens, categories]);

  const expandedCategoryIds = useMemo(() => {
    const ids = new Set<string>(selectedCategoryIds);
    for (const id of selectedCategoryIds) {
      for (const child of activeCategories) {
        if (child.parentId === id) ids.add(child.id);
      }
    }
    return ids;
  }, [selectedCategoryIds, activeCategories]);

  const selectedBrands = (searchParams.get("brand") ?? "").split(",").filter(Boolean);
  const minPrice = Number(searchParams.get("min") ?? 0);
  const maxPrice = Number(searchParams.get("max") ?? 0);
  const minRating = Number(searchParams.get("rating") ?? 0);
  const inStock = searchParams.get("stock") === "1";
  const onSale = searchParams.get("sale") === "1" || searchParams.get("onSale") === "1";
  const sort = searchParams.get("sort") ?? "relevance";
  const view = searchParams.get("view") === "list" ? "list" : "grid";
  const requestedPage = Math.max(1, Number(searchParams.get("page") ?? 1));

  function updateParams(mutator: (params: URLSearchParams) => void) {
    const params = new URLSearchParams(searchParams.toString());
    mutator(params);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  function setParam(key: string, value: string | null) {
    updateParams((params) => {
      if (value === null || value === "") params.delete(key);
      else params.set(key, value);
      if (key !== "page") params.delete("page");
    });
  }

  function toggleMulti(key: string, value: string) {
    updateParams((params) => {
      const current = (params.get(key) ?? "").split(",").filter(Boolean);
      const resolved =
        key === "category"
          ? current.map((token) => categories.find((c) => c.id === token || c.slug === token)?.id ?? token)
          : current;
      const next = resolved.includes(value)
        ? resolved.filter((item) => item !== value)
        : [...resolved, value];
      if (next.length > 0) params.set(key, next.join(","));
      else params.delete(key);
      params.delete("page");
    });
  }

  function clearFilters() {
    updateParams((params) => {
      ["category", "brand", "min", "max", "rating", "stock", "sale", "onSale", "page"].forEach((key) =>
        params.delete(key)
      );
    });
  }

  function saveRecentSearch(term: string) {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recentSearches.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecentSearches(next);
    try {
      window.localStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }

  // Debounce live catalog search input -> URL `q`
  useEffect(() => {
    if (draftQ === null) return;
    const timer = window.setTimeout(() => {
      const trimmed = draftQ.trim();
      if (trimmed !== q) {
        updateParams((params) => {
          if (!trimmed) params.delete("q");
          else params.set("q", trimmed);
          params.delete("page");
        });
      }
    }, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQ]);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target as Node)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const brandName = (id: string) => seedBrands.find((brand) => brand.id === id)?.name ?? id;
  const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id;

  const suggestions = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) {
      return {
        products: [] as typeof products,
        categories: [] as Category[],
      };
    }
    const matchedProducts = products
      .filter((product) => {
        if (product.status !== "active") return false;
        const brand = brandName(product.brandId);
        const cat = categoryName(product.categoryId);
        return [product.name, brand, cat, ...product.tags].join(" ").toLowerCase().includes(term);
      })
      .slice(0, 4);
    const matchedCategories = activeCategories
      .filter((cat) => cat.name.toLowerCase().includes(term) || cat.description.toLowerCase().includes(term))
      .slice(0, 3);
    return { products: matchedProducts, categories: matchedCategories };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, products, activeCategories]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = products.filter((product) => {
      if (product.status !== "active") return false;
      if (expandedCategoryIds.size > 0 && !expandedCategoryIds.has(product.categoryId)) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(product.brandId)) return false;
      if (minPrice > 0 && product.price < minPrice * 100) return false;
      if (maxPrice > 0 && product.price > maxPrice * 100) return false;
      if (minRating > 0 && product.rating < minRating) return false;
      if (inStock && product.stock <= 0) return false;
      if (onSale && product.price >= product.mrp) return false;
      if (term) {
        const brand = seedBrands.find((candidate) => candidate.id === product.brandId)?.name ?? "";
        const category =
          categories.find((candidate) => candidate.id === product.categoryId)?.name ?? "";
        const haystack = [
          product.name,
          product.description,
          brand,
          category,
          ...product.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.price - b.price;
        case "price-desc":
          return b.price - a.price;
        case "rating":
          return b.rating - a.rating;
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "discount":
          return discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp);
        default:
          return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
      }
    });
  }, [products, expandedCategoryIds, selectedBrands, minPrice, maxPrice, minRating, inStock, onSale, q, sort, categories]);

  const fallbackRecommendations = useMemo(
    () => products.filter((p) => p.status === "active" && p.bestSeller).slice(0, 4),
    [products]
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const activeCount =
    selectedCategoryIds.length +
    selectedBrands.length +
    (minPrice > 0 ? 1 : 0) +
    (maxPrice > 0 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStock ? 1 : 0) +
    (onSale ? 1 : 0);

  const filterPanel = (
    <CatalogFilters
      categories={activeCategories}
      selectedCategories={selectedCategoryIds}
      selectedBrands={selectedBrands}
      minPrice={minPrice}
      maxPrice={maxPrice}
      minRating={minRating}
      inStock={inStock}
      onSale={onSale}
      onToggleCategory={(value) => toggleMulti("category", value)}
      onToggleBrand={(value) => toggleMulti("brand", value)}
      onMinPrice={(value) => setParam("min", value > 0 ? String(value) : null)}
      onMaxPrice={(value) => setParam("max", value > 0 && value < 120000 ? String(value) : null)}
      onRating={(value) => setParam("rating", value > 0 ? String(value) : null)}
      onStock={(value) => setParam("stock", value ? "1" : null)}
      onSaleChange={(value) => setParam("sale", value ? "1" : null)}
      onClear={clearFilters}
    />
  );

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
          {q ? "Search" : "Catalogue"}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title ?? (q ? `Results for “${q}”` : "All products")}
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {hydrated ? `${formatNumber(filtered.length)} products` : "Loading products…"} · considered
          goods from {seedBrands.length} independent brands.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div ref={searchWrapRef} className="relative w-full sm:max-w-sm">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveRecentSearch(searchTerm);
              setSuggestOpen(false);
              setParam("q", searchTerm.trim() || null);
            }}
            className="relative"
            role="search"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={searchTerm}
              onFocus={() => setSuggestOpen(true)}
              onChange={(event) => {
                setDraftQ(event.target.value);
                setSuggestOpen(true);
              }}
              placeholder="Search products, brands, tags…"
              aria-label="Search catalogue"
              autoComplete="off"
              className="pl-10 pr-9"
            />
            {searchTerm ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setDraftQ("");
                  setParam("q", null);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </form>

          {suggestOpen ? (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-2xl border border-border bg-surface p-2 shadow-lift">
              {!searchTerm.trim() ? (
                <div className="space-y-3 p-1.5">
                  {recentSearches.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Recent searches
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {recentSearches.map((term) => (
                          <button
                            key={term}
                            type="button"
                            onClick={() => {
                              setDraftQ(term);
                              setParam("q", term);
                              setSuggestOpen(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs text-foreground hover:border-primary/40"
                          >
                            <Clock className="h-3 w-3 text-muted-foreground" aria-hidden />
                            {term}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div>
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Popular searches
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {POPULAR_SEARCHES.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setDraftQ(term);
                            saveRecentSearch(term);
                            setParam("q", term);
                            setSuggestOpen(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        >
                          <TrendingUp className="h-3 w-3" aria-hidden />
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {suggestions.categories.length > 0 ? (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Categories
                      </p>
                      {suggestions.categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSuggestOpen(false);
                            toggleMulti("category", cat.id);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-surface-2"
                        >
                          <span className="font-medium">{cat.name}</span>
                          <span className="text-[11px] text-muted-foreground">Filter category</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {suggestions.products.length > 0 ? (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Products
                      </p>
                      {suggestions.products.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => {
                            saveRecentSearch(searchTerm);
                            setSuggestOpen(false);
                          }}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-surface-2"
                        >
                          <div className="relative h-9 w-8 shrink-0 overflow-hidden rounded-md bg-surface-2">
                            <Image src={p.images[0]} alt="" fill sizes="32px" className="object-cover" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium">{p.name}</p>
                            <p className="text-[11px] text-muted-foreground">{brandName(p.brandId)}</p>
                          </div>
                          <span className="text-xs font-semibold tabular-nums">{format(p.price)}</span>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                  {suggestions.categories.length === 0 && suggestions.products.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      No instant matches for “{searchTerm}”. Press Enter to search all fields.
                    </p>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>

        <Button
          variant="outline"
          className="lg:hidden"
          onClick={() => setFiltersOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Filters
          {activeCount > 0 ? <Badge variant="primary">{activeCount}</Badge> : null}
        </Button>

        <div className="ml-auto flex items-center gap-2">
          <Select
            aria-label="Sort products"
            value={sort}
            onChange={(event) => setParam("sort", event.target.value === "relevance" ? null : event.target.value)}
            className="w-44"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
          <div className="hidden items-center rounded-full border border-border p-0.5 sm:flex">
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => setParam("view", null)}
              className={cn("rounded-full p-2 transition", view === "grid" ? "bg-surface-2 text-foreground" : "text-muted-foreground")}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => setParam("view", "list")}
              className={cn("rounded-full p-2 transition", view === "list" ? "bg-surface-2 text-foreground" : "text-muted-foreground")}
            >
              <List className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>

      {activeCount > 0 || q ? (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          {q ? (
            <FilterChip label={`“${q}”`} onRemove={() => { setDraftQ(""); setParam("q", null); }} />
          ) : null}
          {selectedCategoryIds.map((id) => (
            <FilterChip key={`cat-${id}`} label={categoryName(id)} onRemove={() => toggleMulti("category", id)} />
          ))}
          {selectedBrands.map((id) => (
            <FilterChip key={`brand-${id}`} label={brandName(id)} onRemove={() => toggleMulti("brand", id)} />
          ))}
          {minPrice > 0 ? <FilterChip label={`Min ₹${formatNumber(minPrice)}`} onRemove={() => setParam("min", null)} /> : null}
          {maxPrice > 0 ? <FilterChip label={`Max ₹${formatNumber(maxPrice)}`} onRemove={() => setParam("max", null)} /> : null}
          {minRating > 0 ? <FilterChip label={`${minRating}★ & up`} onRemove={() => setParam("rating", null)} /> : null}
          {inStock ? <FilterChip label="In stock" onRemove={() => setParam("stock", null)} /> : null}
          {onSale ? <FilterChip label="On sale" onRemove={() => setParam("sale", null)} /> : null}
          <button type="button" onClick={clearFilters} className="ml-1 text-xs font-semibold text-primary hover:underline">
            Clear all
          </button>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-border bg-surface p-4">{filterPanel}</div>
        </aside>

        <div>
          {!hydrated ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-9 w-full rounded-full" />
                </div>
              ))}
            </div>
          ) : visible.length === 0 ? (
            <div className="space-y-8">
              <EmptyState
                icon={Search}
                title="No products match those filters"
                description="Try removing a filter or searching for something broader."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="secondary" onClick={clearFilters}>Clear filters</Button>
                    <Button onClick={() => { setDraftQ(""); router.replace(pathname); }}>Browse everything</Button>
                  </div>
                }
              />
              {fallbackRecommendations.length > 0 ? (
                <div>
                  <h2 className="mb-4 text-base font-semibold">Recommended bestsellers</h2>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    {fallbackRecommendations.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : view === "list" ? (
            <div className="space-y-3">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} layout="list" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {hydrated && visible.length > 0 ? (
            <div className="mt-8 flex flex-col items-center gap-3">
              <p className="text-xs text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {formatNumber(filtered.length)}
              </p>
              <Pagination page={page} totalPages={totalPages} onChange={(next) => setParam("page", next > 1 ? String(next) : null)} />
            </div>
          ) : null}
        </div>
      </div>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filters"
        side="bottom"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={clearFilters}>Clear all</Button>
            <Button className="flex-1" onClick={() => setFiltersOpen(false)}>
              Show {filtered.length} results
            </Button>
          </div>
        }
      >
        {filterPanel}
      </Drawer>
    </div>
  );
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium">
      {label}
      <button type="button" onClick={onRemove} aria-label={`Remove ${label} filter`} className="text-muted-foreground hover:text-foreground">
        <X className="h-3 w-3" aria-hidden />
      </button>
    </span>
  );
}

function CatalogFilters({
  categories,
  selectedCategories,
  selectedBrands,
  minPrice,
  maxPrice,
  minRating,
  inStock,
  onSale,
  onToggleCategory,
  onToggleBrand,
  onMinPrice,
  onMaxPrice,
  onRating,
  onStock,
  onSaleChange,
  onClear,
}: {
  categories: Category[];
  selectedCategories: string[];
  selectedBrands: string[];
  minPrice: number;
  maxPrice: number;
  minRating: number;
  inStock: boolean;
  onSale: boolean;
  onToggleCategory: (value: string) => void;
  onToggleBrand: (value: string) => void;
  onMinPrice: (value: number) => void;
  onMaxPrice: (value: number) => void;
  onRating: (value: number) => void;
  onStock: (value: boolean) => void;
  onSaleChange: (value: boolean) => void;
  onClear: () => void;
}) {
  const parents = categories.filter((c) => !c.parentId);
  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Filters</h2>
        <button type="button" onClick={onClear} className="text-[11px] font-semibold text-primary hover:underline">
          Reset
        </button>
      </div>

      <section>
        <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Category</h3>
        <div className="space-y-2">
          {parents.map((category) => {
            const kids = childrenOf(category.id);
            return (
              <div key={category.id} className="space-y-1.5">
                <Checkbox
                  label={category.name}
                  checked={selectedCategories.includes(category.id)}
                  onChange={() => onToggleCategory(category.id)}
                />
                {kids.length > 0 ? (
                  <div className="space-y-1.5 pl-5">
                    {kids.map((child) => (
                      <Checkbox
                        key={child.id}
                        label={child.name}
                        checked={selectedCategories.includes(child.id)}
                        onChange={() => onToggleCategory(child.id)}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Brand</h3>
        <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
          {seedBrands.map((brand) => (
            <Checkbox
              key={brand.id}
              label={brand.name}
              checked={selectedBrands.includes(brand.id)}
              onChange={() => onToggleBrand(brand.id)}
            />
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Price</h3>
        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={0}
            placeholder="Min"
            aria-label="Minimum price"
            value={minPrice || ""}
            onChange={(event) => onMinPrice(Number(event.target.value))}
          />
          <span className="text-xs text-muted-foreground">to</span>
          <Input
            type="number"
            min={0}
            placeholder="Max"
            aria-label="Maximum price"
            value={maxPrice || ""}
            onChange={(event) => onMaxPrice(Number(event.target.value))}
          />
        </div>
        <input
          type="range"
          min={0}
          max={120000}
          step={500}
          value={maxPrice || 120000}
          onChange={(event) => onMaxPrice(Number(event.target.value))}
          aria-label="Maximum price slider"
          className="mt-3 w-full accent-[var(--primary)]"
        />
        <p className="mt-1 text-[11px] text-muted-foreground">
          {maxPrice > 0 && maxPrice < 120000 ? `Up to ₹${formatNumber(maxPrice)}` : "Any price"}
        </p>
      </section>

      <section>
        <h3 className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Rating</h3>
        <div className="space-y-2">
          {[4, 3, 0].map((value) => (
            <label key={value} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="radio"
                name="rating"
                checked={minRating === value}
                onChange={() => onRating(value)}
                className="accent-[var(--primary)]"
              />
              <span className="text-muted-foreground">{value === 0 ? "Any rating" : `${value}★ & up`}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-2.5">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Availability</h3>
        <Checkbox label="In stock only" checked={inStock} onChange={(event) => onStock(event.target.checked)} />
        <Checkbox label="On sale" checked={onSale} onChange={(event) => onSaleChange(event.target.checked)} />
      </section>
    </div>
  );
}
