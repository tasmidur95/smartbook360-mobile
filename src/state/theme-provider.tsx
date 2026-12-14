"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LocalKeyValueStore } from "@/core/util/storage";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "sb2.theme";
const THEME_COLOR: Record<ResolvedTheme, string> = { light: "#f5f6f8", dark: "#0f1722" };

const readSystem = (): ResolvedTheme =>
  typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const resolveMode = (mode: ThemeMode): ResolvedTheme => (mode === "system" ? readSystem() : mode);

/** Applies the active theme (light / dark / system) to <html> and mobile status-bar theme-color across every screen. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const saved = new LocalKeyValueStore().get(KEY);
    const initial: ThemeMode = saved === "light" || saved === "dark" || saved === "system" ? saved : "light";
    setModeState(initial);
    setResolved(resolveMode(initial));
  }, []);

  useEffect(() => {
    const apply = () => {
      const next = resolveMode(mode);
      setResolved(next);
      const root = document.documentElement;
      root.dataset.theme = next;
      root.style.colorScheme = next;
      let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
      }
      meta.content = THEME_COLOR[next];
    };
    apply();
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    new LocalKeyValueStore().set(KEY, next);
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({ mode, resolved, setMode }), [mode, resolved, setMode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const c = useContext(ThemeContext);
  if (!c) throw new Error("ThemeProvider is missing");
  return c;
}
