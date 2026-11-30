"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { Button, SectionHeading, Skeleton } from "@/components/ui/primitives";
import { useCategoriesStore } from "@/store/categories";
import { useProductsStore } from "@/store/products";
import { useCmsStore } from "@/store/cms";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { CATEGORY_FALLBACK_IMAGES } from "@/data/seed";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HeroSlide, Product, PromoCollection } from "@/data/types";

export function HomePage() {
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = hydrated && Boolean(prefersReducedMotion);
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const heroSlides = useCmsStore((state) => state.heroSlides);
  const featuredCategoryIds = useCmsStore((state) => state.featuredCategoryIds);
  const promoCollections = useCmsStore((state) => state.promoCollections);

  const activeSlides = heroSlides.filter((s) => s.active);
  const slides = activeSlides.length > 0 ? activeSlides : heroSlides.slice(0, 1);
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeSlide = slides.length > 0 ? slide % slides.length : 0;

  useEffect(() => {
    if (paused || reducedMotion || slides.length <= 1) return;
    const timer = window.setInterval(
      () => setSlide((current) => (current + 1) % slides.length),
      6500
    );
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  const activeProducts = products.filter((product) => product.status === "active");
  const featured = activeProducts.filter((product) => product.featured).slice(0, 6);
  const newArrivals = [...activeProducts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const featuredCategories = categories
    .filter((c) => c.status !== "inactive" && featuredCategoryIds.includes(c.id))
    .slice(0, 8);
  const displayCategories =
    featuredCategories.length > 0
      ? featuredCategories
      : categories.filter((c) => c.status !== "inactive").slice(0, 8);

  const activePromos = promoCollections.filter((p) => p.active);

  return (
    <div>
      {slides.length > 0 ? (
        <Hero
          slides={slides}
          slide={safeSlide}
          setSlide={setSlide}
          setPaused={setPaused}
          products={products}
          reducedMotion={reducedMotion}
        />
      ) : null}

      <section className="container-page py-12">
        <SectionHeading
          title="Shop by category"
          action={
            <Link href="/products" className="text-sm font-medium text-foreground underline-offset-4 hover:underline">
              All products →
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {displayCategories.map((category) => {
            const thumb = category.image || CATEGORY_FALLBACK_IMAGES[category.id];
            return (
              <Link
                key={category.id}
                href={`/products?category=${category.slug}`}
                className="group flex items-center gap-3 overflow-hidden rounded-2xl border border-border bg-surface p-3 transition duration-200 hover:border-foreground/25"
              >
                {thumb ? (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface-2">
                    <Image
                      src={thumb}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : null}
                <span className="truncate text-sm font-medium text-foreground">{category.name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {!hydrated ? (
        <RailSkeleton />
      ) : (
        <>
          <ProductRail title="Featured" products={featured} href="/products?sort=relevance" />

          {activePromos.length > 0 ? (
            <section className="container-page py-4">
              <div className="grid gap-4 md:grid-cols-2">
                {activePromos.map((promo) => (
                  <PromoCard key={promo.id} promo={promo} />
                ))}
              </div>
            </section>
          ) : null}

          <ProductRail title="New arrivals" products={newArrivals} href="/products?sort=newest" />
        </>
      )}
    </div>
  );
}

function Hero({
  slides,
  slide,
  setSlide,
  setPaused,
  products,
  reducedMotion,
}: {
  slides: HeroSlide[];
  slide: number;
  setSlide: (updater: number | ((current: number) => number)) => void;
  setPaused: (value: boolean) => void;
  products: Product[];
  reducedMotion: boolean;
}) {
  const current = slides[slide] ?? slides[0];
  const product = products.find((candidate) => candidate.id === current.productId) ?? products[0];
  const { currency } = useCurrency();

  return (
    <section
      className="relative overflow-hidden border-b border-border bg-background"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured collections"
    >
      <div className="container-page relative grid gap-10 py-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
        <div className="relative z-10">
          <motion.div
            key={`copy-${current.id}-${slide}`}
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
          >
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {current.title}
            </h1>
            <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
              {current.description}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href={current.href}>
                <Button variant="accent" size="lg">
                  {current.cta} <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
              <Link href="/products">
                <Button variant="outline" size="lg">Browse all</Button>
              </Link>
            </div>
          </motion.div>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <motion.div
            key={`image-${current.id}-${slide}`}
            initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
            className="relative overflow-hidden rounded-2xl border border-border bg-surface"
          >
            {product ? (
              <Link href={`/products/${product.slug}`} className="group block">
                <div className="relative aspect-[4/3] w-full bg-surface-2">
                  <Image
                    src={product.images[0]}
                    alt={product.name}
                    fill
                    priority
                    sizes="(max-width: 1024px) 90vw, 560px"
                    className="object-cover transition duration-500 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-5 py-3.5">
                  <p className="truncate text-sm font-medium">{product.name}</p>
                  <p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(product.price, currency)}</p>
                </div>
              </Link>
            ) : null}
          </motion.div>
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="container-page flex items-center justify-between pb-6">
          <div className="flex gap-1.5" role="tablist" aria-label="Hero slides">
            {slides.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={index === slide}
                aria-label={item.title}
                onClick={() => setSlide(index)}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  index === slide ? "w-8 bg-foreground" : "w-3 bg-border hover:bg-muted-foreground"
                )}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous slide"
              onClick={() => setSlide((currentSlide) => (currentSlide - 1 + slides.length) % slides.length)}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next slide"
              onClick={() => setSlide((currentSlide) => (currentSlide + 1) % slides.length)}
            >
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ProductRail({
  title,
  products,
  href,
}: {
  title: string;
  products: Product[];
  href: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="container-page py-10">
      <SectionHeading
        title={title}
        action={
          <Link href={href} className="text-sm font-medium text-foreground underline-offset-4 hover:underline">
            View all →
          </Link>
        }
      />
      <div className="hide-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2">
        {products.map((product) => (
          <div key={product.id} className="w-[205px] shrink-0 snap-start sm:w-[236px]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </section>
  );
}

function RailSkeleton() {
  return (
    <div className="container-page py-10">
      <Skeleton className="mb-6 h-7 w-40" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-9 w-full rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function PromoCard({ promo }: { promo: PromoCollection }) {
  return (
    <Link
      href={promo.href}
      className="group grid items-center gap-4 overflow-hidden rounded-2xl border border-border bg-surface-2 p-5 transition hover:border-foreground/25 sm:grid-cols-[1fr_132px]"
    >
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">{promo.title}</h3>
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition group-hover:text-foreground">
          Shop <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-surface sm:aspect-square">
        <Image
          src={promo.image}
          alt={promo.title}
          fill
          sizes="(max-width: 640px) 100vw, 132px"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}
