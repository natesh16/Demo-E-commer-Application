"use client";

import { create } from "zustand";
import type { ToastMessage } from "@/data/types";
import { uid } from "@/lib/utils";

interface ToastState {
  toasts: ToastMessage[];
  push: (toast: Omit<ToastMessage, "id">) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (toast) => {
    const id = uid("toast");
    set({ toasts: [...get().toasts, { ...toast, id }].slice(-4) });
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        set({ toasts: get().toasts.filter((candidate) => candidate.id !== id) });
      }, toast.action ? 7000 : 4500);
    }
    return id;
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((toast) => toast.id !== id) }),
  clear: () => set({ toasts: [] }),
}));

/** Convenience helper usable from any client component or store action. */
export function toast(input: Omit<ToastMessage, "id">) {
  return useToastStore.getState().push(input);
}
