"use client";

import { useMemo, useState } from "react";
import { Permission } from "@/core/auth/session";
import { categoriesOf, matchesSearch, stockState } from "@/domain/stock";
import { isWalkIn, type Product } from "@/domain/types";
import { localDigits } from "@/core/util/digits";
import { formatMoney, monogram } from "@/core/util/money";
import { messages } from "@/i18n/messages";
import { useCart } from "@/state/cart-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useRemoteSearch } from "@/state/use-remote-search";
import type { PartyPickerPayload } from "@/state/party-picker";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { Empty, Stepper, Tile } from "../common/primitives";
import { useVoiceSearch } from "../common/use-voice-search";


export function SellView() {
  const { t } = useI18n();
  const { products } = useShop();
  const cart = useCart();
  const layers = useLayers();
  const { can } = useSession();
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("all");
  useRemoteSearch(term);
  const voice = useVoiceSearch(setTerm);

  const categories = useMemo(() => ["all", ...categoriesOf(products)], [products]);
  const matched = useMemo(() => products.filter((p) => (category === "all" || p.category === category) && matchesSearch(p, term)), [products, category, term]);
  const visible = matched.slice(0, 120);
  const label = (c: string) => (c === "all" ? t("all") : messages.en[`cat_${c}`] ? t(`cat_${c}`) : c);

  const add = (p: Product, delta: number) => {
    if (!can(Permission.SalesCreate)) return layers.toast(t("needPerm"));
    const limit = cart.change(p, delta);
    if (limit !== undefined) layers.toast(t("tMax", { n: limit }));
  };
  const customer = cart.cart.customer;

  return (
    <>
      <div className="topbar">
        <h1>{t("newSale")}</h1>
        <button className="chip" onClick={() => layers.open("s-cust", { kind: "customer", allowWalkIn: true, selectedId: customer.id, onPick: (p) => cart.setCustomer(p) } satisfies PartyPickerPayload)}>
          <Icon name="user" className="sm" />
          <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis" }}>{isWalkIn(customer) ? t("walkIn") : customer.name}</span>
        </button>
      </div>
      <div className="pad stack" style={{ paddingBottom: 96 }}>
        <div className="card sellbar">
          <div className="search">
            <Icon name="search" />
            <input className="input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={t("search")} autoComplete="off" />
            <button className="sbtn" onClick={voice} aria-label="Voice">
              <Icon name="mic" />
            </button>
          </div>
          <div className="chips">
            {categories.map((c) => (
              <button key={c} className={`chip ${category === c ? "on" : ""}`} onClick={() => setCategory(c)}>
                {label(c)}
              </button>
            ))}
          </div>
        </div>
        <div className="cap-h">
          <span>{category === "all" ? t("products") : label(category)}</span>
          <b>{localDigits(matched.length)} {t("items")}</b>
        </div>
        <div className="pgrid">
          {visible.map((p) => {
            const state = stockState(p);
            const qty = cart.qtyOf(p.id);
            return (
              <div key={p.id} className={`pcard press ${qty ? "sel" : ""} ${state === "out" ? "out" : ""}`} role="button" onClick={() => (state === "out" ? layers.toast(t("tOut")) : add(p, 1))}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <Tile style={{ width: 40, height: 40 }}>{monogram(p.brand)}</Tile>
                  {state === "out" ? <span className="pill rose">{t("outStock")}</span> : state === "low" ? <span className="pill amber">{localDigits(p.stock ?? 0)} {t("left")}</span> : p.stock !== null ? <span className="faint" style={{ fontSize: 12 }}>{localDigits(p.stock)} {t("left")}</span> : null}
                </div>
                <div className="nm">{p.name}</div>
                <div className="ft">
                  <span className="pr amt">{formatMoney(p.price)}</span>
                  {qty ? <Stepper value={qty} onMinus={() => add(p, -1)} onPlus={() => add(p, 1)} /> : state === "out" ? null : <span className="addbtn"><Icon name="plus" className="sm" /></span>}
                </div>
              </div>
            );
          })}
          {visible.length === 0 && <Empty icon="search" title={t("noProducts")} hint={t("tryOther")} style={{ gridColumn: "1/-1" }} />}
        </div>
      </div>
    </>
  );
}
