"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Heart,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { Badge, Button, EmptyState, Input, PriceTag, ProgressBar, QuantityStepper, Select, Skeleton } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { ProductCard } from "@/components/product/product-card";
import { useCartStore } from "@/store/cart";
import { useProductsStore } from "@/store/products";
import { useCouponsStore } from "@/store/coupons";
import { useWishlistStore } from "@/store/wishlist";
import { useCheckoutStore } from "@/store/checkout";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import {
  calculateCartSavings,
  calculateCartSubtotal,
  calculateCouponDiscount,
  calculateFinalTotal,
  calculateShipping,
  calculateTax,
  validateCoupon,
} from "@/lib/commerce/pricing";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";
import type { Product, Variant } from "@/data/types";

interface Line {
  product: Product;
  variant: Variant;
  qty: number;
  savedForLater: boolean;
}

export function CartView() {
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const couponCode = useCartStore((state) => state.couponCode);
  const updateQty = useCartStore((state) => state.updateQty);
  const switchVariant = useCartStore((state) => state.switchVariant);
  const removeItem = useCartStore((state) => state.removeItem);
  const toggleSaved = useCartStore((state) => state.toggleSaved);
  const setCoupon = useCartStore((state) => state.setCoupon);
  const clear = useCartStore((state) => state.clear);
  const setCheckoutCoupon = useCheckoutStore((state) => state.setCouponCode);
  const products = useProductsStore((state) => state.products);
  const coupons = useCouponsStore((state) => state.coupons);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const { currency, format: money } = useCurrency();

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  const [clearOpen, setClearOpen] = useState(false);

  const lines = useMemo<Line[]>(
    () =>
      items.flatMap((item) => {
        const product = products.find((candidate) => candidate.id === item.productId);
        const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
        return product && variant
          ? [{ product, variant, qty: item.qty, savedForLater: item.savedForLater }]
          : [];
      }),
    [items, products]
  );

  const activeLines = lines.filter((line) => !line.savedForLater);
  const savedLines = lines.filter((line) => line.savedForLater);

  const priced = activeLines.map((line) => ({
    unitPrice: line.variant.price,
    qty: line.qty,
    mrp: line.variant.mrp,
    categoryId: line.product.categoryId,
  }));

  const subtotal = calculateCartSubtotal(priced);
  const savings = calculateCartSavings(priced);
  const tax = calculateTax(priced);
  const coupon = coupons.find((candidate) => candidate.code === couponCode);
  const couponDiscount = coupon ? calculateCouponDiscount(coupon, subtotal, priced) : 0;
  const baseShipping = calculateShipping(subtotal, "standard");
  const shipping = coupon?.type === "freeShipping" ? 0 : baseShipping;
  const total = calculateFinalTotal({ subtotal, couponDiscount, shipping, tax });
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  const suggestions = (() => {
    const ids = new Set(activeLines.map((line) => line.product.id));
    return products
      .filter((product) => product.status === "active" && !ids.has(product.id))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 4);
  })();

  function applyCoupon(code: string) {
    const candidate = coupons.find((item) => item.code === code.trim().toUpperCase());
    const validation = validateCoupon(candidate, subtotal, priced);
    if (!validation.ok) {
      setCouponError(validation.message);
      return;
    }
    setCoupon(candidate!.code);
    setCheckoutCoupon(candidate!.code);
    setCouponInput("");
    setCouponError(null);
    toast({ title: `${candidate!.code} applied`, description: candidate!.description, variant: "success" });
  }

  function removeCoupon() {
    setCoupon(null);
    setCheckoutCoupon(null);
    setCouponError(null);
    toast({ title: "Coupon removed" });
  }

  function handleRemove(line: Line) {
    removeItem(line.product.id, line.variant.id);
    toast({
      title: "Removed from bag",
      description: line.product.name,
      action: {
        label: "Undo",
        onClick: () => {
          const result = useCartStore.getState().addItem(line.product, line.variant.id, line.qty);
          if (!result.ok) {
            toast({ title: "Could not undo", description: result.error, variant: "error" });
          }
        },
      },
    });
  }

  if (!hydrated) {
    return (
      <div className="container-page py-8">
        <Skeleton className="mb-6 h-8 w-40" />
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-32 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Your bag</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {activeLines.length > 0
              ? `${activeLines.reduce((count, line) => count + line.qty, 0)} item${
                  activeLines.reduce((count, line) => count + line.qty, 0) === 1 ? "" : "s"
                } in your bag`
              : "Your bag"}
          </h1>
        </div>
        <Link href="/products" className="text-sm font-semibold text-primary hover:underline">
          Continue shopping →
        </Link>
      </div>

      {activeLines.length === 0 ? (
        <div className="space-y-10">
          <EmptyState
            icon={ShoppingBag}
            title="Your bag is empty"
            description="Your bag is saved in this browser, so anything you add will still be here when you return."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/products">
                  <Button>Start shopping</Button>
                </Link>
                {wishlistIds.length > 0 ? (
                  <Link href="/wishlist">
                    <Button variant="secondary">View wishlist</Button>
                  </Link>
                ) : null}
              </div>
            }
          />
          {savedLines.length > 0 ? (
            <SavedSection
              lines={savedLines}
              currency={currency}
              onMove={(line) => {
                const res = toggleSaved(line.product.id, line.variant.id, false, line.variant.stock);
                if (!res.ok) {
                  toast({ title: "Cannot move to bag", description: res.error, variant: "error" });
                  return;
                }
                toast({ title: "Moved to bag", description: line.product.name, variant: "success" });
              }}
              onRemove={(line) => {
                removeItem(line.product.id, line.variant.id);
                toast({ title: "Removed", description: line.product.name });
              }}
            />
          ) : null}
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-medium">
                <Truck className="h-4 w-4 text-primary" aria-hidden />
                {remaining > 0 ? (
                  <span>
                    Add <strong>{money(remaining)}</strong> more for free standard delivery
                  </span>
                ) : (
                  <span className="text-success">Free standard delivery unlocked</span>
                )}
              </div>
              <ProgressBar value={progress} tone={remaining > 0 ? "primary" : "success"} />
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <p className="text-sm font-semibold">{activeLines.length} product{activeLines.length === 1 ? "" : "s"}</p>
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-danger"
                >
                  Clear bag
                </button>
              </div>
              <ul className="divide-y divide-border">
                {activeLines.map((line) => (
                  <li key={`${line.product.id}-${line.variant.id}`} className="flex gap-3 p-4 sm:gap-4">
                    <Link
                      href={`/products/${line.product.slug}`}
                      className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2 sm:h-28 sm:w-24"
                    >
                      <Image
                        src={line.product.images[0]}
                        alt={line.product.name}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/products/${line.product.slug}`}
                            className="line-clamp-2 text-sm font-semibold hover:text-primary"
                          >
                            {line.product.name}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">{line.variant.name}</p>
                          {line.product.variants.length > 1 ? (
                            <div className="mt-1.5 max-w-44">
                              <Select
                                aria-label={`Change option for ${line.product.name}`}
                                value={line.variant.id}
                                onChange={(event) => {
                                  const res = switchVariant(line.product, line.variant.id, event.target.value);
                                  if (!res.ok) {
                                    toast({ title: "Cannot switch option", description: res.error, variant: "error" });
                                  }
                                }}
                                className="h-8 rounded-lg px-2.5 text-xs"
                              >
                                {line.product.variants.map((candidate) => (
                                  <option key={candidate.id} value={candidate.id} disabled={candidate.stock <= 0}>
                                    {candidate.name}{candidate.stock <= 0 ? " (Out of stock)" : ""}
                                  </option>
                                ))}
                              </Select>
                            </div>
                          ) : null}
                          {line.variant.stock <= 5 ? (
                            <p className="mt-1 text-[10px] font-semibold text-warning">
                              Only {line.variant.stock} left
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(line)}
                          aria-label={`Remove ${line.product.name}`}
                          className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:bg-danger/10 hover:text-danger"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <PriceTag price={line.variant.price} mrp={line.variant.mrp} currency={currency} size="sm" />
                      </div>

                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                        <QuantityStepper
                          value={line.qty}
                          min={1}
                          max={line.variant.stock}
                          size="sm"
                          onChange={(qty) =>
                            updateQty(line.product.id, line.variant.id, qty, line.variant.stock)
                          }
                        />
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              toggleSaved(line.product.id, line.variant.id, true);
                              toast({ title: "Saved for later", description: line.product.name });
                            }}
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Save
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-pressed={wishlistIds.includes(line.product.id)}
                            onClick={() => {
                              const nowSaved = toggleWishlist(line.product.id);
                              toast({
                                title: nowSaved ? "Moved to wishlist" : "Removed from wishlist",
                                description: line.product.name,
                              });
                            }}
                          >
                            <Heart
                              className={cn("h-3.5 w-3.5", wishlistIds.includes(line.product.id) && "fill-danger text-danger")}
                              aria-hidden
                            />
                            Wishlist
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {savedLines.length > 0 ? (
              <SavedSection
                lines={savedLines}
                currency={currency}
                onMove={(line) => {
                  const res = toggleSaved(line.product.id, line.variant.id, false, line.variant.stock);
                  if (!res.ok) {
                    toast({ title: "Cannot move to bag", description: res.error, variant: "error" });
                    return;
                  }
                  toast({ title: "Moved to bag", description: line.product.name, variant: "success" });
                }}
                onRemove={(line) => {
                  removeItem(line.product.id, line.variant.id);
                  toast({ title: "Removed", description: line.product.name });
                }}
              />
            ) : null}
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold">Order summary</h2>

              <div className="mt-4">
                {coupon ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/8 px-3 py-2.5">
                    <div className="flex items-center gap-2 text-xs">
                      <Tag className="h-4 w-4 text-success" aria-hidden />
                      <span>
                        <strong>{coupon.code}</strong> applied
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      aria-label="Remove coupon"
                      className="rounded p-0.5 text-muted-foreground hover:text-danger"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                ) : (
                  <>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        applyCoupon(couponInput);
                      }}
                      className="flex gap-2"
                    >
                      <Input
                        value={couponInput}
                        onChange={(event) => {
                          setCouponInput(event.target.value.toUpperCase());
                          setCouponError(null);
                        }}
                        placeholder="Coupon code"
                        aria-label="Coupon code"
                        className="h-10 uppercase"
                      />
                      <Button type="submit" variant="secondary" className="h-10 shrink-0" disabled={!couponInput.trim()}>
                        Apply
                      </Button>
                    </form>
                    {couponError ? (
                      <p role="alert" className="mt-1.5 text-[11px] font-medium text-danger">
                        {couponError}
                      </p>
                    ) : null}
                  </>
                )}
              </div>

              {!coupon ? (
                <div className="mt-3 space-y-1.5">
                  {coupons
                    .filter((candidate) => candidate.active && new Date(candidate.expiresAt).getTime() > now)
                    .slice(0, 2)
                    .map((candidate) => (
                      <button
                        key={candidate.id}
                        type="button"
                        onClick={() => applyCoupon(candidate.code)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-dashed border-border px-2.5 py-1.5 text-left text-[11px] transition hover:border-primary/40"
                      >
                        <span>
                          <span className="font-semibold text-primary">{candidate.code}</span>{" "}
                          <span className="text-muted-foreground">{candidate.description}</span>
                        </span>
                        <span className="shrink-0 font-medium text-primary">Apply</span>
                      </button>
                    ))}
                </div>
              ) : null}

              <dl className="mt-5 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium">{money(subtotal)}</dd>
                </div>
                {savings > 0 ? (
                  <div className="flex justify-between gap-2 text-success">
                    <dt>MRP savings</dt>
                    <dd>−{money(savings)}</dd>
                  </div>
                ) : null}
                {couponDiscount > 0 ? (
                  <div className="flex justify-between gap-2 text-success">
                    <dt>Coupon ({coupon?.code})</dt>
                    <dd>−{money(couponDiscount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Shipping (standard)</dt>
                  <dd className="font-medium">{shipping === 0 ? "Free" : money(shipping)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">GST (estimated)</dt>
                  <dd className="font-medium">{money(tax)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-border pt-2 text-base">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-semibold">{money(total)}</dd>
                </div>
              </dl>

              <Link href="/checkout" className="mt-4 block">
                <Button className="w-full" size="lg">
                  Proceed to checkout <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>

              <div className="mt-3 space-y-1.5 text-[11px] text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Secure demo checkout · no real payment
                </p>
                <p className="flex items-center gap-1.5">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden /> 7-day returns on every order
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {activeLines.length > 0 && suggestions.length > 0 ? (
        <section className="mt-12">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-xl font-semibold tracking-tight">Pairs well with your bag</h2>
            <Link href="/products" className="text-sm font-semibold text-primary hover:underline">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {suggestions.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => {
          clear();
          setCouponError(null);
          setCouponInput("");
          toast({ title: "Bag cleared" });
        }}
        title="Clear your bag?"
        description="This removes every item from your bag. Saved-for-later items and your wishlist stay untouched."
        confirmLabel="Clear bag"
      />
    </div>
  );
}

function SavedSection({
  lines,
  currency,
  onMove,
  onRemove,
}: {
  lines: Line[];
  currency: "INR" | "USD" | "EUR";
  onMove: (line: Line) => void;
  onRemove: (line: Line) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="text-sm font-semibold">Saved for later ({lines.length})</p>
        <Badge variant="outline">Stock is not reserved</Badge>
      </div>
      <ul className="divide-y divide-border">
        {lines.map((line) => (
          <li key={`${line.product.id}-${line.variant.id}`} className="flex gap-3 p-4">
            <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2">
              <Image src={line.product.images[0]} alt={line.product.name} fill sizes="56px" className="object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <Link href={`/products/${line.product.slug}`} className="line-clamp-1 text-sm font-medium hover:text-primary">
                {line.product.name}
              </Link>
              <p className="text-[11px] text-muted-foreground">
                {line.variant.name} · {formatMoney(line.variant.price, currency)}
              </p>
              <div className="mt-1.5 flex gap-1">
                <Button size="sm" variant="secondary" onClick={() => onMove(line)}>
                  Move to bag
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onRemove(line)} aria-label={`Remove ${line.product.name}`}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
