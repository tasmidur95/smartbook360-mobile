"use client";

import { useI18n } from "./i18n-provider";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type LayerId =
  | "p-cart" | "p-receipt" | "p-dues" | "p-report" | "p-close" | "p-scan" | "p-doc" | "p-po" | "p-sup" | "p-sched"
  | "s-pick" | "s-checkout" | "s-adjust" | "s-collect" | "s-cust" | "s-exp" | "s-src" | "s-num";

interface Entry {
  id: LayerId;
  payload?: unknown;
}

interface Layers {
  stack: readonly Entry[];
  isOpen: (id: LayerId) => boolean;
  /** Stacking order: what was opened last is on top, whatever the order in the page. Kept while the layer slides out. */
  zIndex: (id: LayerId) => number;
  /** The payload the layer was last opened with (kept while it slides out). */
  payload: <T>(id: LayerId) => T | undefined;
  open: (id: LayerId, payload?: unknown) => void;
  back: () => void;
  /** Closes the top `n` layers, then runs `then` once the browser history has moved. */
  unwind: (n: number, then?: () => void) => void;
  toast: (message: string) => void;
  toastMessage: string;
  toastVisible: boolean;
}

/** Above the views and the navigation, below the toast and the sign-in screens. */
const BASE_Z = 20;

const LayersContext = createContext<Layers | null>(null);

/**
 * Pages and sheets stack on the browser history, so the phone's Back button closes the top one instead of leaving the app.
 */
export function LayersProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [stack, setStack] = useState<Entry[]>([]);
  const stackRef = useRef<Entry[]>([]);
  const payloads = useRef(new Map<LayerId, unknown>());
  const depths = useRef(new Map<LayerId, number>());
  const pending = useRef<{ then?: () => void } | null>(null);
  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commit = useCallback((next: Entry[]) => {
    stackRef.current = next;
    setStack(next);
  }, []);

  const exitHint = useRef("");
  exitHint.current = t("exitAgain");
  const toastRef = useRef<(m: string) => void>(() => undefined);

  useEffect(() => {
    history.replaceState({ ...history.state, l: "base" }, "");
    // Installed app: the first entry is a guard, so Back on the home screen asks "press again to exit" instead of closing at once.
    const installed = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    if (installed) history.pushState({ ...history.state, l: "home" }, "");
    let armed: ReturnType<typeof setTimeout> | null = null;
    const onPop = () => {
      if (installed && !pending.current && !stackRef.current.length && history.state?.l === "base") {
        if (armed) {
          clearTimeout(armed);
          history.back();
          return;
        }
        toastRef.current(exitHint.current);
        armed = setTimeout(() => (armed = null), 2000);
        history.go(1);
        return;
      }
      if (pending.current) {
        const { then } = pending.current;
        pending.current = null;
        then?.();
        return;
      }
      if (stackRef.current.length) commit(stackRef.current.slice(0, -1));
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [commit]);

  const open = useCallback(
    (id: LayerId, payload?: unknown) => {
      payloads.current.set(id, payload);
      depths.current.set(id, stackRef.current.length);
      // Keep the router's own history state: without it Next.js treats Back as a foreign page and reloads.
      history.pushState({ ...history.state, l: id }, "");
      commit([...stackRef.current, { id, payload }]);
    },
    [commit],
  );

  const back = useCallback(() => {
    if (stackRef.current.length) history.back();
  }, []);

  const unwind = useCallback(
    (n: number, then?: () => void) => {
      const count = Math.min(n, stackRef.current.length);
      if (count <= 0) return void then?.();
      pending.current = { then };
      commit(stackRef.current.slice(0, -count));
      history.go(-count);
    },
    [commit],
  );

  const toast = useCallback((message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastVisible(false), 2600);
  }, []);

  toastRef.current = toast;

  const value = useMemo<Layers>(
    () => ({ stack, isOpen: (id) => stack.some((e) => e.id === id), zIndex: (id) => BASE_Z + (depths.current.get(id) ?? 0), payload: <T,>(id: LayerId) => payloads.current.get(id) as T | undefined, open, back, unwind, toast, toastMessage, toastVisible }),
    [stack, open, back, unwind, toast, toastMessage, toastVisible],
  );
  return <LayersContext.Provider value={value}>{children}</LayersContext.Provider>;
}

export function useLayers(): Layers {
  const c = useContext(LayersContext);
  if (!c) throw new Error("LayersProvider is missing");
  return c;
}
