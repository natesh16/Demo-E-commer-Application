"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Heart, ShieldCheck, Truck } from "lucide-react";
import { Modal } from "@/components/ui/overlays";
import { Badge, Button, PriceTag, QuantityStepper, Rating } from "@/components/ui/primitives";
import { useCurrency } from "@/hooks/use-currency";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useUiStore } from "@/store/ui";
import { toast } from "@/store/toasts";
import type { Product } from "@/data/types";
import { cn } from "@/lib/utils";

export function QuickView({
  product,
  open,
  onClose,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
}) {
  const { format, currency } = useCurrency();
  const addItem = useCartStore((state) => state.addItem);
  const saved = useWishlistStore((state) => state.ids.includes(product.id));
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const [variantId, setVariantId] = useState(
    product.variants.find((variant) => variant.stock > 0)?.id ?? product.variants[0]?.id
  );
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);

  const variant = product.variants.find((candidate) => candidate.id === variantId) ?? product.variants[0];

  function handleAdd() {
    if (!variant) return;
    const result = addItem(product, variant.id, qty);
    if (!result.ok) {
      toast({ title: "Could not add to bag", description: result.error, variant: "error" });
      return;
    }
    toast({ title: "Added to bag", description: `${product.name} · ${variant.name}`, variant: "success" });
    onClose();
    setMiniCartOpen(true);
  }

  return (
    <Modal open={open} onClose={onClose} title={product.name} size="lg">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-2">
            <Image
              src={product.images[imageIndex]}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 90vw, 320px"
              className="object-cover"
            />
          </div>
          <div className="mt-2 flex gap-2">
            {product.images.map((image, index) => (
              <button
                key={image}
                type="button"
                onClick={() => setImageIndex(index)}
                aria-label={`View image ${index + 1}`}
                aria-current={index === imageIndex}
                className={cn(
                  "relative h-14 w-14 overflow-hidden rounded-lg border-2 transition",
                  index === imageIndex ? "border-primary" : "border-border opacity-70 hover:opacity-100"
                )}
              >
                <Image src={image} alt="" fill sizes="56px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <Rating value={product.rating} count={product.reviewCount} />
          <PriceTag price={variant?.price ?? product.price} mrp={variant?.mrp ?? product.mrp} currency={currency} size="lg" className="mt-3" />
          <p className="mt-2 text-xs text-muted-foreground">
            Inclusive of all taxes. Free delivery over ₹499.
          </p>

          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Choose an option
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    setVariantId(candidate.id);
                    setQty(1);
                  }}
                  disabled={candidate.stock === 0}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
                    candidate.id === variant?.id
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  {candidate.colorHex ? (
                    <span className="h-3.5 w-3.5 rounded-full border border-border" style={{ background: candidate.colorHex }} />
                  ) : null}
                  {candidate.name}
                </button>
              ))}
            </div>
            {variant && variant.stock <= 5 && variant.stock > 0 ? (
              <p className="mt-2 text-xs font-medium text-warning">Only {variant.stock} left in this option</p>
            ) : null}
          </div>

          <div className="mt-4 flex items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, variant?.stock ?? 1)} />
            <Button className="flex-1" onClick={handleAdd} disabled={!variant || variant.stock === 0}>
              {variant?.stock === 0 ? "Out of stock" : "Add to bag"}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              onClick={() => {
                const nowSaved = toggleWishlist(product.id);
                toast({ title: nowSaved ? "Saved to wishlist" : "Removed from wishlist" });
              }}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-danger text-danger")} aria-hidden />
            </Button>
          </div>

          <div className="mt-4 space-y-2 rounded-xl bg-surface-2 p-3 text-[11px] text-muted-foreground">
            <p className="flex items-center gap-2"><Truck className="h-3.5 w-3.5" aria-hidden /> Delivery in 4–6 days · express available</p>
            <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> 7-day returns · 1-year warranty</p>
          </div>

          <Link href={`/products/${product.slug}`} onClick={onClose} className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">
            View full details →
          </Link>

          <div className="mt-3 flex flex-wrap gap-1">
            {product.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline">{tag}</Badge>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Total: {format((variant?.price ?? product.price) * qty)}</p>
        </div>
      </div>
    </Modal>
  );
}
