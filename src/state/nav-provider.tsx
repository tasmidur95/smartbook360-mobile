"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type Tab = "home" | "sell" | "prod" | "more";
export type StockFilter = "all" | "low" | "in" | "out";

interface Nav {
  tab: Tab;
  go: (tab: Tab) => void;
  stockFilter: StockFilter;
  setStockFilter: (f: StockFilter) => void;
  /** Opens Products already filtered (from the "needs attention" list). */
  goStock: (f: StockFilter) => void;
}

const NavContext = createContext<Nav | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<Tab>("home");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const value = useMemo<Nav>(() => ({ tab, go: setTab, stockFilter, setStockFilter, goStock: (f) => (setStockFilter(f), setTab("prod")) }), [tab, stockFilter]);
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): Nav {
  const c = useContext(NavContext);
  if (!c) throw new Error("NavProvider is missing");
  return c;
}
