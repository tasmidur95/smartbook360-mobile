"use client";

import { isWalkIn } from "@/domain/types";
import { localDigits } from "@/core/util/digits";
import { formatMoney, groupDigits, monogram, parseAmount } from "@/core/util/money";
import type { PartyPickerPayload } from "@/state/party-picker";
import { useCart } from "@/state/cart-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { Icon } from "../common/icon";
import { Page } from "../common/layers";
import { AmountInput } from "../common/amount-input";
import { Empty, Stepper, Tile } from "../common/primitives";

export function CartPage() {
  const { t } = useI18n();
  const cart = useCart();
  const layers = useLayers();
  const { lines, subtotal, discount, tax, total } = cart.totals;
  // The API can't book a sale worth nothing, so a discount has to leave something to pay.
  const nothingToPay = lines.length > 0 && Math.round(total) <= 0;
  const taxMissing = lines.some((l) => l.product.taxMissing);
  const customer = cart.cart.customer;
  const change = (p: (typeof lines)[number]["product"], d: number) => {
    const limit = cart.change(p, d);
    if (limit !== undefined) layers.toast(t("tMax", { n: limit }));
  };

  return (
    <Page
      id="p-cart"
      title={t("cart")}
      right={<button className="btn sm ghost" style={{ color: "var(--rose)" }} onClick={cart.clear}>{t("clear")}</button>}
      footer={
        <div className="page-f">
          <button className="btn primary block" disabled={!lines.length || nothingToPay || taxMissing} onClick={() => layers.open("s-checkout")}>
            {t("charge")} {lines.length ? formatMoney(total) : ""}
          </button>
        </div>
      }
    >
      {!lines.length ? (
        <Empty icon="cart" title={t("emptyCart")} hint={t("emptyHint")} />
      ) : (
        <>
          <div className="card list">
            {lines.map(({ product: p, qty }) => (
              <div key={p.id}>
                <Tile>{monogram(p.brand)}</Tile>
                <span className="grow">
                  <span className="t" style={{ display: "block" }}>{p.name}</span>
                  <span className="s amt" style={{ display: "block" }}>
                    {formatMoney(p.price)} × {localDigits(qty)} = <b style={{ color: "var(--ink)" }}>{formatMoney(p.price * qty)}</b>
                  </span>
                  {p.taxMissing && <span className="warn-t" style={{ display: "block", fontSize: 13 }}>{t("taxMissing")}</span>}
                </span>
                <Stepper value={qty} onMinus={() => change(p, -1)} onPlus={() => change(p, 1)} />
              </div>
            ))}
          </div>
          <button className="card press" style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }} onClick={() => layers.open("s-cust", { kind: "customer", allowWalkIn: true, selectedId: customer.id, onPick: (p) => cart.setCustomer(p) } satisfies PartyPickerPayload)}>
            <Tile tone={isWalkIn(customer) ? "" : "amber"}><Icon name="user" /></Tile>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span className="muted" style={{ fontSize: 12, display: "block" }}>{t("customerLbl")}</span>
              <b>{isWalkIn(customer) ? t("walkIn") : customer.name}</b>
            </span>
            <Icon name="right" className="sm faint" />
          </button>
          <label className="card" style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 14px" }}>
            <Tile tone="green" style={{ width: 36, height: 36 }}><Icon name="tag" className="sm" /></Tile>
            <span style={{ flex: 1, fontWeight: 500 }}>{t("discount")}</span>
            <span style={{ width: 120 }}>
              <input className="input amt" style={{ textAlign: "right", border: 0, background: "none", boxShadow: "none", padding: 0, fontWeight: 600 }} inputMode="numeric" placeholder={formatMoney(0)} value={groupDigits(cart.cart.discount)} onChange={(e) => cart.setDiscount(parseAmount(e.target.value) || 0)} />
            </span>
          </label>
          <div className="card" style={{ padding: "14px 16px" }}>
            <div className="kv"><span>{t("subtotal")}</span><span className="amt">{formatMoney(subtotal)}</span></div>
            {discount > 0 && <div className="kv"><span>{t("discount")}</span><span className="amt" style={{ color: "var(--brand-ink)" }}>−{formatMoney(discount)}</span></div>}
            {tax > 0 && <div className="kv"><span>{t("vat")}</span><span className="amt">{formatMoney(tax)}</span></div>}
            <div className="kv total"><span>{t("total")}</span><span className="amt">{formatMoney(total)}</span></div>
            {nothingToPay && <p className="warn-t" role="alert" style={{ fontSize: 13, marginTop: 8 }}>{t("discountTooBig")}</p>}
            {taxMissing && <p className="warn-t" role="alert" style={{ fontSize: 13, marginTop: 8 }}>{t("taxMissingHint")}</p>}
          </div>
        </>
      )}
    </Page>
  );
}
