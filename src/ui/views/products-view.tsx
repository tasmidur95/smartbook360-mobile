"use client";

import { useMemo, useState } from "react";
import { Permission } from "@/core/auth/session";
import { countByState, matchesSearch, stockState } from "@/domain/stock";
import { localDigits } from "@/core/util/digits";
import { formatMoney, monogram } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav, type StockFilter } from "@/state/nav-provider";
import { useRemoteSearch } from "@/state/use-remote-search";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { Empty, Tile } from "../common/primitives";

const FILTERS: [StockFilter, string][] = [["all", "fAll"], ["low", "fLow"], ["in", "fIn"], ["out", "fOut"]];

export function ProductsView() {
  const { t } = useI18n();
  const { products } = useShop();
  const { stockFilter, setStockFilter } = useNav();
  const layers = useLayers();
  const { can } = useSession();
  const [term, setTerm] = useState("");
  useRemoteSearch(term);

  const counts = useMemo(() => countByState(products), [products]);
  const visible = useMemo(() => products.filter((p) => matchesSearch(p, term) && (stockFilter === "all" || stockState(p) === stockFilter)).slice(0, 150), [products, term, stockFilter]);

  return (
    <>
      <div className="topbar">
        <h1>{t("products")}</h1>
      </div>
      <div className="pad stack">
        <section className="hm-card">
          <div className="hm-grid">
            <div className="hm-snap"><span>{t("fAll")}</span><strong>{localDigits(counts.all)}</strong></div>
            <div className="hm-snap"><span>{t("fIn")}</span><strong>{localDigits(counts.in)}</strong></div>
            <button className="hm-snap" onClick={() => setStockFilter("low")}><span>{t("lowStock")}</span><strong>{localDigits(counts.low)}</strong></button>
            <button className="hm-snap rose" onClick={() => setStockFilter("out")}><span>{t("outStock")}</span><strong>{localDigits(counts.out)}</strong></button>
          </div>
          {can(Permission.InventoryAdjust) && <span className="muted" style={{ fontSize: 12 }}>{t("hAdjSub")} · {t("hTapHint")}</span>}
        </section>
        <div className="search">
          <Icon name="search" />
          <input className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t("search")} autoComplete="off" />
          <button className="sbtn" onClick={() => layers.open("p-scan", "restock")} aria-label="Scan">
            <Icon name="scan" />
          </button>
        </div>
        <div className="chips">
          {FILTERS.map(([k, label]) => (
            <button key={k} className={`chip ${stockFilter === k ? "on" : ""}`} onClick={() => setStockFilter(k)}>
              {t(label)}
              <b>{localDigits(counts[k])}</b>
            </button>
          ))}
        </div>
        <div className="card list">
          {visible.map((p) => {
            const state = stockState(p);
            return (
              <button key={p.id} className="press" onClick={() => (can(Permission.InventoryAdjust) ? layers.open("s-adjust", { productId: p.id }) : layers.toast(t("needPerm")))}>
                <Tile>{monogram(p.brand)}</Tile>
                <span className="grow">
                  <span className="t" style={{ display: "block" }}>{p.name}</span>
                  <span className="s" style={{ display: "block" }}>{p.sku} · {p.brand}</span>
                </span>
                <span style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-end" }}>
                  <b className="amt">{formatMoney(p.price)}</b>
                  {state === "out" ? <span className="pill rose">{t("outStock")}</span> : state === "low" ? <span className="pill amber">{localDigits(p.stock ?? 0)} · {t("lowStock")}</span> : p.stock !== null ? <span className="pill green">{localDigits(p.stock)} {t("pcs")}</span> : null}
                </span>
              </button>
            );
          })}
          {visible.length === 0 && <Empty icon="box" title={t("noProducts")} hint={t("tryOther")} />}
        </div>
      </div>
    </>
  );
}
