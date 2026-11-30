"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";

interface NewsletterState {
  subscribers: string[];
  subscribe: (email: string) => { ok: boolean; error?: string };
}

export const useNewsletterStore = create<NewsletterState>()(
  persist(
    (set, get) => ({
      subscribers: [],
      subscribe: (email) => {
        const normalised = email.trim().toLowerCase();
        if (get().subscribers.includes(normalised)) {
          return { ok: true, error: "You are already on the list." };
        }
        set({ subscribers: [...get().subscribers, normalised] });
        return { ok: true };
      },
    }),
    {
      name: STORAGE_KEYS.newsletter,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ subscribers: [] }),
      partialize: (state) => ({ subscribers: state.subscribers }),
    }
  )
);
