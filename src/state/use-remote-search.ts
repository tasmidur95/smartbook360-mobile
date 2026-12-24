"use client";

import { useEffect, useRef } from "react";
import { toEnglishDigits } from "@/core/util/digits";
import { useServices } from "./services-context";
import { useShop } from "./shop-provider";

/**
 * The shop's catalog can be bigger than what was loaded up front, so typing asks the server too and folds the hits into the list.
 * `items` searches the plain item lookup (it has purchase prices, which the purchase picker wants).
 */
export function useRemoteSearch(term: string, kind: "catalog" | "items" = "catalog") {
  const { catalog } = useServices();
  const { mergeProducts, products } = useShop();
  const known = useRef(products);
  known.current = products;

  useEffect(() => {
    const q = toEnglishDigits(term.trim());
    if (q.length < 2) return;
    let live = true;
    const id = setTimeout(async () => {
      try {
        const hits = await (kind === "items" ? catalog.searchItems(q) : catalog.search(q));
        if (!live) return;
        // Item-lookup hits have no stock figures: keep what is already known and only take the cost.
        mergeProducts(kind === "items" ? hits.map((h) => { const k = known.current.find((p) => p.id === h.id); return k ? { ...k, cost: h.cost || k.cost } : h; }) : hits);
      } catch {
        // Local results stay; the next keystroke retries.
      }
    }, 300);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [term, kind, catalog, mergeProducts]);
}
