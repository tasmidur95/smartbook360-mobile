"use client";

import { useEffect, useState } from "react";
import { cashSuggestions } from "@/domain/cart";
import { withStock } from "@/domain/stock";
import { changeDue, referenceFor, referenceMissing, type SalePayment } from "@/domain/payment";
import { isWalkIn } from "@/domain/types";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { formatMoney } from "@/core/util/money";
import type { PartyPickerPayload } from "@/state/party-picker";
import { useCart } from "@/state/cart-provider";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useReceipts } from "@/state/use-receipts";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { useMethodLabel } from "../common/format-hooks";
import { Icon } from "../common/icon";
import { Sheet } from "../common/layers";
import { Chips, Seg, Tile } from "../common/primitives";
import { TxnRefField } from "../common/txn-ref-field";
import { useBusy } from "../common/use-busy";

const DUE = "due";

export function CheckoutSheet() {
  const { t } = useI18n();
  const methodLabel = useMethodLabel();
  const { sales } = useServices();
  const { methods, patchProduct, refreshMoney } = useShop();
  const cart = useCart();
  const layers = useLayers();
  const { show } = useReceipts();
  const { busy, run } = useBusy();
  const open = layers.isOpen("s-checkout");
  const { total, qty, lines } = cart.totals;
  const customer = cart.cart.customer;

  const [choice, setChoice] = useState<string>("");
  const [received, setReceived] = useState(0);
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (!open) return;
    setChoice((methods.find((m) => m.kind === "cash") ?? methods[0])?.id ?? DUE);
    setReceived(total);
    setReference("");
    // Reset only when the sheet opens, not on every cart change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const options: (readonly [string, string])[] = [...methods.map((m) => [m.id, methodLabel(m.name, m.kind)] as const), [DUE, t("due")]];
  const method = methods.find((m) => m.id === choice);
  const isCash = method?.kind === "cash";
  // Whole taka, as shown: ৳3,217 covers a total of 3,217.40.
  const enough = Math.round(received) >= Math.round(total);
  const canConfirm = choice === DUE ? !isWalkIn(customer) : isCash ? enough : !!method && !referenceMissing(method, reference);

  const confirm = () =>
    run(async () => {
      const payment: SalePayment = choice === DUE || !method ? { kind: "due" } : { kind: "now", method, tendered: null, reference: referenceFor(method, reference) };
      try {
        const tx = await sales.book(cart.cart, cart.totals, payment, cart.attempt());
        lines.forEach(({ product, qty: q }) => {
          if (product.stock !== null) {
            patchProduct(product.id, withStock(product, Math.max(0, product.stock - q)));
          }
        });
        cart.clear();
        layers.unwind(2, () => {
          show({ ...tx });
          refreshMoney();
        });
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });

  return (
    <Sheet id="s-checkout" title={t("payment")} subtitle={`${localDigits(qty)} ${t("items")} · ${isWalkIn(customer) ? t("walkIn") : customer.name}`}>
      <div style={{ textAlign: "center", padding: "4px 0" }}>
        <div className="muted" style={{ fontSize: 13 }}>{t("amountDue")}</div>
        <div className="amt" style={{ fontSize: 40, fontWeight: 700 }}>{formatMoney(total)}</div>
      </div>
      <Seg options={options} value={choice} onChange={(k) => { setChoice(k); setReference(""); }} />
      {isCash && (
        <div>
          <label className="field">
            <span>{t("received")}</span>
            <AmountInput value={received} onChange={setReceived} />
          </label>
          <Chips style={{ marginTop: 10 }} options={cashSuggestions(total).map((v, i) => [String(v), i === 0 ? t("exact") : formatMoney(v)] as const)} onChange={(v) => setReceived(Number(v))} />
          <div className="kv" style={{ marginTop: 8 }}>
            <span>{enough ? t("change") : t("needMore")}</span>
            <b className="amt" style={{ color: enough ? "var(--brand-ink)" : "var(--rose)" }}>{formatMoney(enough ? changeDue(received, total) : total - received)}</b>
          </div>
        </div>
      )}
      <TxnRefField method={method} value={reference} onChange={setReference} />
      {choice === DUE && (
        <div>
          <button className="card press" style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }} onClick={() => layers.open("s-cust", { kind: "customer", allowWalkIn: false, selectedId: customer.id, onPick: (p) => cart.setCustomer(p) } satisfies PartyPickerPayload)}>
            <Tile tone="amber"><Icon name="user" /></Tile>
            <span style={{ flex: 1, minWidth: 0 }}>
              <b style={{ display: "block" }}>{isWalkIn(customer) ? t("pickCust") : customer.name}</b>
              <span className="muted" style={{ fontSize: 12 }}>{isWalkIn(customer) ? "" : `${t("due")}: ${formatMoney(customer.due)} → ${formatMoney(customer.due + total)}`}</span>
            </span>
            <Icon name="right" className="sm faint" />
          </button>
          <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>{t("dueNote")}</p>
        </div>
      )}
      <button className={`btn primary block ${busy ? "busy" : ""}`} disabled={!canConfirm} onClick={confirm}>
        {t("confirmSale")} {formatMoney(total)}
      </button>
    </Sheet>
  );
}
