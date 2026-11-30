"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  CornerDownLeft,
  Home,
  Info,
  LayoutDashboard,
  LifeBuoy,
  Package,
  Palette,
  Search,
  ShoppingBag,
  Sparkles,
  Truck,
  User,
} from "lucide-react";
import { Modal } from "@/components/ui/overlays";
import { Kbd } from "@/components/ui/primitives";
import { CategoryIcon } from "@/components/category-icon";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useUiStore } from "@/store/ui";
import { useCurrency } from "@/hooks/use-currency";
import { seedBrands } from "@/data/seed";
import { STORAGE_KEYS } from "@/lib/storage";
import { cn } from "@/lib/utils";

const RECENT_KEY = STORAGE_KEYS.recentSearches;
const POPULAR_SEARCHES = ["ANC earbuds", "Smartwatch", "4K monitor", "Sneakers", "Coffee maker"];

function readRecent(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}


const PAGE_LINKS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Shop all products", href: "/products", icon: ShoppingBag },
  { label: "Track an order", href: "/track", icon: Truck },
  { label: "Help center", href: "/help", icon: LifeBuoy },
  { label: "Compare products", href: "/compare", icon: Sparkles },
  { label: "My account", href: "/account", icon: User },
  { label: "Admin dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Design system", href: "/design", icon: Palette },
  { label: "About this project", href: "/about-project", icon: Info },
];

interface PaletteItem {
  key: string;
  label: string;
  sub?: string;
  href: string;
  group: string;
  icon?: React.ReactNode;
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded bg-primary/15 px-0.5 text-primary">{text.slice(index, index + query.length)}</mark>
      {text.slice(index + query.length)}
    </>
  );
}

export function CommandPalette() {
  const open = useUiStore((state) => state.paletteOpen);
  const setOpen = useUiStore((state) => state.setPaletteOpen);
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const { format } = useCurrency();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>(readRecent);
  const listRef = useRef<HTMLDivElement>(null);

  const normalised = query.trim().toLowerCase();

  const groups = useMemo(() => {
    const brandName = (id: string) => seedBrands.find((brand) => brand.id === id)?.name ?? id;
    const categoryName = (id: string) => categories.find((category) => category.id === id)?.name ?? id;

    const matchedProducts = products
      .filter((product) => {
        if (!normalised) return product.bestSeller || product.featured;
        const haystack = [
          product.name,
          product.description,
          brandName(product.brandId),
          categoryName(product.categoryId),
          ...product.tags,
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalised);
      })
      .slice(0, 6);

    const matchedCategories = categories.filter(
      (category) =>
        !normalised ||
        category.name.toLowerCase().includes(normalised) ||
        category.description.toLowerCase().includes(normalised)
    );

    const matchedPages = PAGE_LINKS.filter(
      (page) => !normalised || page.label.toLowerCase().includes(normalised)
    );

    const productGroup: PaletteItem[] = matchedProducts.map((product) => ({
      key: `p-${product.id}`,
      label: product.name,
      sub: `${brandName(product.brandId)} · ${format(product.price)}`,
      href: `/products/${product.slug}`,
      group: normalised ? "Products" : "Trending products",
      icon: <Package className="h-4 w-4" aria-hidden />,
    }));

    if (normalised && matchedProducts.length > 0) {
      productGroup.push({
        key: "all-results",
        label: `See all results for “${query.trim()}”`,
        href: `/search?q=${encodeURIComponent(query.trim())}`,
        group: normalised ? "Products" : "Trending products",
        icon: <Search className="h-4 w-4" aria-hidden />,
      });
    }

    const categoryGroup: PaletteItem[] = matchedCategories.slice(0, 5).map((category) => ({
      key: `c-${category.id}`,
      label: category.name,
      sub: category.description,
      href: `/products?category=${category.slug}`,
      group: "Categories",
      icon: <CategoryIcon name={category.icon} className="h-4 w-4" />,
    }));

    const pageGroup: PaletteItem[] = matchedPages.map((page) => ({
      key: `pg-${page.href}`,
      label: page.label,
      href: page.href,
      group: "Pages",
      icon: <page.icon className="h-4 w-4" aria-hidden />,
    }));

    return [
      { name: normalised ? "Products" : "Trending products", items: productGroup },
      { name: "Categories", items: categoryGroup },
      { name: "Pages", items: pageGroup },
    ].filter((group) => group.items.length > 0);
  }, [products, categories, normalised, query, format]);

  const flat = groups.flatMap((group) => group.items);
  const hasResults = flat.length > 0;

  function remember(term: string) {
    const clean = term.trim();
    if (clean.length < 2) return;
    const next = [clean, ...recent.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
    setRecent(next);
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // localStorage can be unavailable in private mode; search still works.
    }
  }

  function go(href: string) {
    remember(query);
    setOpen(false);
    setQuery("");
    setActive(0);
    router.push(href);
  }

  function close() {
    setOpen(false);
    setQuery("");
    setActive(0);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (flat.length ? (current + 1) % flat.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((current) => (flat.length ? (current - 1 + flat.length) % flat.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const item = flat[active];
      if (item) go(item.href);
      else if (query.trim()) go(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  let runningIndex = -1;

  return (
    <Modal open={open} onClose={close} title="Search Shopverse" description="Products, categories and pages — all local." size="lg">
      <div className="-mt-1">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            data-autofocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Try “headphones”, “Nova”, “beauty”…"
            aria-label="Search"
            autoComplete="off"
            className="h-12 w-full rounded-xl border border-border bg-surface-2 pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/25"
          />
        </div>

        {!query ? (
          <div className="mt-4 space-y-3">
            {recent.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Recent searches</p>
                <div className="flex flex-wrap gap-1.5">
                  {recent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-xs text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                    >
                      <Clock className="h-3 w-3" aria-hidden /> {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Popular searches</p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-2.5 py-1 text-xs text-foreground transition hover:border-primary/40"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <div ref={listRef} className="mt-4 max-h-[52vh] overflow-y-auto">
          {hasResults ? (
            groups.map((group) => (
              <div key={group.name} className="mb-4 last:mb-0">
                <p className="mb-1 px-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.name}
                </p>
                <div role="listbox" aria-label={group.name}>
                  {group.items.map((item) => {
                    runningIndex += 1;
                    const index = runningIndex;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="option"
                        aria-selected={index === active}
                        data-index={index}
                        onMouseEnter={() => setActive(index)}
                        onClick={() => go(item.href)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                          index === active ? "bg-surface-2" : "hover:bg-surface-2/60"
                        )}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            <Highlight text={item.label} query={normalised} />
                          </span>
                          {item.sub ? (
                            <span className="block truncate text-xs text-muted-foreground">{item.sub}</span>
                          ) : null}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center">
              <p className="text-sm font-medium">No matches for “{query}”</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Try a broader term, or jump into a category.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                {categories.slice(0, 5).map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => go(`/products?category=${category.slug}`)}
                    className="rounded-full border border-border px-2.5 py-1 text-xs hover:border-primary/40"
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><Kbd>↑</Kbd><Kbd>↓</Kbd> navigate</span>
            <span className="flex items-center gap-1"><CornerDownLeft className="h-3 w-3" aria-hidden /> open</span>
          </div>
          <span className="flex items-center gap-1"><Kbd>Esc</Kbd> close</span>
        </div>
      </div>
    </Modal>
  );
}
