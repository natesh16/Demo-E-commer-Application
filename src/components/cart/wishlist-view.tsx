"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Badge, Button, EmptyState, PriceTag, Rating, Skeleton } from "@/components/ui/primitives";
import { useWishlistStore } from "@/store/wishlist";
import { useProductsStore } from "@/store/products";
import { useCartStore } from "@/store/cart";
import { useCompareStore } from "@/store/user";
import { useUiStore } from "@/store/ui";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { toast } from "@/store/toasts";
import type { Product } from "@/data/types";

export function WishlistView() {
  const hydrated = useHydrated();
  const ids = useWishlistStore((state) => state.ids);
  const remove = useWishlistStore((state) => state.remove);
  const clear = useWishlistStore((state) => state.clear);
  const products = useProductsStore((state) => state.products);
  const addItem = useCartStore((state) => state.addItem);
  const compareIds = useCompareStore((state) => state.ids);
  const toggleCompare = useCompareStore((state) => state.toggle);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const { currency } = useCurrency();

  const saved = ids
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  function addToBag(product: Product) {
    const variant = product.variants.find((candidate) => candidate.stock > 0) ?? product.variants[0];
    if (!variant) return;
    const result = addItem(product, variant.id, 1);
    if (!result.ok) {
      toast({ title: "Could not add to bag", description: result.error, variant: "error" });
      return;
    }
    toast({ title: "Added to bag", description: product.name, variant: "success" });
    setMiniCartOpen(true);
  }

  function addAll() {
    let added = 0;
    for (const product of saved) {
      const variant = product.variants.find((candidate) => candidate.stock > 0);
      if (!variant) continue;
      const result = addItem(product, variant.id, 1);
      if (result.ok) added += 1;
    }
    toast({
      title: added > 0 ? `Added ${added} item${added === 1 ? "" : "s"} to bag` : "Nothing could be added",
      description: added > 0 ? "Some items may already be in your bag." : "Saved products are out of stock.",
      variant: added > 0 ? "success" : "error",
    });
    if (added > 0) setMiniCartOpen(true);
  }

  if (!hydrated) {
    return (
      <div className="container-page py-8">
        <Skeleton className="mb-6 h-8 w-48" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="aspect-[4/5] w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Saved</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Your wishlist</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {saved.length} product{saved.length === 1 ? "" : "s"} saved in this browser.
          </p>
        </div>
        {saved.length > 0 ? (
          <div className="flex gap-2">
            <Button variant="secondary" onClick={addAll}>
              <ShoppingBag className="h-4 w-4" aria-hidden /> Add all to bag
            </Button>
            <Button variant="ghost" onClick={() => { clear(); toast({ title: "Wishlist cleared" }); }}>
              Clear
            </Button>
          </div>
        ) : null}
      </div>

      {saved.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Nothing saved yet"
          description="Tap the heart on any product to keep it here. Your wishlist is stored locally and survives a reload."
          action={
            <Link href="/products">
              <Button>Discover products</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {saved.map((product) => {
            const variant = product.variants.find((candidate) => candidate.stock > 0) ?? product.variants[0];
            const compared = compareIds.includes(product.id);
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-surface-2">
                  <Link href={`/products/${product.slug}`} className="absolute inset-0">
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 50vw, 25vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      remove(product.id);
                      toast({ title: "Removed from wishlist", description: product.name });
                    }}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/90 text-danger shadow-sm backdrop-blur transition hover:scale-105"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                  {product.stock === 0 ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-background/55">
                      <Badge variant="danger">Out of stock</Badge>
                    </div>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col p-3.5">
                  <Link href={`/products/${product.slug}`} className="line-clamp-2 text-sm font-semibold hover:text-primary">
                    {product.name}
                  </Link>
                  <div className="mt-1.5">
                    <Rating value={product.rating} count={product.reviewCount} size={12} />
                  </div>
                  <div className="mt-2">
                    <PriceTag
                      price={variant?.price ?? product.price}
                      mrp={variant?.mrp ?? product.mrp}
                      currency={currency}
                      size="sm"
                    />
                  </div>
                  <Button
                    className="mt-3 w-full"
                    size="sm"
                    onClick={() => addToBag(product)}
                    disabled={!variant || variant.stock === 0}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                    {variant && variant.stock > 0 ? "Add to bag" : "Out of stock"}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      const result = toggleCompare(product.id);
                      toast({
                        title: result.ok
                          ? result.added
                            ? "Added to compare"
                            : "Removed from compare"
                          : "Compare list is full",
                        description: result.error ?? product.name,
                        variant: result.ok ? "default" : "error",
                      });
                    }}
                    className="mt-2 text-[11px] font-medium text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
                  >
                    {compared ? "Remove from compare" : "Add to compare"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
