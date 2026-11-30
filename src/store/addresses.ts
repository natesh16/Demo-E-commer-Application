"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Address } from "@/data/types";
import { seedCustomers } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { uid } from "@/lib/utils";

interface AddressBookState {
  byUser: Record<string, Address[]>;
  add: (email: string, input: Omit<Address, "id">) => Address;
  update: (email: string, id: string, patch: Partial<Address>) => void;
  remove: (email: string, id: string) => void;
  setDefault: (email: string, id: string) => void;
  reset: () => void;
}

const initialByUser: Record<string, Address[]> = {
  "aarav@example.com": seedCustomers[0]?.addresses ?? [],
};

function normaliseDefault(addresses: Address[], id: string): Address[] {
  return addresses.map((address) => ({ ...address, isDefault: address.id === id }));
}

export const useAddressStore = create<AddressBookState>()(
  persist(
    (set, get) => ({
      byUser: initialByUser,
      add: (email, input) => {
        const list = get().byUser[email] ?? [];
        const address: Address = { ...input, id: uid("addr") };
        const next =
          address.isDefault || list.length === 0
            ? [...normaliseDefault(list, address.id), { ...address, isDefault: true }]
            : [...list, { ...address, isDefault: false }];
        set({ byUser: { ...get().byUser, [email]: next } });
        return address;
      },
      update: (email, id, patch) => {
        const list = get().byUser[email] ?? [];
        let next = list.map((address) => (address.id === id ? { ...address, ...patch } : address));
        if (patch.isDefault) next = normaliseDefault(next, id);
        set({ byUser: { ...get().byUser, [email]: next } });
      },
      remove: (email, id) => {
        const list = get().byUser[email] ?? [];
        const wasDefault = list.find((address) => address.id === id)?.isDefault;
        let next = list.filter((address) => address.id !== id);
        if (wasDefault && next.length > 0) next = normaliseDefault(next, next[0].id);
        set({ byUser: { ...get().byUser, [email]: next } });
      },
      setDefault: (email, id) => {
        set({ byUser: { ...get().byUser, [email]: normaliseDefault(get().byUser[email] ?? [], id) } });
      },
      reset: () => set({ byUser: initialByUser }),
    }),
    {
      name: STORAGE_KEYS.addresses,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ byUser: initialByUser }),
      partialize: (state) => ({ byUser: state.byUser }),
    }
  )
);
