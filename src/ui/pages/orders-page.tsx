"use client";

import { useEffect, useRef, useState } from "react";
import { formatDate } from "@/core/util/dates";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { formatMoney } from "@/core/util/money";
import { isOpenOrder, type PurchaseOrder } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { useDocActions } from "@/state/use-doc-actions";
import { IconButton, Page } from "../common/layers";
import { Empty, Pill } from "../common/primitives";
import { useBusy } from "../common/use-busy";

type Stage = "open" | "received" | "cancelled";
const stageOf = (o: PurchaseOrder): Stage => (isOpenOrder(o) ? "open" : o.status.toLowerCase() === "billed" ? "received" : "cancelled");

export function OrdersPage() {
  const { t } = useI18n();
  const { orders: repo } = useServices();
  const shop = useShop();
  const layers = useLayers();
  const { openDoc, canDoc } = useDocActions();
  const open = layers.isOpen("p-po");
  const { busy, run } = useBusy();

  // Refresh the list whenever the page opens.
  useEffect(() => {
    if (!open) return;
    void repo.list().then(shop.setOrders).catch(() => undefined);
    // setOrders is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, repo]);

  // The list doesn't carry lines: read them for open orders that don't have them yet (also after an order is added or reloaded).
  const requested = useRef(new Set<string>());
  useEffect(() => {
    if (!open) return;
    for (const o of shop.orders.filter((x) => isOpenOrder(x) && !x.lines).slice(0, 15)) {
      if (requested.current.has(o.id)) continue;
      requested.current.add(o.id);
      repo.lines(o.id).then((d) => shop.setOrderLines(o.id, d.lines, d.supplierId)).catch(() => requested.current.delete(o.id));
    }
    // setOrderLines is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, shop.orders, repo]);

  const sorted = [...shop.orders].sort((a, b) => Number(stageOf(a) !== "open") - Number(stageOf(b) !== "open") || b.date.getTime() - a.date.getTime());

  const openList = shop.orders.filter(isOpenOrder);

  const receive = (o: PurchaseOrder) => {
    const party = shop.suppliers.find((s) => s.id === o.supplierId) ?? (o.supplierId ? { id: o.supplierId, name: o.supplier, phone: "", due: 0 } : null);
    openDoc("purchase", { party, orderId: o.id, lines: (o.lines ?? []).map((l) => ({ variantId: l.variantId, name: l.name, qty: l.qty, price: l.price, taxProfileId: shop.findProduct(l.variantId)?.taxProfileId })) });
  };
  // Cancelling can't be undone and the button sits next to Receive, so the first tap only asks.
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => {
    if (!asking) return;
    const id = setTimeout(() => setAsking(null), 4000);
    return () => clearTimeout(id);
  }, [asking]);
  const cancel = (o: PurchaseOrder) => {
    if (asking !== o.id) return setAsking(o.id);
    setAsking(null);
    void run(async () => {
      try {
        await repo.cancel(o.id);
        shop.setOrders(await repo.list());
        layers.toast(t("tPOc"));
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });
  };

  return (
    <Page id="p-po" title={t("poT")} right={canDoc("po") ? <IconButton icon="plus" label="Add" onClick={() => openDoc("po")} /> : undefined}>
      <section className="hm-card">
        <div className="hm-head">
          <h2>{t("poT")}</h2>
          <small>{localDigits(openList.length)} {t("poPending")}</small>
        </div>
        <b className="amt" style={{ fontSize: 28, fontWeight: 700, color: "var(--blue)" }}>{formatMoney(openList.reduce((s, o) => s + o.total, 0))}</b>
      </section>
      {sorted.length === 0 && <div className="card"><Empty icon="clip" title={t("noPO")} hint={t("noPOHint")} /></div>}
      {sorted.map((o) => {
        const stage = stageOf(o);
        return (
          <div key={o.id} className="card pocard">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
              <div style={{ minWidth: 0 }}>
                <b className="num">{o.ref}</b>
                <div className="muted" style={{ fontSize: 13 }}>{o.supplier}</div>
              </div>
              <Pill tone={stage === "open" ? "blue" : stage === "received" ? "green" : "gray"}>{t(stage === "open" ? "poOpen" : stage === "received" ? "poReceived" : "poCancelled")}</Pill>
            </div>
            {o.lines && <div className="muted" style={{ fontSize: 13 }}>{o.lines.map((l) => `${localDigits(l.qty)} × ${l.name}`).join(", ")}</div>}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <div>
                {o.expected && <div className="faint" style={{ fontSize: 12 }}>{t("expectedL")} {formatDate(o.expected)}</div>}
                <b className="amt" style={{ fontSize: 17 }}>{formatMoney(o.total)}</b>
              </div>
              {stage === "open" && canDoc("purchase") && (
                <div className="row">
                  <button className="btn sm ghost" style={asking === o.id ? { color: "var(--rose)" } : undefined} disabled={busy} onClick={() => cancel(o)}>{t(asking === o.id ? "cancelSure" : "cancelL")}</button>
                  <button className="btn sm dark" disabled={!o.lines || busy} onClick={() => receive(o)}>{t("receive")}</button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </Page>
  );
}
