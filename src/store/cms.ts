"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  AnnouncementConfig,
  HeroSlide,
  PromoCollection,
  StorefrontTestimonial,
} from "@/data/types";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { uid } from "@/lib/utils";

export const DEFAULT_ANNOUNCEMENT: AnnouncementConfig = {
  enabled: true,
  leftText: "Free delivery over ₹499 · 7-day easy returns",
  centerText: "100% browser store — no external payments",
  rightText: "Use code WELCOME10 for 10% off",
  href: "/coupons",
};

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "hero-audio",
    eyebrow: "Audio · New season",
    title: "Sound, without the noise.",
    description:
      "Hybrid noise cancelling, 40 hours of playback and a fit you forget you are wearing. Meet the Hush Pro.",
    productId: "p08",
    href: "/products?category=audio",
    cta: "Shop audio",
    active: true,
  },
  {
    id: "hero-wearables",
    eyebrow: "Wearables · Built to move",
    title: "A quieter kind of smart.",
    description:
      "Titanium, multi-band GPS and a battery that keeps up with long days outside. The Ember Sport GPS Watch.",
    productId: "p13",
    href: "/products?category=wearables",
    cta: "Shop wearables",
    active: true,
  },
  {
    id: "hero-computers",
    eyebrow: "Computers · Desk edit",
    title: "Your desk, upgraded.",
    description:
      "A 2.8K display, 16GB of memory and a fanless build that stays silent through the longest day.",
    productId: "p17",
    href: "/products?category=computers",
    cta: "Shop computers",
    active: true,
  },
];

export const DEFAULT_FEATURED_CATEGORIES = [
  "audio",
  "wearables",
  "computers",
  "mobile",
  "home",
  "fashion",
  "beauty",
  "gaming",
];

export const DEFAULT_PROMO_COLLECTIONS: PromoCollection[] = [
  {
    id: "promo-audio",
    eyebrow: "Audio event",
    title: "Up to 40% off headphones",
    copy: "Quiet the commute with ANC earbuds and over-ears from Nova and Aether.",
    href: "/products?category=audio&sale=1",
    image: "/products/p08-1.jpg",
    active: true,
  },
  {
    id: "promo-desk",
    eyebrow: "New in",
    title: "The desk edit",
    copy: "Keyboards, monitors and stands for a workspace that feels intentional.",
    href: "/products?category=computers",
    image: "/products/p17-1.jpg",
    active: true,
  },
];

export const DEFAULT_TESTIMONIALS: StorefrontTestimonial[] = [
  {
    id: "t-1",
    name: "Diya P.",
    role: "Verified buyer · Bengaluru",
    quote:
      "The product page answered every question before I had to ask. Delivery estimate, stock and returns were all in one place.",
    rating: 5,
  },
  {
    id: "t-2",
    name: "Rohan G.",
    role: "Verified buyer · Pune",
    quote:
      "Checkout took under a minute, and the order timeline updated exactly like a real shop. Genuinely the smoothest store I have used.",
    rating: 5,
  },
  {
    id: "t-3",
    name: "Ananya I.",
    role: "Verified buyer · Chennai",
    quote:
      "The compare table is the feature I did not know I needed. I picked between two headphones in one screen.",
    rating: 4,
  },
];

interface CmsState {
  announcement: AnnouncementConfig;
  heroSlides: HeroSlide[];
  featuredCategoryIds: string[];
  promoCollections: PromoCollection[];
  testimonials: StorefrontTestimonial[];
  dealProductId: string | null;
  updateAnnouncement: (patch: Partial<AnnouncementConfig>) => void;
  addHeroSlide: (slide: Omit<HeroSlide, "id">) => void;
  updateHeroSlide: (id: string, patch: Partial<HeroSlide>) => void;
  removeHeroSlide: (id: string) => void;
  setFeaturedCategoryIds: (ids: string[]) => void;
  addPromoCollection: (collection: Omit<PromoCollection, "id">) => void;
  updatePromoCollection: (id: string, patch: Partial<PromoCollection>) => void;
  removePromoCollection: (id: string) => void;
  setDealProductId: (id: string | null) => void;
  reset: () => void;
}

export const useCmsStore = create<CmsState>()(
  persist(
    (set, get) => ({
      announcement: DEFAULT_ANNOUNCEMENT,
      heroSlides: DEFAULT_HERO_SLIDES,
      featuredCategoryIds: DEFAULT_FEATURED_CATEGORIES,
      promoCollections: DEFAULT_PROMO_COLLECTIONS,
      testimonials: DEFAULT_TESTIMONIALS,
      dealProductId: null,
      updateAnnouncement: (patch) =>
        set({ announcement: { ...get().announcement, ...patch } }),
      addHeroSlide: (slide) =>
        set({ heroSlides: [...get().heroSlides, { ...slide, id: uid("hero") }] }),
      updateHeroSlide: (id, patch) =>
        set({
          heroSlides: get().heroSlides.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }),
      removeHeroSlide: (id) => {
        if (get().heroSlides.length <= 1) return;
        set({ heroSlides: get().heroSlides.filter((s) => s.id !== id) });
      },
      setFeaturedCategoryIds: (ids) => set({ featuredCategoryIds: ids }),
      addPromoCollection: (collection) =>
        set({
          promoCollections: [...get().promoCollections, { ...collection, id: uid("promo") }],
        }),
      updatePromoCollection: (id, patch) =>
        set({
          promoCollections: get().promoCollections.map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        }),
      removePromoCollection: (id) =>
        set({
          promoCollections: get().promoCollections.filter((p) => p.id !== id),
        }),
      setDealProductId: (dealProductId) => set({ dealProductId }),
      reset: () =>
        set({
          announcement: DEFAULT_ANNOUNCEMENT,
          heroSlides: DEFAULT_HERO_SLIDES,
          featuredCategoryIds: DEFAULT_FEATURED_CATEGORIES,
          promoCollections: DEFAULT_PROMO_COLLECTIONS,
          testimonials: DEFAULT_TESTIMONIALS,
          dealProductId: null,
        }),
    }),
    {
      name: STORAGE_KEYS.cms,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) =>
        (persisted as Partial<CmsState>) ?? {
          announcement: DEFAULT_ANNOUNCEMENT,
          heroSlides: DEFAULT_HERO_SLIDES,
          featuredCategoryIds: DEFAULT_FEATURED_CATEGORIES,
          promoCollections: DEFAULT_PROMO_COLLECTIONS,
          testimonials: DEFAULT_TESTIMONIALS,
          dealProductId: null,
        },
    }
  )
);
