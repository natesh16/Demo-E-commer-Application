"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Eye, GitCompareArrows, Heart, ShoppingBag } from "lucide-react";
import { Badge, Button, PriceTag, Rating } from "@/components/ui/primitives";
import { QuickView } from "@/components/product/quick-view";
import { useCurrency } from "@/hooks/use-currency";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useCompareStore } from "@/store/user";
import { useCategoriesStore } from "@/store/categories";
import { useUiStore } from "@/store/ui";
import { seedBrands } from "@/data/seed";
import { toast } from "@/store/toasts";
import { discountPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Product } from "@/data/types";

export function ProductCard({
  product,
  layout = "grid",
}: {
  product: Product;
  layout?: "grid" | "list";
}) {
  const { currency } = useCurrency();
  const [quickOpen, setQuickOpen] = useState(false);
  const saved = useWishlistStore((state) => state.ids.includes(product.id));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const compared = useCompareStore((state) => state.ids.includes(product.id));
  const toggleCompare = useCompareStore((state) => state.toggle);
  const addItem = useCartStore((state) => state.addItem);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const category = useCategoriesStore((state) =>
    state.categories.find((candidate) => candidate.id === product.categoryId)
  );
  const brand = seedBrands.find((candidate) => candidate.id === product.brandId);

  const defaultVariant =
    product.variants.find((variant) => variant.stock > 0) ?? product.variants[0];
  const percent = discountPercent(product.price, product.mrp);
  const lowStock = product.stock > 0 && product.stock <= 5;
  const outOfStock = product.stock === 0;

  function handleAdd() {
    if (!defaultVariant) return;
    const result = addItem(product, defaultVariant.id, 1);
    if (!result.ok) {
      toast({ title: "Could not add to bag", description: result.error, variant: "error" });
      return;
    }
    toast({
      title: "Added to bag",
      description: `${product.name} · ${defaultVariant.name}`,
      variant: "success",
    });
    setMiniCartOpen(true);
  }

  function handleWishlist() {
    const nowSaved = toggleWishlist(product.id);
    toast({
      title: nowSaved ? "Saved to wishlist" : "Removed from wishlist",
      description: product.name,
    });
  }

  function handleCompare() {
    const result = toggleCompare(product.id);
    if (!result.ok) {
      toast({ title: "Compare list is full", description: result.error, variant: "error" });
      return;
    }
    toast({
      title: result.added ? "Added to compare" : "Removed from compare",
      description: product.name,
    });
  }

  const primaryBadge = lowStock
    ? { label: `Only ${product.stock} left`, variant: "outline" as const }
    : percent > 0
      ? { label: `−${percent}%`, variant: "default" as const }
      : product.isNew
        ? { label: "New", variant: "outline" as const }
        : product.bestSeller
          ? { label: "Bestseller", variant: "outline" as const }
          : null;

  const badges = primaryBadge ? (
    <div className="pointer-events-none absolute left-3 top-3">
      <Badge variant={primaryBadge.variant} className="bg-surface/90 text-foreground backdrop-blur-sm">
        {primaryBadge.label}
      </Badge>
    </div>
  ) : null;

  const actions = (
    <div className="absolute right-3 top-3 flex flex-col gap-1.5">
      <button
        type="button"
        onClick={handleWishlist}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/90 backdrop-blur-sm transition hover:border-foreground/30",
          saved ? "text-danger" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Heart className={cn("h-4 w-4", saved && "fill-danger")} aria-hidden />
      </button>
      <button
        type="button"
        onClick={handleCompare}
        aria-label={compared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
        className={cn(
          "flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface/90 backdrop-blur-sm transition hover:border-foreground/30",
          compared ? "text-primary" : "text-muted-foreground hover:text-foreground"
        )}
      >
        <GitCompareArrows className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );

  if (layout === "list") {
    return (
      <>
        <article
          data-tour="product-card"
          className="group relative flex gap-4 overflow-hidden rounded-2xl border border-border bg-surface p-4 transition hover:border-foreground/25"
        >
          <div className="relative h-32 w-32 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-40 sm:w-40">
            <Link href={`/products/${product.slug}`} className="absolute inset-0">
              <Image src={product.images[0]} alt={product.name} fill sizes="160px" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
            </Link>
            {badges}
          </div>
          <div className="flex min-w-0 flex-1 flex-col py-0.5">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {brand?.name} · {category?.name}
            </p>
            <Link href={`/products/${product.slug}`} className="mt-1 line-clamp-2 text-base font-semibold hover:text-primary">
              {product.name}
            </Link>
            <p className="mt-1 hidden line-clamp-2 text-xs text-muted-foreground sm:block">{product.description.split("\n")[0]}</p>
            <div className="mt-1.5"><Rating value={product.rating} count={product.reviewCount} /></div>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
              <PriceTag price={product.price} mrp={product.mrp} currency={currency} />
              <div className="flex items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setQuickOpen(true)}>
                  <Eye className="h-3.5 w-3.5" aria-hidden /> Quick view
                </Button>
                <Button size="sm" variant={outOfStock ? "secondary" : "accent"} onClick={handleAdd} disabled={outOfStock}>
                  <ShoppingBag className="h-3.5 w-3.5" aria-hidden /> {outOfStock ? "Sold out" : "Add"}
                </Button>
              </div>
            </div>
          </div>
          {actions}
        </article>
        <QuickView product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
      </>
    );
  }

  return (
    <>
      <article
        data-tour="product-card"
        className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition duration-200 hover:border-foreground/25"
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-surface-2">
          <Link href={`/products/${product.slug}`} className="absolute inset-0" aria-label={product.name}>
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition duration-500 group-hover:scale-[1.03]"
            />
          </Link>
          {badges}
          {actions}
          {outOfStock ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-[1px]">
              <span className="rounded-full bg-foreground px-3 py-1 text-[11px] font-medium text-background">Out of stock</span>
            </div>
          ) : null}
          <div className="absolute inset-x-3 bottom-3 translate-y-1.5 opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100">
            <Button variant="secondary" size="sm" className="w-full bg-surface/95 backdrop-blur-sm" onClick={() => setQuickOpen(true)}>
              <Eye className="h-3.5 w-3.5" aria-hidden /> Quick view
            </Button>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {brand?.name} · {category?.name}
          </p>
          <Link href={`/products/${product.slug}`} className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold leading-5 transition hover:text-primary">
            {product.name}
          </Link>
          <div className="mt-1.5"><Rating value={product.rating} count={product.reviewCount} size={12} /></div>
          <div className="mt-2"><PriceTag price={product.price} mrp={product.mrp} currency={currency} size="sm" /></div>
          <Button
            size="sm"
            variant={outOfStock ? "secondary" : "accent"}
            className="mt-3.5 w-full"
            onClick={handleAdd}
            disabled={outOfStock}
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
            {outOfStock ? "Out of stock" : "Add to bag"}
          </Button>
        </div>
      </article>
      <QuickView product={product} open={quickOpen} onClose={() => setQuickOpen(false)} />
    </>
  );
}
