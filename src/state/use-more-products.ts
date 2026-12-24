"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { toEnglishDigits } from "@/core/util/digits";
import { matchesSearch } from "@/domain/stock";
import type { Product } from "@/domain/types";
import { useLayers } from "./layers-provider";
import { useServices } from "./services-context";
import { useShop } from "./shop-provider";

const STEP = 30;

/** The products matching `term` (and in `category`, when given), a step at a time: first those already on the phone, then the rest from the server. */
export function useMoreProducts(term: string, category: string | null, active: boolean) {
  const { catalog } = useServices();
  const { products, mergeProducts } = useShop();
  const { toast } = useLayers();
  const q = toEnglishDigits(term.trim());
  const matches = (p: Product) => (!category || p.category === category) && matchesSearch(p, term);
  const start = { q, category, active, limit: STEP, page: 1, done: false };
  const [state, setState] = useState(start);
  const [loading, setLoading] = useState(false);
  // A new search (or opening again) starts from the top.
  const now = state.q === q && state.category === category && state.active === active ? state : start;
  useEffect(() => {
    setState((s) => (s.q === q && s.category === category && s.active === active ? s : { q, category, active, limit: STEP, page: 1, done: false }));
  }, [q, category, active]);

  const matched = products.filter(matches);
  const serverHasMore = catalog.isPartial && !now.done;
  const update = (patch: Partial<typeof start>) => setState((s) => (s.q === q && s.category === category && s.active === active ? { ...s, ...patch } : s));

  const loadMore = async () => {
    if (loading) return;
    const limit = now.limit + STEP;
    if (matched.length > now.limit || !serverHasMore) return update({ limit });
    setLoading(true);
    try {
      const known = new Set(products.map((p) => p.id));
      const found: Product[] = [];
      let page = now.page;
      let more = true;
      // Pages can hold only products that are here already; go on until there is something new to show.
      while (more && !found.some(matches)) {
        const result = await catalog.more(q, page++);
        more = result.hasMore;
        found.push(...result.items.filter((p) => !known.has(p.id)));
      }
      mergeProducts(found);
      update({ limit, page, done: !more });
    } catch (e) {
      toast(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return { visible: matched.slice(0, now.limit), hasMore: matched.length > now.limit || serverHasMore, loading, loadMore };
}
