"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  toggleTheme: () => {},
  setTheme: () => {},
});

const STORAGE_KEY = "sobat-quran-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Initialize with server-side default, hydrate on client
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    // Only execute on client side - this check is critical
    if (typeof window === "undefined") return;

    // Defer the state update outside the effect body (same pattern used by the
    // PWA card) so hydration isn't interrupted by a synchronous re-render.
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY) as Theme | null;
        const prefersDark =
          window.matchMedia("(prefers-color-scheme: dark)").matches;
        const initial: Theme =
          saved === "dark" || saved === "light"
            ? saved
            : prefersDark
              ? "dark"
              : "light";

        setThemeState(initial);
        document.documentElement.classList.toggle("dark", initial === "dark");
      } catch {
        // Fallback if localStorage unavailable
        setThemeState("light");
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const setTheme = (next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.classList.toggle("dark", next === "dark");
    } catch {
      // Ignore localStorage errors during runtime
    }
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <React.Suspense fallback={null}>
      <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
        {children}
      </ThemeContext.Provider>
    </React.Suspense>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}