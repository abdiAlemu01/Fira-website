// useThemeStore.jsx
import { create } from "zustand";
import { persist } from "zustand/middleware";

const LEGACY_THEME_KEY = "preferred-theme";

const legacyTheme =
  typeof window !== "undefined" ? window.localStorage.getItem(LEGACY_THEME_KEY) : null;

export const useThemeStore = create(
  persist(
    (set) => ({
      theme: legacyTheme || "forest",
      setTheme: (theme) => set({ theme }),
    }),
    { name: "fira-theme" }
  )
);
