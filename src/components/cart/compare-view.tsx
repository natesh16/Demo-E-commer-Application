"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ShoppingBag, Sparkles, Trash2, X } from "lucide-react";
import { Badge, Button, EmptyState, Rating, Skeleton } from "@/components/ui/primitives";
import { useCompareStore } from "@/store/user";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useCartStore } from "@/store/cart";
import { useUiStore } from "@/store/ui";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { seedBrands } from "@/data/seed";
import { toast } from "@/store/toasts";
import type { Product } from "@/data/types";

export function CompareView() {
  const hydrated = useHydrated();
  const ids = useCompareStore((state) => state.ids);
  const remove = useCompareStore((state) => state.remove);
  const clear = useCompareStore((state) => state.clear);
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const addItem = useCartStore((state) => state.addItem);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const { format } = useCurrency();

  const compared = ids
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  const specKeys = Array.from(
    new Set(compared.flatMap((product) => Object.keys(product.specs)))
  ).slice(0, 10);

  function addToBag(product: Product) {
    const variant = product.variants.find((candidate) => candidate.stock > 0);
    if (!variant) {
      toast({ title: "Out of stock", description: product.name, variant: "error" });
      return;
    }
    const result = addItem(product, variant.id, 1);
    if (!result.ok) {
      toast({ title: "Could not add to bag", description: result.error, variant: "error" });
      return;
    }
    toast({ title: "Added to bag", description: product.name, variant: "success" });
    setMiniCartOpen(true);
  }

  if (!hydrated) {
    return (
      <div className="container-page py-8">
        <Skeleton className="mb-6 h-8 w-52" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Side by side</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Compare products</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Compare up to 4 products. {compared.length > 0 ? `${compared.length} selected.` : "Nothing selected yet."}
          </p>
        </div>
        {compared.length > 0 ? (
          <div className="flex gap-2">
            <Link href="/products">
              <Button variant="secondary">Add more</Button>
            </Link>
            <Button variant="ghost" onClick={() => { clear(); toast({ title: "Compare list cleared" }); }}>
              Clear all
            </Button>
          </div>
        ) : null}
      </div>

      {compared.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No products to compare"
          description="Open any product and tap Compare, or use the compare button on a product card. You can compare up to four at once."
          action={
            <Link href="/products">
              <Button>Browse products</Button>
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <caption className="sr-only">Product comparison</caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-36 border-b border-r border-border bg-surface p-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Product
                </th>
                {compared.map((product) => (
                  <th key={product.id} scope="col" className="border-b border-border p-3 text-left align-top">
                    <div className="relative mb-2 aspect-[4/5] w-full overflow-hidden rounded-xl border border-border bg-surface-2">
                      <Link href={`/products/${product.slug}`} className="absolute inset-0">
                        <Image src={product.images[0]} alt={product.name} fill sizes="200px" className="object-cover" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          remove(product.id);
                          toast({ title: "Removed from compare", description: product.name });
                        }}
                        aria-label={`Remove ${product.name} from compare`}
                        className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface/90 text-muted-foreground backdrop-blur hover:text-danger"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                    <Link href={`/products/${product.slug}`} className="line-clamp-2 text-sm font-semibold hover:text-primary">
                      {product.name}
                    </Link>
                    <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">
                      {seedBrands.find((brand) => brand.id === product.brandId)?.name}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <CompareRow label="Price">
                {compared.map((product) => {
                  const variant = product.variants.find((candidate) => candidate.stock > 0) ?? product.variants[0];
                  const price = variant?.price ?? product.price;
                  const mrp = variant?.mrp ?? product.mrp;
                  return (
                    <td key={product.id} className="border-b border-border p-3 align-top">
                      <p className="font-semibold">{format(price)}</p>
                      {mrp > price ? (
                        <p className="text-[11px] text-muted-foreground line-through">{format(mrp)}</p>
                      ) : null}
                    </td>
                  );
                })}
              </CompareRow>

              <CompareRow label="Rating">
                {compared.map((product) => (
                  <td key={product.id} className="border-b border-border p-3 align-top">
                    <Rating value={product.rating} count={product.reviewCount} size={12} />
                  </td>
                ))}
              </CompareRow>

              <CompareRow label="Category">
                {compared.map((product) => (
                  <td key={product.id} className="border-b border-border p-3 align-top text-muted-foreground">
                    {categories.find((category) => category.id === product.categoryId)?.name}
                  </td>
                ))}
              </CompareRow>

              <CompareRow label="Availability">
                {compared.map((product) => (
                  <td key={product.id} className="border-b border-border p-3 align-top">
                    {product.stock > 0 ? (
                      <Badge variant={product.stock <= 5 ? "warning" : "success"}>
                        {product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
                      </Badge>
                    ) : (
                      <Badge variant="danger">Out of stock</Badge>
                    )}
                  </td>
                ))}
              </CompareRow>

              {specKeys.map((key) => (
                <CompareRow key={key} label={key}>
                  {compared.map((product) => (
                    <td key={product.id} className="border-b border-border p-3 align-top text-muted-foreground">
                      {product.specs[key] ?? "—"}
                    </td>
                  ))}
                </CompareRow>
              ))}

              <CompareRow label="Highlights">
                {compared.map((product) => (
                  <td key={product.id} className="border-b border-border p-3 align-top">
                    <ul className="space-y-1">
                      {product.highlights.slice(0, 4).map((highlight) => (
                        <li key={highlight} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </td>
                ))}
              </CompareRow>

              <CompareRow label="">
                {compared.map((product) => (
                  <td key={product.id} className="p-3 align-top">
                    <div className="flex flex-col gap-2">
                      <Button
                        size="sm"
                        onClick={() => addToBag(product)}
                        disabled={product.stock === 0}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                        {product.stock === 0 ? "Out of stock" : "Add to bag"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          remove(product.id);
                          toast({ title: "Removed from compare", description: product.name });
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                      </Button>
                    </div>
                  </td>
                ))}
              </CompareRow>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CompareRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr className="even:bg-surface-2/40">
      <th
        scope="row"
        className="sticky left-0 z-10 border-b border-r border-border bg-surface p-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {label}
      </th>
      {children}
    </tr>
  );
}
