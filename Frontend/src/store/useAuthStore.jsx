import { create } from "zustand";
import { persist } from "zustand/middleware";

const LEGACY_STORAGE_KEY = "mana-shop-user";

// Sessions saved by the previous version had no token (the server trusted a
// user id header). They can't be used anymore, so drop them.
if (typeof window !== "undefined") {
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
}

// Client-side session state only. Server data (orders, products, ...) lives in
// React Query, never here.
export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      token: null,
      sessionExpired: false,

      setSession: ({ user, token }) => set({ user, token, sessionExpired: false }),
      updateUser: (user) => set({ user }),
      logout: () => set({ user: null, token: null, sessionExpired: false }),
      expireSession: () => set({ user: null, token: null, sessionExpired: true }),
      acknowledgeSessionExpired: () => set({ sessionExpired: false }),
    }),
    {
      name: "fira-session",
      partialize: ({ user, token }) => ({ user, token }),
    }
  )
);

export const selectUser = (state) => state.user;
export const selectIsAdmin = (state) => state.user?.role === "admin";
export const selectIsCustomer = (state) => state.user?.role === "customer";
