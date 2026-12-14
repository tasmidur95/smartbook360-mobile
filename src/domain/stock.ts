import type { Product, StockState } from "./types";

export function stockState(p: Product): StockState {
  if (p.stock === null) return "in";
  if (p.stock <= 0) return "out";
  return p.low ? "low" : "in";
}

export function countByState(products: Product[]): Record<StockState | "all", number> {
  const counts = { all: products.length, in: 0, low: 0, out: 0 };
  for (const p of products) counts[stockState(p)]++;
  return counts;
}

export function matchesSearch(p: Product, term: string): boolean {
  const q = term.trim().toLowerCase();
  return !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || (p.barcode ?? "").toLowerCase().includes(q);
}

export function categoriesOf(products: Product[]): string[] {
  return [...new Set(products.map((p) => p.category))].sort();
}

/** Adds or updates products by id, keeping what is already known (for search results that arrive later). */
export function mergeProducts(current: Product[], incoming: Product[]): Product[] {
  const byId = new Map(current.map((p) => [p.id, p]));
  for (const p of incoming) byId.set(p.id, { ...byId.get(p.id), ...p });
  return [...byId.values()];
}

/** An exact barcode or SKU match, else the only search hit. */
export function matchCode(products: Product[], code: string): Product | null {
  const c = code.trim().toLowerCase();
  if (!c) return null;
  return products.find((p) => (p.barcode ?? "").toLowerCase() === c || p.sku.toLowerCase() === c) ?? (products.length === 1 ? products[0] : null);
}
