"use client";

import Link from "next/link";
import { ArrowRight, MapPin, Package, ShoppingBag, Sparkles, User, Wallet } from "lucide-react";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useWishlistStore } from "@/store/wishlist";
import { useCartStore } from "@/store/cart";
import { useAuthStore, useRecentStore } from "@/store/user";
import { useProductsStore } from "@/store/products";
import { ProductCard } from "@/components/product/product-card";
import { useCurrency } from "@/hooks/use-currency";
import { orderStatusTone } from "@/lib/commerce/orders";
import { formatDate, formatNumber } from "@/lib/format";

export function AccountOverview() {
  const user = useAuthStore((state) => state.user);
  const orders = useOrdersStore((state) => state.orders);
  const recentIds = useRecentStore((state) => state.ids);
  const products = useProductsStore((state) => state.products);
  const wishlistCount = useWishlistStore((state) => state.ids.length);
  const cartCount = useCartStore((state) => state.items.filter((item) => !item.savedForLater).reduce((count, item) => count + item.qty, 0));
  const { format } = useCurrency();

  const myOrders = orders.filter(
    (order) => order.userId === user?.id || order.email.toLowerCase() === user?.email.toLowerCase()
  );
  const recent = myOrders.slice(0, 3);
  const spent = myOrders.reduce((total, order) => total + order.total, 0);
  const activeOrders = myOrders.filter((order) => !["Delivered", "Cancelled", "Returned"].includes(order.status)).length;
  const recentlyViewed = recentIds
    .map((id) => products.find((p) => p.id === id && p.status === "active"))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const stats = [
    { label: "Orders", value: formatNumber(myOrders.length), icon: Package },
    { label: "In progress", value: formatNumber(activeOrders), icon: Sparkles },
    { label: "Wishlist", value: formatNumber(wishlistCount), icon: Wallet },
    { label: "Saved", value: format(spent), icon: ShoppingBag },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Account</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back, {user?.name.split(" ")[0]}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Everything about your EatWallet activity lives here — orders, addresses and profile.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-border bg-surface p-4">
            <stat.icon className="h-4 w-4 text-primary" aria-hidden />
            <p className="mt-2 text-lg font-semibold tracking-tight">{stat.value}</p>
            <p className="text-[11px] text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/cart" className="rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/40">
          <ShoppingBag className="h-5 w-5 text-primary" aria-hidden />
          <p className="mt-2 text-sm font-semibold">Your bag</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{cartCount} item{cartCount === 1 ? "" : "s"} · checkout takes a minute</p>
        </Link>
        <Link href="/account/addresses" className="rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/40">
          <MapPin className="h-5 w-5 text-primary" aria-hidden />
          <p className="mt-2 text-sm font-semibold">Addresses</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Manage where your orders go</p>
        </Link>
        <Link href="/account/profile" className="rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/40">
          <User className="h-5 w-5 text-primary" aria-hidden />
          <p className="mt-2 text-sm font-semibold">Profile</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Name, phone, sign out</p>
        </Link>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Recent orders</h2>
          <Link href="/account/orders" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            View all <ArrowRight className="h-3 w-3" aria-hidden />
          </Link>
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place a demo order it will appear here with a live timeline."
            action={
              <Link href="/products">
                <Button>Start shopping</Button>
              </Link>
            }
            className="py-10"
          />
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0">
                <div>
                  <Link href={`/account/orders/${order.id}`} className="text-sm font-semibold hover:text-primary">
                    {order.number}
                  </Link>
                  <p className="text-[11px] text-muted-foreground">
                    {formatDate(order.createdAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{format(order.total)}</span>
                  <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {recentlyViewed.length > 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Recently viewed</h2>
            <Link href="/products" className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              Browse catalogue <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recentlyViewed.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
