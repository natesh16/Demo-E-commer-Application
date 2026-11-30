"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { CategoryIcon } from "@/components/category-icon";
import { Badge, Button, FieldError, Input, ProgressBar, Rating, SectionHeading, Skeleton } from "@/components/ui/primitives";
import { useCategoriesStore } from "@/store/categories";
import { useProductsStore } from "@/store/products";
import { useCmsStore } from "@/store/cms";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { useNewsletterStore } from "@/store/newsletter";
import { CATEGORY_FALLBACK_IMAGES, seedBrands } from "@/data/seed";
import { newsletterSchema, type NewsletterValues } from "@/lib/schemas";
import { toast } from "@/store/toasts";
import { discountPercent, formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { HeroSlide, Product, PromoCollection, StorefrontTestimonial } from "@/data/types";

export function HomePage() {
  const hydrated = useHydrated();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = hydrated && Boolean(prefersReducedMotion);
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const heroSlides = useCmsStore((state) => state.heroSlides);
  const featuredCategoryIds = useCmsStore((state) => state.featuredCategoryIds);
  const promoCollections = useCmsStore((state) => state.promoCollections);
  const testimonials = useCmsStore((state) => state.testimonials);
  const dealProductId = useCmsStore((state) => state.dealProductId);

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
  const featured = activeProducts.filter((product) => product.featured).slice(0, 8);
  const trending = [...activeProducts]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 8);
  const bestSellers = activeProducts.filter((product) => product.bestSeller).slice(0, 8);
  const newArrivals = [...activeProducts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  const deal =
    (dealProductId
      ? activeProducts.find((candidate) => candidate.id === dealProductId)
      : undefined) ??
    [...activeProducts].sort(
      (a, b) => discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp)
    )[0];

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
          paused={paused}
          setPaused={setPaused}
          products={products}
          reducedMotion={reducedMotion}
        />
      ) : null}

      <section className="border-y border-border bg-surface">
        <div className="container-page grid grid-cols-2 gap-4 py-6 sm:grid-cols-4">
          {[
            { icon: Truck, title: "Free delivery", copy: "On orders over ₹499" },
            { icon: RotateCcw, title: "7-day returns", copy: "No-questions exchange" },
            { icon: ShieldCheck, title: "Verified stock", copy: "Live variant inventory" },
            { icon: Sparkles, title: "Saved locally", copy: "Persists across reloads" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-foreground">
                <item.icon className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-semibold">{item.title}</p>
                <p className="text-[11px] text-muted-foreground">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeading
          eyebrow="Departments"
          title="Shop by category"
          description="Curated collections built for clarity, everyday utility, and longevity."
          action={
            <Link href="/products" className="text-sm font-medium text-primary hover:underline">
              All products →
            </Link>
          }
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {displayCategories.map((category, index) => {
            const count = activeProducts.filter((product) => product.categoryId === category.id).length;
            const thumb = category.image || CATEGORY_FALLBACK_IMAGES[category.id];
            return (
              <motion.div
                key={category.id}
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={reducedMotion ? { opacity: 1, y: 0 } : undefined}
                whileInView={reducedMotion ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ delay: index * 0.03, duration: 0.35 }}
              >
                <Link
                  href={`/products?category=${category.slug}`}
                  className="group relative flex h-44 flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-4 transition duration-200 hover:border-foreground/25 sm:h-48"
                >
                  <div className="flex items-center justify-between">
                    <span className="relative z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground">
                      <CategoryIcon name={category.icon} className="h-4 w-4" />
                    </span>
                    <span className="relative z-10 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border">
                      {count} items
                    </span>
                  </div>
                  {thumb ? (
                    <div className="pointer-events-none absolute right-3 top-1/2 h-24 w-24 -translate-y-1/2 overflow-hidden rounded-xl border border-border/60 bg-surface opacity-85 transition duration-300 group-hover:scale-105 sm:h-28 sm:w-28">
                      <Image src={thumb} alt="" fill sizes="112px" className="object-cover" />
                    </div>
                  ) : null}
                  <div className="relative z-10 max-w-[60%]">
                    <p className="text-sm font-semibold tracking-tight text-foreground">{category.name}</p>
                    <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">Explore →</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {!hydrated ? (
        <RailSkeleton />
      ) : (
        <>
          <ProductRail
            eyebrow="Editor's picks"
            title="Featured this week"
            description="The essentials our team keeps coming back to."
            products={featured}
            href="/products?sort=relevance"
          />

          {activePromos.length > 0 ? (
            <section className="container-page py-6">
              <div className="grid gap-4 md:grid-cols-2">
                {activePromos.map((promo) => (
                  <PromoCard key={promo.id} promo={promo} />
                ))}
              </div>
            </section>
          ) : null}

          <ProductRail
            eyebrow="Trending now"
            title="Highest rated"
            description="Products with the strongest customer reviews across the store."
            products={trending}
            href="/products?sort=rating"
          />

          {deal ? <DealOfTheDay product={deal} /> : null}

          <ProductRail
            eyebrow="Best sellers"
            title="Most popular"
            description="Top-performing hardware and everyday essentials."
            products={bestSellers}
            href="/products?sort=relevance"
          />

          <BrandMarquee />

          <ProductRail
            eyebrow="Just landed"
            title="New arrivals"
            description="Latest additions to the catalogue, newest first."
            products={newArrivals}
            href="/products?sort=newest"
          />
        </>
      )}

      {testimonials.length > 0 ? <Testimonials testimonials={testimonials} /> : null}
      <NewsletterSection />
    </div>
  );
}

function Hero({
  slides,
  slide,
  setSlide,
  paused,
  setPaused,
  products,
  reducedMotion,
}: {
  slides: HeroSlide[];
  slide: number;
  setSlide: (updater: number | ((current: number) => number)) => void;
  paused: boolean;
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
      <div className="container-page relative grid gap-10 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-24">
        <div className="relative z-10">
          <motion.div
            key={`copy-${current.id}-${slide}`}
            initial={reducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              {current.eyebrow}
            </p>
            <h1 className="max-w-xl text-4xl font-semibold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {current.title}
            </h1>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
              {current.description}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={current.href}>
                <Button variant="accent" size="lg">
                  {current.cta} <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
              <Link href="/products">
                <Button variant="outline" size="lg">Browse everything</Button>
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden /> 4.8 average rating</span>
              <span className="flex items-center gap-1.5"><Truck className="h-3.5 w-3.5" aria-hidden /> Free delivery over ₹499</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" aria-hidden /> 7-day returns</span>
            </div>
          </motion.div>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <motion.div
            key={`image-${current.id}-${slide}`}
            initial={reducedMotion ? false : { opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="relative overflow-hidden rounded-2xl border border-border bg-surface"
          >
            {product ? (
              <Link href={`/products/${product.slug}`} className="block group">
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
                <div className="flex items-center justify-between gap-3 border-t border-border bg-surface p-4 sm:px-5">
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{current.eyebrow.split(" · ")[0]}</p>
                    <p className="mt-0.5 text-sm font-semibold">{product.name}</p>
                    <Rating value={product.rating} count={product.reviewCount} size={12} />
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold tabular-nums">{formatMoney(product.price, currency)}</p>
                    <p className="text-[11px] text-muted-foreground line-through tabular-nums">{formatMoney(product.mrp, currency)}</p>
                  </div>
                </div>
              </Link>
            ) : null}
          </motion.div>
        </div>
      </div>

      {slides.length > 1 ? (
        <div className="container-page flex items-center justify-between pb-8">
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
            <span className="text-[11px] text-muted-foreground">{paused ? "Paused" : "Auto-playing"}</span>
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
  eyebrow,
  title,
  description,
  products,
  href,
}: {
  eyebrow: string;
  title: string;
  description: string;
  products: Product[];
  href: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="container-page py-12">
      <SectionHeading
        eyebrow={eyebrow}
        title={title}
        description={description}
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
    <div className="container-page py-12">
      <Skeleton className="mb-2 h-3 w-24" />
      <Skeleton className="mb-6 h-7 w-56" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
            <Skeleton className="h-3 w-1/3" />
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
      className="group grid items-center gap-4 overflow-hidden rounded-2xl border border-border bg-surface-2 p-6 transition hover:border-foreground/25 sm:grid-cols-[1fr_160px]"
    >
      <div>
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">{promo.eyebrow}</p>
        <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{promo.title}</h3>
        <p className="mt-2 text-sm text-muted-foreground">{promo.copy}</p>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
          Shop the edit <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-surface sm:aspect-square">
        <Image
          src={promo.image}
          alt={promo.title}
          fill
          sizes="(max-width: 640px) 100vw, 160px"
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
    </Link>
  );
}

function DealOfTheDay({ product }: { product: Product }) {
  const { currency, format } = useCurrency();
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    function tick() {
      const now = new Date();
      const end = new Date(now);
      end.setHours(24, 0, 0, 0);
      setRemaining(end.getTime() - now.getTime());
    }
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hours = remaining === null ? "--" : String(Math.floor(remaining / 3_600_000)).padStart(2, "0");
  const minutes = remaining === null ? "--" : String(Math.floor((remaining % 3_600_000) / 60_000)).padStart(2, "0");
  const seconds = remaining === null ? "--" : String(Math.floor((remaining % 60_000) / 1000)).padStart(2, "0");
  const percent = discountPercent(product.price, product.mrp);

  return (
    <section className="container-page py-12">
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="grid md:grid-cols-2">
          <div className="relative aspect-[4/3] bg-surface-2 md:aspect-auto">
            <Image
              src={product.images[1] ?? product.images[0]}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
            {percent > 0 ? <Badge variant="outline" className="absolute left-4 top-4 bg-surface/90 text-foreground backdrop-blur-sm">−{percent}% today</Badge> : null}
          </div>
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
              <Clock3 className="h-3.5 w-3.5" aria-hidden /> Deal of the day
            </p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{product.name}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{product.description.split("\n")[0]}</p>
            <div className="mt-4 flex items-end gap-3">
              <span className="text-3xl font-semibold tabular-nums">{format(product.price)}</span>
              {product.mrp > product.price ? (
                <>
                  <span className="pb-1 text-sm text-muted-foreground line-through tabular-nums">{format(product.mrp)}</span>
                  <Badge variant="success" className="mb-1">Save {format(product.mrp - product.price)}</Badge>
                </>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Inclusive of all taxes · {currency} display</p>

            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{product.stock > 0 ? `${product.stock} in stock` : "Limited availability"}</span>
                <span>Ends at midnight</span>
              </div>
              <ProgressBar value={Math.min(90, Math.max(25, 100 - product.stock * 3))} tone="warning" />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 font-mono text-lg font-semibold tabular-nums">
                {[hours, minutes, seconds].map((part, index) => (
                  <span key={index} className="flex items-center gap-1">
                    {index > 0 ? <span className="text-muted-foreground">:</span> : null}
                    <span className="rounded-lg border border-border bg-surface-2 px-2.5 py-1">{part}</span>
                  </span>
                ))}
              </div>
              <Link href={`/products/${product.slug}`} className="ml-auto">
                <Button variant="accent">
                  Claim deal <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandMarquee() {
  const doubled = [...seedBrands, ...seedBrands];
  return (
    <section className="border-y border-border bg-surface-2 py-8">
      <div className="container-page mb-5 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          {seedBrands.length} independent brands · one considered store
        </p>
      </div>
      <div className="relative overflow-hidden">
        <div className="flex w-max animate-marquee items-center gap-10 hover:[animation-play-state:paused]">
          {doubled.map((brand, index) => (
            <Link
              key={`${brand.id}-${index}`}
              href={`/products?brand=${brand.id}`}
              className="text-xl font-semibold tracking-tight text-muted-foreground/70 transition hover:text-foreground"
            >
              {brand.name}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials({ testimonials }: { testimonials: StorefrontTestimonial[] }) {
  return (
    <section className="container-page py-14">
      <SectionHeading
        eyebrow="Customer notes"
        title="What shoppers say"
        description="Verified feedback from customers across the storefront."
      />
      <div className="grid gap-4 md:grid-cols-3">
        {testimonials.map((review) => (
          <figure key={review.id} className="surface flex flex-col p-6">
            <Rating value={review.rating} showValue={false} size={14} />
            <blockquote className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">
              “{review.quote}”
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-xs font-semibold text-foreground ring-1 ring-border">
                {review.name.slice(0, 1)}
              </span>
              <span>
                <span className="block text-xs font-semibold">{review.name}</span>
                <span className="block text-[11px] text-muted-foreground">{review.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function NewsletterSection() {
  const subscribe = useNewsletterStore((state) => state.subscribe);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  return (
    <section className="container-page py-12">
      <div className="relative overflow-hidden rounded-3xl border border-border bg-foreground p-8 text-background sm:p-12">
        <div className="relative z-10 grid gap-8 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] opacity-70">The list</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              Early access, quietly delivered.
            </h2>
            <p className="mt-2 max-w-md text-sm opacity-80">
              One email a month: new arrivals, restocks and member offers. Saved locally in your browser.
            </p>
          </div>
          <form
            onSubmit={handleSubmit((values) => {
              subscribe(values.email);
              toast({ title: "You are on the list", description: "Signup saved locally.", variant: "success" });
              reset();
            })}
            className="flex flex-col gap-2 sm:flex-row"
            noValidate
          >
            <div className="flex-1">
              <label htmlFor="home-email" className="sr-only">Email address</label>
              <Input
                id="home-email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                invalid={Boolean(errors.email)}
                className="border-white/20 bg-white/10 text-white placeholder:text-white/60"
                {...register("email")}
              />
              <FieldError>{errors.email?.message}</FieldError>
            </div>
            <Button type="submit" variant="secondary" className="border-transparent bg-white text-[#171717] hover:bg-white/90">
              Subscribe <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
