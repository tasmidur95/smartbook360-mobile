"use client";

import { useSyncExternalStore } from "react";

/** The browser's "add to home screen" offer (Chrome, Edge and Android fire it; Safari never does). */
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * How this device can install the app: "prompt" while the browser offers installation, "ios" on iPhone/iPad Safari (no prompt exists:
 * the user adds it from the Share menu), "none" when already installed or not installable.
 */
export type InstallState = "prompt" | "ios" | "none";

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Starts listening for the browser's install offer. Call once from the root, in an effect; returns the cleanup. */
export function listenForInstallOffer(): () => void {
  const onPrompt = (event: Event) => {
    event.preventDefault();
    deferred = event as InstallEvent;
    emit();
  };
  const onInstalled = () => {
    deferred = null;
    emit();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

function readInstallState(): InstallState {
  if (deferred) return "prompt";
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  if (standalone) return "none";
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "none";
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readInstallState,
    () => "none",
  );
}

/** Shows the browser's install dialog. Resolves true when the user accepted. */
export async function runInstall(): Promise<boolean> {
  if (!deferred) return false;
  const offer = deferred;
  await offer.prompt();
  const { outcome } = await offer.userChoice;
  deferred = null;
  emit();
  return outcome === "accepted";
}

const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;

/** Running as an installed app (the Install button is not needed then). */
export function useIsInstalled(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    isStandalone,
    () => false,
  );
}

/** Asks the install popup to open (the popup listens for this; it ignores the weekly snooze). */
export const OPEN_INSTALL_EVENT = "sb2:open-install";
export const openInstallPopup = () => window.dispatchEvent(new Event(OPEN_INSTALL_EVENT));
