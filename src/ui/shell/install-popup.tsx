"use client";

import { useCallback, useEffect, useState } from "react";
import { withBase } from "@/core/config/base-path";
import { LocalKeyValueStore } from "@/core/util/storage";
import { useI18n } from "@/state/i18n-provider";
import { OPEN_INSTALL_EVENT, runInstall, useInstallState } from "@/state/pwa-install";
import { Icon } from "../common/icon";

const SNOOZE_KEY = "smart360.installSnoozedUntil";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const SHOW_AFTER_MS = 2500;
const store = new LocalKeyValueStore();

const snoozed = () => Number(store.get(SNOOZE_KEY) ?? 0) > Date.now();
const snooze = () => store.set(SNOOZE_KEY, String(Date.now() + SNOOZE_MS));

/**
 * Offers to install the app a moment after it opens in a browser tab: the real install dialog on Android/Chrome/Edge, Share-menu steps
 * on iPhone/iPad. Never shown once installed, and "Not now" (or closing it) snoozes it for a week. Same behaviour as /mobile.
 */
export function InstallPopup() {
  const { t } = useI18n();
  const state = useInstallState();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state === "none") {
      const hide = setTimeout(() => setOpen(false), 0);
      return () => clearTimeout(hide);
    }
    if (snoozed()) return;
    const show = setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => clearTimeout(show);
  }, [state]);

  // The "Install app" button in More opens the popup on demand.
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_INSTALL_EVENT, show);
    return () => window.removeEventListener(OPEN_INSTALL_EVENT, show);
  }, []);

  // Opened from the web app's "Install app" button (?install=1): show the offer straight away, whatever the snooze says.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("install") !== "1") return;
    url.searchParams.delete("install");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const show = setTimeout(() => setOpen(true), 0);
    return () => clearTimeout(show);
  }, []);

  const dismiss = useCallback(() => {
    snooze();
    setOpen(false);
  }, []);

  const install = async () => {
    setBusy(true);
    const accepted = await runInstall();
    setBusy(false);
    if (accepted) setOpen(false);
    else dismiss();
  };

  const shown = open && state !== "none";
  const steps: [string, string][] = [["iosshare", "pwaIosStep1"], ["plussq", "pwaIosStep2"], ["openin", "pwaIosStep3"]];

  return (
    <div className={`wrap ${shown ? "on" : ""}`} onClick={(e) => e.target === e.currentTarget && dismiss()} aria-hidden={!shown} style={{ zIndex: 80 }}>
      <div className="sheet gap" role="dialog" aria-label={t("pwaInstallTitle")}>
        <div className="grab" />
        <div className="hd">
          <div><h3>{t("pwaInstallTitle")}</h3></div>
          <button className="ibtn" onClick={dismiss} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, textAlign: "center", paddingBottom: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/icon-192.png")} alt="" width={72} height={72} style={{ borderRadius: 16, boxShadow: "0 6px 16px rgba(0,0,0,.15)" }} />
          <p className="muted" style={{ maxWidth: 320, fontSize: 14 }}>{t("pwaInstallBody")}</p>
          {state === "ios" ? (
            <ol style={{ width: "100%", maxWidth: 320, display: "grid", gap: 8, textAlign: "left", fontSize: 14, listStyle: "none" }}>
              {steps.map(([icon, key]) => (
                <li key={key} style={{ display: "flex", alignItems: "center", gap: 12, borderRadius: 12, background: "var(--tile)", padding: 12 }}>
                  <Icon name={icon} />
                  {t(key)}
                </li>
              ))}
            </ol>
          ) : (
            <button className={`btn primary block ${busy ? "busy" : ""}`} style={{ maxWidth: 320 }} onClick={() => void install()}>
              <Icon name="download" />
              <span>{t("pwaInstall")}</span>
            </button>
          )}
          <button className="muted" style={{ minHeight: 44, padding: "0 16px", fontSize: 14, fontWeight: 500 }} onClick={dismiss}>{t("pwaNotNow")}</button>
        </div>
      </div>
    </div>
  );
}
