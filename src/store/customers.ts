"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Customer } from "@/data/types";
import { seedCustomers } from "@/data/seed";
import { SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";

interface CustomersState {
  customers: Customer[];
  updateNotes: (id: string, notes: string) => void;
  addCustomer: (input: Omit<Customer, "id" | "createdAt" | "addresses"> & { addresses?: Customer["addresses"] }) => Customer;
  reset: () => void;
}

export const useCustomersStore = create<CustomersState>()(
  persist(
    (set, get) => ({
      customers: seedCustomers,
      updateNotes: (id, notes) => {
        set({
          customers: get().customers.map((customer) =>
            customer.id === id ? { ...customer, notes: notes || undefined } : customer
          ),
        });
      },
      addCustomer: (input) => {
        const customer: Customer = {
          id: `c${Date.now().toString(36)}`,
          name: input.name,
          email: input.email,
          phone: input.phone,
          addresses: input.addresses ?? [],
          createdAt: new Date().toISOString(),
          notes: input.notes,
        };
        set({ customers: [customer, ...get().customers] });
        return customer;
      },
      reset: () => set({ customers: seedCustomers }),
    }),
    {
      name: STORAGE_KEYS.customers,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: () => ({ customers: seedCustomers }),
      partialize: (state) => ({ customers: state.customers }),
    }
  )
);
