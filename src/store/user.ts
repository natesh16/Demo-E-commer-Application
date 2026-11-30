"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { NotificationPreferences, User } from "@/data/types";
import { seedUsers } from "@/data/seed";
import { hashDemoPassword, verifyDemoPassword } from "@/lib/crypto";
import { MAX_COMPARE, SEED_VERSION } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { useCartStore } from "@/store/cart";

interface CompareState {
  ids: string[];
  toggle: (productId: string) => { ok: boolean; error?: string; added?: boolean };
  remove: (productId: string) => void;
  clear: () => void;
}

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      ids: [],
      toggle: (productId) => {
        if (get().ids.includes(productId)) {
          set({ ids: get().ids.filter((id) => id !== productId) });
          return { ok: true, added: false };
        }
        if (get().ids.length >= MAX_COMPARE) {
          return { ok: false, error: `You can compare up to ${MAX_COMPARE} products.` };
        }
        set({ ids: [...get().ids, productId] });
        return { ok: true, added: true };
      },
      remove: (productId) => set({ ids: get().ids.filter((id) => id !== productId) }),
      clear: () => set({ ids: [] }),
    }),
    {
      name: STORAGE_KEYS.compare,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => ({ ids: Array.isArray((persisted as CompareState)?.ids) ? (persisted as CompareState).ids : [] }),
      partialize: (state) => ({ ids: state.ids }),
    }
  )
);

interface RecentState {
  ids: string[];
  add: (productId: string) => void;
  clear: () => void;
}

export const useRecentStore = create<RecentState>()(
  persist(
    (set, get) => ({
      ids: [],
      add: (productId) =>
        set({ ids: [productId, ...get().ids.filter((id) => id !== productId)].slice(0, 8) }),
      clear: () => set({ ids: [] }),
    }),
    {
      name: STORAGE_KEYS.recent,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => ({ ids: Array.isArray((persisted as RecentState)?.ids) ? (persisted as RecentState).ids : [] }),
      partialize: (state) => ({ ids: state.ids }),
    }
  )
);

interface AuthState {
  users: User[];
  user: User | null;
  login: (email: string, password: string) => { ok: boolean; error?: string; user?: User };
  register: (input: { name: string; email: string; password: string; phone: string }) => {
    ok: boolean;
    error?: string;
  };
  logout: () => void;
  updateProfile: (patch: Partial<Pick<User, "name" | "phone">>) => void;
  changePassword: (currentPassword: string, newPassword: string) => { ok: boolean; error?: string };
  updateNotifications: (prefs: NotificationPreferences) => void;
  setUserStatus: (userId: string, status: "active" | "suspended") => void;
}

const authInitial = { users: seedUsers, user: null as User | null };

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      ...authInitial,
      login: (email, password) => {
        const match = get().users.find(
          (candidate) => candidate.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (!match || !verifyDemoPassword(password, match.password)) {
          return { ok: false, error: "Email or password is incorrect. Try a demo account." };
        }
        if (match.status === "suspended") {
          return { ok: false, error: "This account has been suspended by an administrator." };
        }
        // Upgrade legacy plaintext password to hashed format on login
        const safeUser = match.password.startsWith("sv-hash-v1:")
          ? match
          : { ...match, password: hashDemoPassword(password) };
        set({
          user: safeUser,
          users: get().users.map((u) => (u.id === safeUser.id ? safeUser : u)),
        });
        useCartStore.getState().syncOnLogin(safeUser.email);
        return { ok: true, user: safeUser };
      },
      register: (input) => {
        const exists = get().users.some(
          (candidate) => candidate.email.toLowerCase() === input.email.trim().toLowerCase()
        );
        if (exists) return { ok: false, error: "An account with this email already exists." };
        const user: User = {
          id: `u-${Date.now().toString(36)}`,
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          password: hashDemoPassword(input.password),
          phone: input.phone,
          role: "customer",
          createdAt: new Date().toISOString(),
          notificationPreferences: { orderUpdates: true, promotions: true, restockAlerts: true },
          status: "active",
        };
        set({ users: [...get().users, user], user });
        useCartStore.getState().syncOnLogin(user.email);
        return { ok: true };
      },
      logout: () => {
        const current = get().user;
        if (current) useCartStore.getState().saveForUser(current.email);
        set({ user: null });
      },
      updateProfile: (patch) => {
        const current = get().user;
        if (!current) return;
        const updated = { ...current, ...patch };
        set({
          user: updated,
          users: get().users.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
        });
      },
      changePassword: (currentPassword, newPassword) => {
        const current = get().user;
        if (!current) return { ok: false, error: "You must be signed in." };
        if (!verifyDemoPassword(currentPassword, current.password)) {
          return { ok: false, error: "Current password is incorrect." };
        }
        const updated: User = { ...current, password: hashDemoPassword(newPassword) };
        set({
          user: updated,
          users: get().users.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
        });
        return { ok: true };
      },
      updateNotifications: (prefs) => {
        const current = get().user;
        if (!current) return;
        const updated: User = { ...current, notificationPreferences: prefs };
        set({
          user: updated,
          users: get().users.map((candidate) => (candidate.id === updated.id ? updated : candidate)),
        });
      },
      setUserStatus: (userId, status) => {
        const current = get().user;
        set({
          users: get().users.map((u) => (u.id === userId ? { ...u, status } : u)),
          user: current?.id === userId ? { ...current, status } : current,
        });
      },
    }),
    {
      name: STORAGE_KEYS.auth,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: SEED_VERSION,
      migrate: (persisted) => {
        const p = persisted as Partial<AuthState> | undefined;
        const users = Array.isArray(p?.users) && p.users.length > 0 ? p.users : seedUsers;
        return { users, user: p?.user ?? null };
      },
      partialize: (state) => ({ users: state.users, user: state.user }),
    }
  )
);
