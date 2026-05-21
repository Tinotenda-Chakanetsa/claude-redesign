import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemePreference = "light" | "dark" | "system";

interface ThemeState {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  toggle: () => void;
}

/** Resolve a preference to a concrete light/dark value. */
export function resolveTheme(pref: ThemePreference): "light" | "dark" {
  if (pref === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return pref;
}

/** Apply the resolved theme to <html> by toggling the `dark` class. */
export function applyTheme(pref: ThemePreference): void {
  const resolved = resolveTheme(pref);
  document.documentElement.classList.toggle("dark", resolved === "dark");
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      preference: "system",
      setPreference: (preference) => {
        set({ preference });
        applyTheme(preference);
      },
      toggle: () => {
        const next = resolveTheme(get().preference) === "dark" ? "light" : "dark";
        set({ preference: next });
        applyTheme(next);
      },
    }),
    { name: "bunchly.theme" },
  ),
);
