"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createServices, type Services } from "@/container";
import { LocalKeyValueStore, type KeyValueStore } from "@/core/util/storage";

interface Runtime {
  services: Services;
  storage: KeyValueStore;
}

const RuntimeContext = createContext<Runtime | null>(null);

/** Builds the services once and hands them to the tree; components ask for interfaces here instead of constructing anything. */
export function ServicesProvider({ children, onSessionLost, networkMessage }: { children: ReactNode; onSessionLost: () => void; networkMessage: () => string }) {
  const [runtime] = useState<Runtime>(() => ({ services: createServices({ onSessionLost, networkMessage }), storage: new LocalKeyValueStore() }));
  return <RuntimeContext.Provider value={runtime}>{children}</RuntimeContext.Provider>;
}

function useRuntime(): Runtime {
  const r = useContext(RuntimeContext);
  if (!r) throw new Error("ServicesProvider is missing");
  return r;
}

export const useServices = (): Services => useRuntime().services;
export const useStorage = (): KeyValueStore => useRuntime().storage;
