"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Heart,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  ZoomIn,
} from "lucide-react";
import { Modal } from "@/components/ui/overlays";
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  FieldError,
  Input,
  PriceTag,
  QuantityStepper,
  Rating,
  SectionHeading,
  Select,
  Skeleton,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";
import { ProductCard } from "@/components/product/product-card";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useCompareStore, useRecentStore, useAuthStore } from "@/store/user";
import { useReviewsStore } from "@/store/reviews";
import { useCouponsStore } from "@/store/coupons";
import { useCheckoutStore } from "@/store/checkout";
import { useUiStore } from "@/store/ui";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { createBuyNowItem } from "@/lib/commerce/cart";
import { PINCODE_ETA } from "@/lib/constants";
import { discountPercent, formatDate, formatNumber } from "@/lib/format";
import { reviewSchema, type ReviewValues } from "@/lib/schemas";
import { seedBrands } from "@/data/seed";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";
import type { Product } from "@/data/types";

export function ProductDetail({ slug }: { slug: string }) {
  const hydrated = useHydrated();
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const reviews = useReviewsStore((state) => state.reviews);
  const coupons = useCouponsStore((state) => state.coupons);
  const addItem = useCartStore((state) => state.addItem);
  const wishlistIds = useWishlistStore((state) => state.ids);
  const toggleWishlist = useWishlistStore((state) => state.toggle);
  const compareIds = useCompareStore((state) => state.ids);
  const toggleCompare = useCompareStore((state) => state.toggle);
  const recentIds = useRecentStore((state) => state.ids);
  const addRecent = useRecentStore((state) => state.add);
  const user = useAuthStore((state) => state.user);
  const addReview = useReviewsStore((state) => state.addReview);
  const markHelpful = useReviewsStore((state) => state.markHelpful);
  const setMiniCartOpen = useUiStore((state) => state.setMiniCartOpen);
  const setBuyNowItem = useCheckoutStore((state) => state.setBuyNowItem);
  const setStep = useCheckoutStore((state) => state.setStep);
  const setPlacedOrderId = useCheckoutStore((state) => state.setPlacedOrderId);
  const { currency, format } = useCurrency();
  const router = useRouter();

  const product = products.find((candidate) => candidate.slug === slug);

  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, title: "", body: "" },
  });

  useEffect(() => {
    if (product) addRecent(product.id);
  }, [product, addRecent]);

  const variant = useMemo(() => {
    if (!product) return undefined;
    return product.variants.find((candidate) => candidate.id === variantId) ?? product.variants[0];
  }, [product, variantId]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const set = new Set<string>();
    if (variant?.image) set.add(variant.image);
    for (const img of product.images) set.add(img);
    return Array.from(set);
  }, [product, variant]);

  const productReviews = useMemo(
    () =>
      product
        ? reviews
            .filter((review) => review.productId === product.id)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [],
    [reviews, product]
  );

  const related = useMemo(
    () =>
      product
        ? products
            .filter(
              (candidate) =>
                candidate.id !== product.id &&
                candidate.status === "active" &&
                candidate.categoryId === product.categoryId
            )
            .slice(0, 4)
        : [],
    [products, product]
  );

  const frequentlyBought = useMemo(
    () =>
      product
        ? products
            .filter(
              (candidate) =>
                candidate.id !== product.id &&
                candidate.status === "active" &&
                candidate.categoryId !== product.categoryId
            )
            .sort((a, b) => b.rating - a.rating)
            .slice(0, 2)
        : [],
    [products, product]
  );

  const recentlyViewed = useMemo(
    () =>
      recentIds
        .filter((id) => id !== product?.id)
        .map((id) => products.find((candidate) => candidate.id === id))
        .filter((candidate): candidate is Product => Boolean(candidate))
        .slice(0, 6),
    [recentIds, products, product]
  );

  const [now] = useState(() => Date.now());

  const availableCoupons = useMemo(
    () =>
      coupons
        .filter(
          (coupon) =>
            coupon.active &&
            new Date(coupon.expiresAt).getTime() > now &&
            (!coupon.categoryIds?.length || (product && coupon.categoryIds.includes(product.categoryId)))
        )
        .slice(0, 3),
    [coupons, product, now]
  );

  if (!hydrated) {
    return <ProductSkeleton />;
  }

  if (!product) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Package}
          title="We could not find that product"
          description="It may have been removed from the catalogue in the admin dashboard. Browse the current collection instead."
          action={
            <Link href="/products">
              <Button>Shop all products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const category = categories.find((candidate) => candidate.id === product.categoryId);
  const brand = seedBrands.find((candidate) => candidate.id === product.brandId);
  const saved = wishlistIds.includes(product.id);
  const compared = compareIds.includes(product.id);
  const price = variant?.price ?? product.price;
  const mrp = variant?.mrp ?? product.mrp;
  const stock = variant?.stock ?? 0;
  const percent = discountPercent(price, mrp);
  const inStock = stock > 0;

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: productReviews.filter((review) => Math.round(review.rating) === star).length,
  }));
  const averageRating =
    productReviews.length > 0
      ? productReviews.reduce((total, review) => total + review.rating, 0) / productReviews.length
      : product.rating;

  function handleAdd(openCart = true) {
    if (!variant) return;
    const result = addItem(product!, variant.id, qty);
    if (!result.ok) {
      toast({ title: "Could not add to bag", description: result.error, variant: "error" });
      return;
    }
    toast({
      title: "Added to bag",
      description: `${product!.name} · ${variant.name}`,
      variant: "success",
    });
    if (openCart) setMiniCartOpen(true);
  }

  function handleBuyNow() {
    if (!variant) return;
    setBuyNowItem(createBuyNowItem(product!, variant.id, qty));
    setStep(1);
    setPlacedOrderId(null);
    router.push("/checkout?buyNow=1");
  }

  function handleWishlist() {
    const nowSaved = toggleWishlist(product!.id);
    toast({
      title: nowSaved ? "Saved to wishlist" : "Removed from wishlist",
      description: product!.name,
    });
  }

  function handleCompare() {
    const result = toggleCompare(product!.id);
    if (!result.ok) {
      toast({ title: "Compare list is full", description: result.error, variant: "error" });
      return;
    }
    toast({
      title: result.added ? "Added to compare" : "Removed from compare",
      description: product!.name,
    });
  }

  function checkPincode(event: React.FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(pincode.trim())) {
      setPincodeResult({ ok: false, message: "Enter a valid 6-digit PIN code." });
      return;
    }
    const eta = PINCODE_ETA[pincode.trim().slice(0, 3)];
    if (eta) {
      setPincodeResult({ ok: true, message: `Delivers in ${eta}. Cash on delivery available.` });
    } else {
      setPincodeResult({
        ok: false,
        message: "We do not have a delivery estimate for this PIN yet. Try 560001, 110001 or 400001.",
      });
    }
  }

  function onSubmitReview(values: ReviewValues) {
    addReview(product!.id, values, user?.name ?? "Guest shopper", Boolean(user));
    toast({ title: "Review published", description: "Thanks for sharing your experience.", variant: "success" });
    reset({ rating: 5, title: "", body: "" });
    setReviewOpen(false);
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      toast({ title: "Code copied", description: code, variant: "success" });
    } catch {
      toast({ title: "Copy this code", description: code });
    }
  }

  const image = galleryImages[imageIndex] ?? galleryImages[0] ?? product.images[0];

  return (
    <div className="container-page py-6 lg:py-8">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Products", href: "/products" },
          ...(category ? [{ label: category.name, href: `/products?category=${category.slug}` }] : []),
          { label: product.name },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px] xl:gap-12">
        <div>
          <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
            <div className="order-2 flex gap-2 sm:order-1 sm:flex-col">
              {galleryImages.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  aria-label={`View image ${index + 1} of ${galleryImages.length}`}
                  aria-current={index === imageIndex}
                  className={cn(
                    "relative h-16 w-16 overflow-hidden rounded-xl border-2 bg-surface-2 transition sm:h-20 sm:w-20",
                    index === imageIndex
                      ? "border-primary"
                      : "border-border opacity-70 hover:opacity-100"
                  )}
                >
                  <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>

            <div className="group relative order-1 aspect-[4/5] overflow-hidden rounded-2xl border border-border bg-surface-2 sm:order-2">
              <Image
                src={image}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 640px"
                onClick={() => {
                  setZoomed(false);
                  setZoomOpen(true);
                }}
                className="cursor-zoom-in object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              <button
                type="button"
                onClick={() => {
                  setZoomed(false);
                  setZoomOpen(true);
                }}
                aria-label="Zoom product image"
                className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface/90 text-foreground shadow-sm backdrop-blur transition hover:bg-surface"
              >
                <ZoomIn className="h-4 w-4" aria-hidden />
              </button>
              <div className="absolute left-3 top-3 flex flex-col gap-1.5">
                {percent > 0 ? <Badge variant="danger">−{percent}%</Badge> : null}
                {product.isNew ? <Badge variant="primary">New</Badge> : null}
                {product.bestSeller ? <Badge variant="warning">Bestseller</Badge> : null}
              </div>
              {galleryImages.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={() =>
                      setImageIndex((current) => (current - 1 + galleryImages.length) % galleryImages.length)
                    }
                    className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-foreground shadow-sm backdrop-blur transition hover:bg-surface"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={() => setImageIndex((current) => (current + 1) % galleryImages.length)}
                    className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface/90 text-foreground shadow-sm backdrop-blur transition hover:bg-surface"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </button>
                </>
              ) : null}
              <span className="absolute bottom-3 right-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
                {imageIndex + 1} / {galleryImages.length}
              </span>
            </div>
          </div>

          <div className="mt-4 hidden gap-2 sm:grid sm:grid-cols-3">
            {[
              { icon: Truck, title: "Free delivery", copy: "On orders over ₹499" },
              { icon: RotateCcw, title: "7-day returns", copy: "Easy exchange" },
              { icon: ShieldCheck, title: "1-year warranty", copy: "Brand backed" },
            ].map((item) => (
              <div key={item.title} className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-3">
                <item.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                <div>
                  <p className="text-xs font-semibold">{item.title}</p>
                  <p className="text-[10px] text-muted-foreground">{item.copy}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 lg:hidden">
            <Tabs
              tabs={[
                { id: "description", label: "Description", content: <DescriptionTab product={product} /> },
                { id: "specs", label: "Specifications", content: <SpecsTab product={product} sku={variant?.sku} /> },
                {
                  id: "reviews",
                  label: `Reviews (${productReviews.length})`,
                  content: (
                    <ReviewsTab
                      reviews={productReviews}
                      average={averageRating}
                      counts={ratingCounts}
                      reviewOpen={reviewOpen}
                      setReviewOpen={setReviewOpen}
                      register={register}
                      errors={errors}
                      onSubmit={handleSubmit(onSubmitReview)}
                      onHelpful={markHelpful}
                      signedIn={Boolean(user)}
                    />
                  ),
                },
                { id: "shipping", label: "Shipping", content: <ShippingTab /> },
              ]}
            />
          </div>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
            {brand?.name} · {category?.name}
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">{product.name}</h1>

          <button
            type="button"
            onClick={() => {
              document.getElementById("product-reviews")?.scrollIntoView({ behavior: "smooth" });
            }}
            className="mt-2 inline-flex items-center gap-2 text-left"
          >
            <Rating value={averageRating} count={productReviews.length || product.reviewCount} />
            <span className="text-xs text-primary hover:underline">Read reviews</span>
          </button>

          <div className="mt-4">
            <PriceTag price={price} mrp={mrp} currency={currency} size="lg" />
            <p className="mt-1 text-xs text-muted-foreground">
              Inclusive of all taxes · {format(price)} in {currency}
            </p>
            {percent > 0 ? (
              <p className="mt-1 text-xs font-semibold text-success">
                You save {format(mrp - price)} ({percent}%)
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {inStock ? (
              <Badge variant={stock <= 5 ? "warning" : "success"}>
                {stock <= 5 ? `Only ${stock} left` : "In stock"}
              </Badge>
            ) : (
              <Badge variant="danger">Out of stock</Badge>
            )}
            <Badge variant="outline">Ships from Bengaluru</Badge>
            <Badge variant="outline">GST invoice available</Badge>
            {variant?.sku ? <Badge variant="outline" className="font-mono">{variant.sku}</Badge> : null}
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {product.variants.some((candidate) => candidate.colorHex) ? "Colour" : "Option"}
            </p>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((candidate) => (
                <button
                  key={candidate.id}
                  type="button"
                  onClick={() => {
                    setVariantId(candidate.id);
                    setQty(1);
                    if (candidate.image) setImageIndex(0);
                  }}
                  disabled={candidate.stock === 0}
                  aria-pressed={candidate.id === variant?.id}
                  className={cn(
                    "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40",
                    candidate.id === variant?.id
                      ? "border-primary bg-primary/8 text-primary"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  {candidate.colorHex ? (
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-border"
                      style={{ background: candidate.colorHex }}
                    />
                  ) : null}
                  {candidate.name}
                  {candidate.stock === 0 ? <span className="text-[10px]">(sold out)</span> : null}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <QuantityStepper value={qty} onChange={setQty} max={Math.max(1, stock)} />
            <Button
              className="flex-1"
              onClick={() => handleAdd(true)}
              disabled={!inStock}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden />
              {inStock ? "Add to bag" : "Out of stock"}
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              aria-pressed={saved}
              onClick={handleWishlist}
            >
              <Heart className={cn("h-4 w-4", saved && "fill-danger text-danger")} aria-hidden />
            </Button>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={handleBuyNow} disabled={!inStock}>
              Buy now <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
            <Button variant="outline" onClick={handleCompare} aria-pressed={compared}>
              <Sparkles className="h-4 w-4" aria-hidden />
              {compared ? "In compare" : "Compare"}
            </Button>
          </div>

          <div className="mt-4 rounded-xl border border-border bg-surface p-3.5">
            <p className="flex items-center gap-2 text-xs font-semibold">
              <MapPin className="h-4 w-4 text-primary" aria-hidden /> Check delivery
            </p>
            <form onSubmit={checkPincode} className="mt-2 flex gap-2">
              <Input
                value={pincode}
                onChange={(event) => setPincode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit PIN code"
                aria-label="PIN code"
                inputMode="numeric"
                className="h-10"
              />
              <Button type="submit" variant="secondary" className="h-10 shrink-0">
                Check
              </Button>
            </form>
            {pincodeResult ? (
              <p
                className={cn(
                  "mt-2 text-[11px] font-medium",
                  pincodeResult.ok ? "text-success" : "text-danger"
                )}
                role="status"
              >
                {pincodeResult.message}
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-muted-foreground">
                Try 560001, 110001 or 400001 for a demo estimate.
              </p>
            )}
          </div>

          {availableCoupons.length > 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-3.5">
              <p className="flex items-center gap-2 text-xs font-semibold text-primary">
                <Tag className="h-4 w-4" aria-hidden /> Offers on this item
              </p>
              <ul className="mt-2 space-y-1.5">
                {availableCoupons.map((coupon) => (
                  <li key={coupon.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="min-w-0">
                      <span className="font-semibold">{coupon.code}</span>
                      <span className="text-muted-foreground"> · {coupon.description}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(coupon.code)}
                      className="flex shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-1.5 py-0.5 font-medium hover:border-primary/40"
                    >
                      <Copy className="h-3 w-3" aria-hidden /> Copy
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <ul className="mt-4 space-y-1.5">
            {product.highlights.slice(0, 4).map((highlight) => (
              <li key={highlight} className="flex items-start gap-2 text-xs text-muted-foreground">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden />
                {highlight}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-10 hidden lg:block">
        <Tabs
          tabs={[
            { id: "description", label: "Description", content: <DescriptionTab product={product} /> },
            { id: "specs", label: "Specifications", content: <SpecsTab product={product} sku={variant?.sku} /> },
            {
              id: "reviews",
              label: `Reviews (${productReviews.length})`,
              content: (
                <ReviewsTab
                  reviews={productReviews}
                  average={averageRating}
                  counts={ratingCounts}
                  reviewOpen={reviewOpen}
                  setReviewOpen={setReviewOpen}
                  register={register}
                  errors={errors}
                  onSubmit={handleSubmit(onSubmitReview)}
                  onHelpful={markHelpful}
                  signedIn={Boolean(user)}
                />
              ),
            },
            { id: "shipping", label: "Shipping & returns", content: <ShippingTab /> },
          ]}
        />
      </div>

      {frequentlyBought.length > 0 ? (
        <section className="mt-12">
          <SectionHeading
            eyebrow="Complete the setup"
            title="Frequently bought together"
            description="Customers who viewed this product also considered these."
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {frequentlyBought.map((candidate) => (
              <ProductCard key={candidate.id} product={candidate} />
            ))}
          </div>
        </section>
      ) : null}

      {related.length > 0 ? (
        <section className="mt-12">
          <SectionHeading
            eyebrow={`More from ${category?.name ?? "the catalogue"}`}
            title="You may also like"
            action={
              <Link
                href={`/products?category=${category?.slug ?? ""}`}
                className="text-sm font-semibold text-primary hover:underline"
              >
                View category →
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((candidate) => (
              <ProductCard key={candidate.id} product={candidate} />
            ))}
          </div>
        </section>
      ) : null}

      {recentlyViewed.length > 0 ? (
        <section className="mt-12">
          <SectionHeading eyebrow="Pick up where you left off" title="Recently viewed" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
            {recentlyViewed.map((candidate) => (
              <ProductCard key={candidate.id} product={candidate} />
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={zoomOpen}
        onClose={() => {
          setZoomOpen(false);
          setZoomed(false);
        }}
        title={product.name}
        description={`Click image to ${zoomed ? "fit" : "zoom 2×"} · ${imageIndex + 1} / ${galleryImages.length}`}
        size="xl"
      >
        <div className="space-y-4">
          <div className="relative flex max-h-[70vh] items-center justify-center overflow-auto rounded-2xl border border-border bg-surface-2 p-2">
            <button
              type="button"
              onClick={() => setZoomed((current) => !current)}
              aria-label={zoomed ? "Zoom out" : "Zoom in"}
              className={cn(
                "relative overflow-hidden rounded-xl transition-transform duration-300",
                zoomed ? "cursor-zoom-out scale-150" : "cursor-zoom-in scale-100"
              )}
            >
              <Image
                src={image}
                alt={product.name}
                width={900}
                height={1125}
                className="max-h-[64vh] w-auto object-contain"
              />
            </button>
          </div>
          {galleryImages.length > 1 ? (
            <div className="flex justify-center gap-2">
              {galleryImages.map((src, index) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(index)}
                  className={cn(
                    "relative h-14 w-14 overflow-hidden rounded-xl border-2 bg-surface-2",
                    index === imageIndex ? "border-primary" : "border-border opacity-70"
                  )}
                >
                  <Image src={src} alt="" fill sizes="56px" className="object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------- tab content ------------------------------ */

function DescriptionTab({ product }: { product: Product }) {
  return (
    <div className="prose-shop max-w-3xl">
      <p>{product.description}</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        {product.highlights.map((highlight) => (
          <div key={highlight} className="flex items-start gap-2 rounded-xl border border-border bg-surface p-3 text-sm">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
            <span className="text-muted-foreground">{highlight}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-1.5">
        {product.tags.map((tag) => (
          <Badge key={tag} variant="outline">
            {tag}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function SpecsTab({ product, sku }: { product: Product; sku?: string }) {
  return (
    <div className="max-w-2xl overflow-hidden rounded-xl border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">Specifications for {product.name}</caption>
        <tbody className="divide-y divide-border">
          {Object.entries(product.specs).map(([key, value]) => (
            <tr key={key} className="even:bg-surface-2/60">
              <th scope="row" className="w-40 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {key}
              </th>
              <td className="px-4 py-3 text-muted-foreground">{value}</td>
            </tr>
          ))}
          <tr className="even:bg-surface-2/60">
            <th scope="row" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              SKU
            </th>
            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
              {sku ?? product.variants[0]?.sku}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function ShippingTab() {
  return (
    <div className="prose-shop max-w-3xl">
      <p>
        Standard delivery is free on orders over ₹499 and arrives in 4–6 business days. Express
        delivery arrives in 1–2 business days for ₹99. Store pickup from EatWallet Indiranagar is
        ready in about four hours.
      </p>
      <p>
        Returns are accepted within 7 days of delivery from Account → Orders. Items must be unused
        and in their original packaging. Refunds are simulated to the original payment method within
        3–5 business days.
      </p>
      <p>
        Every product includes a one-year limited warranty. This is a demo store, so no real shipment
        or payment ever takes place.
      </p>
    </div>
  );
}

function ReviewsTab({
  reviews,
  average,
  counts,
  reviewOpen,
  setReviewOpen,
  register,
  errors,
  onSubmit,
  onHelpful,
  signedIn,
}: {
  reviews: { id: string; author: string; rating: number; title: string; body: string; createdAt: string; helpful: number; verified: boolean }[];
  average: number;
  counts: { star: number; count: number }[];
  reviewOpen: boolean;
  setReviewOpen: (open: boolean) => void;
  register: ReturnType<typeof useForm<ReviewValues>>["register"];
  errors: ReturnType<typeof useForm<ReviewValues>>["formState"]["errors"];
  onSubmit: (event?: React.BaseSyntheticEvent) => Promise<void>;
  onHelpful: (id: string) => void;
  signedIn: boolean;
}) {
  const total = reviews.length;
  return (
    <div id="product-reviews" className="grid gap-8 lg:grid-cols-[300px_1fr]">
      <div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <p className="text-4xl font-semibold tracking-tight">{average.toFixed(1)}</p>
          <Rating value={average} showValue={false} size={16} className="mt-1" />
          <p className="mt-1 text-xs text-muted-foreground">
            Based on {formatNumber(total)} review{total === 1 ? "" : "s"}
          </p>
          <div className="mt-4 space-y-1.5">
            {counts.map((row) => (
              <div key={row.star} className="flex items-center gap-2 text-[11px]">
                <span className="w-8 shrink-0 text-muted-foreground">{row.star}★</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
                  />
                </div>
                <span className="w-6 text-right tabular-nums text-muted-foreground">{row.count}</span>
              </div>
            ))}
          </div>
          <Button
            variant={reviewOpen ? "secondary" : "primary"}
            className="mt-4 w-full"
            onClick={() => setReviewOpen(!reviewOpen)}
          >
            {reviewOpen ? "Close form" : "Write a review"}
          </Button>
          {!signedIn ? (
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              Sign in to publish as a verified buyer.
            </p>
          ) : null}
        </div>
      </div>

      <div>
        {reviewOpen ? (
          <form onSubmit={onSubmit} className="mb-6 rounded-2xl border border-border bg-surface p-4" noValidate>
            <h3 className="text-sm font-semibold">Share your experience</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-[110px_1fr]">
              <div>
                <label htmlFor="review-rating" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Rating
                </label>
                <Select id="review-rating" {...register("rating", { valueAsNumber: true })} invalid={Boolean(errors.rating)}>
                  {[5, 4, 3, 2, 1].map((star) => (
                    <option key={star} value={star}>
                      {star} ★
                    </option>
                  ))}
                </Select>
                <FieldError>{errors.rating?.message}</FieldError>
              </div>
              <div>
                <label htmlFor="review-title" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Title
                </label>
                <Input
                  id="review-title"
                  placeholder="Sums up your experience"
                  invalid={Boolean(errors.title)}
                  {...register("title")}
                />
                <FieldError>{errors.title?.message}</FieldError>
              </div>
            </div>
            <div className="mt-3">
              <label htmlFor="review-body" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Review
              </label>
              <Textarea
                id="review-body"
                placeholder="What did you like or dislike? How does it feel day to day?"
                invalid={Boolean(errors.body)}
                {...register("body")}
              />
              <FieldError>{errors.body?.message}</FieldError>
            </div>
            <div className="mt-3 flex gap-2">
              <Button type="submit">Publish review</Button>
              <Button type="button" variant="ghost" onClick={() => setReviewOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {reviews.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No reviews yet"
            description="Be the first to review this product. Your review is stored in this browser."
            action={
              <Button variant="secondary" onClick={() => setReviewOpen(true)}>
                Write the first review
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {reviews.map((review) => (
              <li key={review.id} className="py-4 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {review.author.slice(0, 1).toUpperCase()}
                    </span>
                    <div>
                      <p className="text-xs font-semibold">
                        {review.author}
                        {review.verified ? (
                          <span className="ml-1.5 rounded-full bg-success/12 px-1.5 py-0.5 text-[9px] font-semibold text-success">
                            Verified
                          </span>
                        ) : null}
                      </p>
                      <p className="text-[10px] text-muted-foreground">{formatDate(review.createdAt)}</p>
                    </div>
                  </div>
                  <Rating value={review.rating} showValue={false} size={12} />
                </div>
                <p className="mt-2 text-sm font-semibold">{review.title}</p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{review.body}</p>
                <button
                  type="button"
                  onClick={() => onHelpful(review.id)}
                  className="mt-2 text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                >
                  Helpful ({review.helpful})
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* -------------------------------- skeleton -------------------------------- */

function ProductSkeleton() {
  return (
    <div className="container-page py-8">
      <Skeleton className="mb-6 h-4 w-64" />
      <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
          <div className="order-2 flex gap-2 sm:order-1 sm:flex-col">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-16 w-16 rounded-xl sm:h-20 sm:w-20" />
            ))}
          </div>
          <Skeleton className="order-1 aspect-[4/5] w-full rounded-2xl sm:order-2" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
