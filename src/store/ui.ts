"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CurrencyCode } from "@/data/types";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";

interface UiState {
  currency: CurrencyCode;
  autoAdvanceOrders: boolean;
  tourDone: boolean;
  newsletterDismissed: boolean;
  miniCartOpen: boolean;
  paletteOpen: boolean;
  mobileMenuOpen: boolean;
  chatOpen: boolean;
  filterOpen: boolean;
  setCurrency: (currency: CurrencyCode) => void;
  setAutoAdvance: (value: boolean) => void;
  completeTour: () => void;
  replayTour: () => void;
  dismissNewsletter: () => void;
  setMiniCartOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setChatOpen: (open: boolean) => void;
  setFilterOpen: (open: boolean) => void;
}

const settings = {
  currency: "INR" as CurrencyCode,
  autoAdvanceOrders: true,
  tourDone: false,
  newsletterDismissed: false,
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      ...settings,
      miniCartOpen: false,
      paletteOpen: false,
      mobileMenuOpen: false,
      chatOpen: false,
      filterOpen: false,
      setCurrency: (currency) => set({ currency }),
      setAutoAdvance: (value) => set({ autoAdvanceOrders: value }),
      completeTour: () => set({ tourDone: true }),
      replayTour: () => set({ tourDone: false }),
      dismissNewsletter: () => set({ newsletterDismissed: true }),
      setMiniCartOpen: (open) => set({ miniCartOpen: open }),
      setPaletteOpen: (open) => set({ paletteOpen: open }),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setChatOpen: (open) => set({ chatOpen: open }),
      setFilterOpen: (open) => set({ filterOpen: open }),
    }),
    {
      name: STORAGE_KEYS.ui,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ ...settings }),
      partialize: (state) => ({
        currency: state.currency,
        autoAdvanceOrders: state.autoAdvanceOrders,
        tourDone: state.tourDone,
        newsletterDismissed: state.newsletterDismissed,
      }),
    }
  )
);
