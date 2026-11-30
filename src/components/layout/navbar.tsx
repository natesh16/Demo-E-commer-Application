"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ChevronDown,
  GitCompareArrows,
  Heart,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Drawer } from "@/components/ui/overlays";
import { Button, Kbd } from "@/components/ui/primitives";
import { useHydrated } from "@/store/hydration";
import { useCategoriesStore } from "@/store/categories";
import { useProductsStore } from "@/store/products";
import { useCmsStore } from "@/store/cms";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useAuthStore, useCompareStore } from "@/store/user";
import { useUiStore } from "@/store/ui";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { CurrencySelect } from "./currency-select";

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
      {count > 9 ? "9+" : count}
    </span>
  );
}

const NAV_LINKS = [
  { href: "/products", label: "Shop all" },
  { href: "/products?sort=newest", label: "New in" },
  { href: "/products?onSale=1", label: "Deals" },
  { href: "/about-project", label: "About" },
];

export function AnnouncementBar() {
  const hydrated = useHydrated();
  const announcement = useCmsStore((state) => state.announcement);
  if (hydrated && !announcement.enabled) return null;

  return (
    <div className="border-b border-border bg-foreground text-background">
      <div className="container-page flex h-9 items-center justify-center gap-6 text-[11px] font-medium tracking-wide sm:justify-between">
        <p className="truncate">{announcement.leftText}</p>
        <p className="hidden truncate opacity-80 sm:block">{announcement.centerText}</p>
        <Link href={announcement.href || "/coupons"} className="hidden truncate underline-offset-4 hover:underline md:block">
          {announcement.rightText}
        </Link>
      </div>
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useHydrated();
  const [mobileOpen, setMobileOpen] = useState(false);

  const categories = useCategoriesStore((state) => state.categories);
  const products = useProductsStore((state) => state.products);
  const activeCategories = categories.filter((c) => c.status !== "inactive");
  const topCategories = activeCategories.filter((c) => !c.parentId);
  const activeProductCount = hydrated ? products.filter((p) => p.status === "active").length : 60;
  const items = useCartStore((state) => state.items);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const compareIds = useCompareStore((state) => state.ids);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const setPaletteOpen = useUiStore((state) => state.setPaletteOpen);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);

  const cartCount = items.filter((item) => !item.savedForLater).reduce((total, item) => total + item.qty, 0);
  const wishlistCount = hydrated ? wishlistIds.length : 0;
  const compareCount = hydrated ? compareIds.length : 0;

  function handleLogout() {
    logout();
    setMobileOpen(false);
    toast({ title: "Signed out", description: "Your demo session ended.", variant: "success" });
    router.push("/");
  }

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border glass">
        <div className="container-page flex h-16 items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="mr-1 flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </button>

          <Logo className="shrink-0" />

          <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 lg:flex">
            <details className="group relative">
              <summary className="flex h-9 cursor-pointer list-none items-center gap-1 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-surface-2 hover:text-foreground [&::-webkit-details-marker]:hidden">
                Categories
                <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" aria-hidden />
              </summary>
              <div className="absolute left-0 top-full z-50 mt-2 w-[560px] rounded-2xl border border-border bg-surface p-3 shadow-lift">
                <div className="grid grid-cols-2 gap-1">
                  {topCategories.map((category) => {
                    const children = activeCategories.filter((c) => c.parentId === category.id);
                    return (
                      <div key={category.id} className="rounded-xl p-2 transition hover:bg-surface-2">
                        <Link
                          href={`/products?category=${category.slug}`}
                          className="flex items-center gap-3"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-2 text-foreground">
                            <CategoryIcon name={category.icon} className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{category.name}</span>
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {category.description}
                            </span>
                          </span>
                        </Link>
                        {children.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1 pl-12">
                            {children.map((child) => (
                              <Link
                                key={child.id}
                                href={`/products?category=${child.slug}`}
                                className="rounded-md bg-surface px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border transition hover:text-primary"
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
                <Link
                  href="/products"
                  className="mt-2 block rounded-xl bg-surface-2 px-3 py-2.5 text-center text-xs font-semibold text-primary transition hover:bg-muted"
                >
                  Browse all {activeProductCount} products
                </Link>
              </div>
            </details>

            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "flex h-9 items-center rounded-lg px-3 text-sm font-medium transition hover:bg-surface-2 hover:text-foreground",
                  pathname === link.href.split("?")[0]
                    ? "text-foreground"
                    : "text-muted-foreground"
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            data-tour="search"
            className="ml-auto hidden h-9 w-full max-w-64 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-xs text-muted-foreground transition hover:border-primary/40 hover:bg-surface-2 md:flex xl:max-w-80"
            aria-label="Search products (Ctrl K)"
          >
            <Search className="h-4 w-4" aria-hidden />
            <span className="flex-1 text-left">Search products, brands…</span>
            <Kbd>⌘K</Kbd>
          </button>

          <div className="ml-auto flex items-center gap-0.5 md:ml-2">
            <CurrencySelect className="mr-1 hidden sm:block" />
            <ThemeToggle />

            <details className="group relative hidden sm:block">
              <summary
                aria-label="Account menu"
                className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground [&::-webkit-details-marker]:hidden"
              >
                <User className="h-4 w-4" aria-hidden />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-border bg-surface p-2 shadow-lift">
                {user ? (
                  <>
                    <div className="border-b border-border px-2.5 pb-2 pt-1">
                      <p className="truncate text-sm font-semibold">{user.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
                    </div>
                    <Link href="/account" className="mt-1 block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      My account
                    </Link>
                    <Link href="/account/orders" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      Orders
                    </Link>
                    <Link href="/track" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      Track an order
                    </Link>
                    {user.role === "admin" ? (
                      <Link href="/admin" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                        Admin dashboard
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-danger hover:bg-danger/10"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden /> Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <p className="px-2.5 py-2 text-xs text-muted-foreground">
                      Sign in to track orders and save addresses.
                    </p>
                    <Link href="/track" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      Track an order
                    </Link>
                    <Link href="/help" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      Help center
                    </Link>
                    <Link href="/login" className="block rounded-lg px-2.5 py-2 text-sm font-medium hover:bg-surface-2">
                      Sign in
                    </Link>
                    <Link href="/register" className="block rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
                      Create account
                    </Link>
                  </>
                )}
              </div>
            </details>

            <Link
              href="/compare"
              aria-label={`Compare (${compareCount})`}
              className="relative hidden h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground sm:flex"
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden />
              <CountBadge count={compareCount} />
            </Link>

            <Link
              href="/wishlist"
              aria-label={`Wishlist (${wishlistCount})`}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
            >
              <Heart className="h-4 w-4" aria-hidden />
              <CountBadge count={wishlistCount} />
            </Link>

            <button
              type="button"
              onClick={() => setMiniCartOpen(true)}
              aria-label={`Open bag (${cartCount} items)`}
              data-tour="cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden />
              <CountBadge count={cartCount} />
            </button>
          </div>
        </div>
      </header>

      <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} title="Menu" side="left">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <CurrencySelect />
            <span className="text-xs text-muted-foreground">Demo settings</span>
          </div>

          <nav aria-label="Mobile primary" className="space-y-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-surface-2"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/compare"
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-surface-2"
            >
              Compare ({compareCount})
            </Link>
          </nav>

          <div>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Categories
            </p>
            <div className="space-y-0.5">
              {activeCategories.map((category) => (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2"
                >
                  <CategoryIcon name={category.icon} className="h-4 w-4 text-muted-foreground" />
                  {category.parentId ? `↳ ${category.name}` : category.name}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Support
            </p>
            <div className="space-y-0.5">
              <Link href="/track" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2">
                <Truck className="h-4 w-4 text-muted-foreground" aria-hidden />
                Track an order
              </Link>
              <Link href="/help" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2">
                <LifeBuoy className="h-4 w-4 text-muted-foreground" aria-hidden />
                Help center
              </Link>
            </div>
          </div>

          <div className="border-t border-border pt-4">
            {user ? (
              <div className="space-y-1">
                <p className="px-3 pb-1 text-xs text-muted-foreground">Signed in as {user.name}</p>
                <Link href="/account" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2">
                  My account
                </Link>
                <Link href="/account/orders" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2">
                  My orders
                </Link>
                {user.role === "admin" ? (
                  <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-surface-2">
                    <LayoutDashboard className="h-4 w-4" aria-hidden /> Admin dashboard
                  </Link>
                ) : null}
                <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-danger hover:bg-danger/10">
                  <LogOut className="h-4 w-4" aria-hidden /> Sign out
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="secondary" className="w-full">Sign in</Button>
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button className="w-full">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </Drawer>
    </>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const setPaletteOpen = useUiStore((state) => state.setPaletteOpen);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const items = useCartStore((state) => state.items);
  const hydrated = useHydrated();
  const cartCount = hydrated ? items.filter((item) => !item.savedForLater).reduce((total, item) => total + item.qty, 0) : 0;

  const links = [
    { href: "/", label: "Home", icon: ShoppingBag },
    { href: "/products", label: "Shop", icon: Search },
    { href: "/wishlist", label: "Saved", icon: Heart },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <div className="grid grid-cols-5">
        {links.slice(0, 2).map((link) => {
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                pathname === link.href ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {link.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground"
        >
          <Search className="h-5 w-5" aria-hidden />
          Search
        </button>
        <Link
          href="/wishlist"
          className={cn(
            "relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium",
            pathname === "/wishlist" ? "text-primary" : "text-muted-foreground"
          )}
        >
          <Heart className="h-5 w-5" aria-hidden />
          Saved
        </Link>
        <button
          type="button"
          onClick={() => setMiniCartOpen(true)}
          className="relative flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground"
        >
          <span className="relative">
            <ShoppingBag className="h-5 w-5" aria-hidden />
            <CountBadge count={cartCount} />
          </span>
          Bag
        </button>
      </div>
    </nav>
  );
}
