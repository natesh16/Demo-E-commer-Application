"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Review } from "@/data/types";
import { seedReviews } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { uid } from "@/lib/utils";
import { useProductsStore } from "@/store/products";

interface ReviewState {
  reviews: Review[];
  addReview: (
    productId: string,
    input: { rating: number; title: string; body: string },
    author: string,
    verified: boolean
  ) => Review;
  markHelpful: (id: string) => void;
  reset: () => void;
}

export const useReviewsStore = create<ReviewState>()(
  persist(
    (set, get) => ({
      reviews: seedReviews,
      addReview: (productId, input, author, verified) => {
        const review: Review = {
          id: uid("rv"),
          productId,
          author,
          rating: input.rating,
          title: input.title,
          body: input.body,
          createdAt: new Date().toISOString(),
          helpful: 0,
          verified,
        };
        const nextReviews = [review, ...get().reviews];
        set({ reviews: nextReviews });
        const productReviews = nextReviews.filter((item) => item.productId === productId);
        if (productReviews.length > 0) {
          const average =
            productReviews.reduce((total, item) => total + item.rating, 0) /
            productReviews.length;
          useProductsStore
            .getState()
            .updateRating(productId, Number(average.toFixed(1)), productReviews.length);
        }
        return review;
      },
      markHelpful: (id) => {
        set({
          reviews: get().reviews.map((review) =>
            review.id === id ? { ...review, helpful: review.helpful + 1 } : review
          ),
        });
      },
      reset: () => set({ reviews: seedReviews }),
    }),
    {
      name: STORAGE_KEYS.reviews,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ reviews: seedReviews }),
      partialize: (state) => ({ reviews: state.reviews }),
    }
  )
);
