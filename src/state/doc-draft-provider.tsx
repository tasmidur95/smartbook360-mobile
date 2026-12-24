"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { freshKeysIfChanged, newDraft, type DocDraft, type DocMode } from "@/domain/documents";
import type { PaymentMethod } from "@/domain/types";

interface DocDraftContext {
  draft: DocDraft | null;
  start: (mode: DocMode, defaultMethod: PaymentMethod | undefined, init?: Partial<DocDraft>) => void;
  update: (change: (d: DocDraft) => DocDraft) => void;
}

const Ctx = createContext<DocDraftContext | null>(null);

/** The purchase / order / return being built. Shared by its page and the sheets that add to it (items, source, party). */
export function DocDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<DocDraft | null>(null);
  const start = useCallback((mode: DocMode, method: PaymentMethod | undefined, init?: Partial<DocDraft>) => setDraft(newDraft(mode, method, init)), []);
  const update = useCallback((change: (d: DocDraft) => DocDraft) => setDraft((d) => (d ? freshKeysIfChanged(d, change(d)) : d)), []);
  const value = useMemo(() => ({ draft, start, update }), [draft, start, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDocDraft(): DocDraftContext {
  const c = useContext(Ctx);
  if (!c) throw new Error("DocDraftProvider is missing");
  return c;
}
