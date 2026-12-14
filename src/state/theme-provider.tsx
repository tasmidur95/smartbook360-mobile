"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LocalKeyValueStore } from "@/core/util/storage";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  palette: PaletteId;
  setPalette: (palette: PaletteId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "sb2.theme";
const PALETTE_KEY = "sb2.palette";
/** The colour themes. "ledger" is the original teal look and sets no attribute. */
export const PALETTES = [
  { id: "ledger", swatch: ["#007563", "#e3f1ee"] },
  { id: "botanical", swatch: ["#2f5d62", "#5e8c61"] },
  { id: "oxford", swatch: ["#14213d", "#fca311"] },
  { id: "jade", swatch: ["#258640", "#b7ebc6"] },
] as const;
export type PaletteId = (typeof PALETTES)[number]["id"];
const isPalette = (v: string | null): v is PaletteId => PALETTES.some((p) => p.id === v);
const THEME_COLOR: Record<PaletteId, Record<ResolvedTheme, string>> = {
  ledger: { light: "#f5f6f8", dark: "#0f1722" },
  botanical: { light: "#e8efe9", dark: "#0f1722" },
  oxford: { light: "#f6f6f7", dark: "#0f1722" },
  jade: { light: "#f5f8f6", dark: "#0f1722" },
};

const readSystem = (): ResolvedTheme =>
  typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const resolveMode = (mode: ThemeMode): ResolvedTheme => (mode === "system" ? readSystem() : mode);

/** Applies the active theme (light / dark / system) to <html> and mobile status-bar theme-color across every screen. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // Auto (follow the phone) until the user picks light or dark.
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [palette, setPaletteState] = useState<PaletteId>("ledger");
  const [resolved, setResolved] = useState<ResolvedTheme>("light");

  useEffect(() => {
    const saved = new LocalKeyValueStore().get(KEY);
    const initial: ThemeMode = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    const savedPalette = new LocalKeyValueStore().get(PALETTE_KEY);
    if (isPalette(savedPalette)) setPaletteState(savedPalette);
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
      if (palette === "ledger") delete root.dataset.palette;
      else root.dataset.palette = palette;
      let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
      }
      meta.content = THEME_COLOR[palette][next];
    };
    apply();
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [mode, palette]);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    new LocalKeyValueStore().set(KEY, next);
  }, []);

  const setPalette = useCallback((next: PaletteId) => {
    setPaletteState(next);
    new LocalKeyValueStore().set(PALETTE_KEY, next);
  }, []);

  const value = useMemo<ThemeContextValue>(() => ({ mode, resolved, setMode, palette, setPalette }), [mode, resolved, setMode, palette, setPalette]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const c = useContext(ThemeContext);
  if (!c) throw new Error("ThemeProvider is missing");
  return c;
}
