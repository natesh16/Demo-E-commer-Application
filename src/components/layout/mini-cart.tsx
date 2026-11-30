"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck, ShoppingBag, Truck, Trash2 } from "lucide-react";
import { Drawer } from "@/components/ui/overlays";
import { Button, EmptyState, ProgressBar, QuantityStepper, Skeleton } from "@/components/ui/primitives";
import { useCartStore } from "@/store/cart";
import { useProductsStore } from "@/store/products";
import { useUiStore } from "@/store/ui";
import { useCurrency } from "@/hooks/use-currency";
import { useHydrated } from "@/store/hydration";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/constants";
import { calculateCartSubtotal } from "@/lib/commerce/pricing";
import { toast } from "@/store/toasts";

export function MiniCart() {
  const open = useUiStore((state) => state.miniCartOpen);
  const setOpen = useUiStore((state) => state.setMiniCartOpen);
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const removeItem = useCartStore((state) => state.removeItem);
  const addItem = useCartStore((state) => state.addItem);
  const updateQty = useCartStore((state) => state.updateQty);
  const products = useProductsStore((state) => state.products);
  const { format } = useCurrency();

  const lines = items
    .filter((item) => !item.savedForLater)
    .flatMap((item) => {
      const product = products.find((candidate) => candidate.id === item.productId);
      const variant = product?.variants.find((candidate) => candidate.id === item.variantId);
      return product && variant ? [{ item, product, variant }] : [];
    });

  const subtotal = calculateCartSubtotal(
    lines.map(({ item, variant }) => ({ unitPrice: variant.price, qty: item.qty }))
  );
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  function handleRemove(productId: string, variantId: string) {
    const line = lines.find(
      ({ item }) => item.productId === productId && item.variantId === variantId
    );
    removeItem(productId, variantId);
    if (!line) return;
    toast({
      title: "Removed from bag",
      description: line.product.name,
      action: {
        label: "Undo",
        onClick: () => {
          const result = addItem(line.product, line.variant.id, line.item.qty);
          if (!result.ok) {
            toast({ title: "Could not undo", description: result.error, variant: "error" });
          }
        },
      },
    });
  }

  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={`Your bag${lines.length > 0 ? ` (${lines.reduce((total, line) => total + line.item.qty, 0)})` : ""}`}
      side="right"
      footer={
        lines.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-base font-semibold">{format(subtotal)}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Shipping and GST are calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link href="/cart" onClick={() => setOpen(false)}>
                <Button variant="secondary" className="w-full">
                  View bag
                </Button>
              </Link>
              <Link href="/checkout" onClick={() => setOpen(false)}>
                <Button className="w-full">
                  Checkout <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
            </div>
          </div>
        ) : undefined
      }
    >
      {!hydrated ? (
        <div className="space-y-4">
          {[0, 1, 2].map((index) => (
            <div key={index} className="flex gap-3">
              <Skeleton className="h-20 w-20" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-8 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : lines.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Add something you love. Your bag is saved in this browser, so it will still be here when you return."
          action={
            <Link href="/products" onClick={() => setOpen(false)}>
              <Button>Start shopping</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-border bg-surface-2 p-3.5">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium">
              <Truck className="h-4 w-4 text-primary" aria-hidden />
              {remaining > 0 ? (
                <span>
                  Add <strong>{format(remaining)}</strong> for free delivery
                </span>
              ) : (
                <span className="text-success">Free delivery unlocked</span>
              )}
            </div>
            <ProgressBar value={progress} tone={remaining > 0 ? "primary" : "success"} />
          </div>

          <ul className="divide-y divide-border">
            {lines.map(({ item, product, variant }) => (
              <li key={`${product.id}-${variant.id}`} className="flex gap-3 py-4 first:pt-0">
                <Link
                  href={`/products/${product.slug}`}
                  onClick={() => setOpen(false)}
                  className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2"
                >
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={() => setOpen(false)}
                      className="line-clamp-2 text-sm font-medium hover:text-primary"
                    >
                      {product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleRemove(product.id, variant.id)}
                      aria-label={`Remove ${product.name}`}
                      className="shrink-0 rounded p-1 text-muted-foreground transition hover:bg-danger/10 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{variant.name}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <QuantityStepper
                      value={item.qty}
                      min={1}
                      max={variant.stock}
                      size="sm"
                      onChange={(qty) => updateQty(product.id, variant.id, qty, variant.stock)}
                    />
                    <span className="text-sm font-semibold">{format(variant.price * item.qty)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 rounded-xl bg-success/8 px-3 py-2.5 text-[11px] text-success">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
            Secure demo checkout · no real payment is processed
          </div>
        </div>
      )}
    </Drawer>
  );
}
