"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/core/auth/session";
import { errorMessage } from "@/core/http/api-error";
import { toEnglishDigits } from "@/core/util/digits";
import { matchCode, stockState } from "@/domain/stock";
import type { Product } from "@/domain/types";
import { useCart } from "@/state/cart-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useServices } from "@/state/services-context";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { BackButton, Page } from "../common/layers";
import { useBarcodeScanner } from "../common/use-barcode-scanner";

type Mode = "sell" | "restock";

/** Scan (or type) a barcode: sell it, or open stock-in for it. */
export function ScanPage() {
  const { t } = useI18n();
  const { catalog } = useServices();
  const shop = useShop();
  const cart = useCart();
  const layers = useLayers();
  const { can } = useSession();
  const { go } = useNav();
  const open = layers.isOpen("p-scan");
  const initial = (layers.payload<Mode>("p-scan") ?? "sell") as Mode;
  const [mode, setMode] = useState<Mode>("sell");
  const [code, setCode] = useState("");

  useEffect(() => {
    if (open) {
      setMode(initial);
      setCode("");
    }
  }, [open, initial]);

  const find = async (value: string): Promise<Product | null> => {
    const local = matchCode(shop.products, value);
    if (local && (local.barcode === value || local.sku.toLowerCase() === value.toLowerCase())) return local;
    const hits = await catalog.search(value);
    shop.mergeProducts(hits);
    return matchCode(hits, value);
  };

  const handle = async (value: string) => {
    const text = toEnglishDigits(value.trim());
    if (!text) return;
    try {
      const product = await find(text);
      if (!product) {
        layers.toast(t("scanNone"));
        scanner.resume();
        return;
      }
      layers.unwind(1, () => {
        if (mode === "sell") {
          go("sell");
          if (!can(Permission.SalesCreate)) return layers.toast(t("needPerm"));
          if (stockState(product) === "out") return layers.toast(t("tOut"));
          const limit = cart.change(product, 1);
          layers.toast(limit === undefined ? `${t("tAdded")} · ${product.name}` : t("tMax", { n: limit }));
        } else {
          go("prod");
          if (!can(Permission.InventoryAdjust)) return layers.toast(t("needPerm"));
          layers.open("s-adjust", { productId: product.id, mode: "in" });
        }
      });
    } catch (e) {
      layers.toast(errorMessage(e));
      scanner.resume();
    }
  };

  const scanner = useBarcodeScanner(open, handle);

  return (
    <Page
      id="p-scan"
      dark
      title={t(mode === "sell" ? "scanTitleSell" : "scanTitleRestock")}
      left={<BackButton icon="x" onClick={layers.back} />}
    >
      <div className="vf">
        <div className="frame">
          {scanner.supported && <video ref={scanner.video} playsInline muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", borderRadius: 24 }} />}
          <i /><i /><i /><i />
          <div className="laser" />
        </div>
        <p>{scanner.supported ? t("pointCam") : t("scanNoCam")}</p>
      </div>
      <div className="scan-foot stack">
        <div className="seg" style={{ gridTemplateColumns: "1fr 1fr" }}>
          <button className={mode === "sell" ? "on" : ""} onClick={() => setMode("sell")}>{t("scanSell")}</button>
          <button className={mode === "restock" ? "on" : ""} onClick={() => setMode("restock")}>{t("scanRestock")}</button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <input className="input" value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && void handle(code)} placeholder={t("scanCode")} autoComplete="off" style={{ background: "#1c2638", borderColor: "#27344b", color: "#fff" }} />
          <button className="btn primary" onClick={() => void handle(code)}><Icon name="search" className="sm" />{t("scanGo")}</button>
        </div>
      </div>
    </Page>
  );
}
