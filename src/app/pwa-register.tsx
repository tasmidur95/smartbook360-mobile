"use client";

import { useEffect } from "react";
import { BASE_PATH, withBase } from "@/core/config/base-path";
import { listenForInstallOffer } from "@/state/pwa-install";

/** Registers the service worker (production only, so development hot reload is never cached) and catches the install offer. */
export function PwaRegister() {
  useEffect(() => {
    const stop = listenForInstallOffer();
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register(withBase("/sw.js"), { scope: BASE_PATH || "/" }).catch(() => undefined);
    return stop;
  }, []);
  return null;
}
