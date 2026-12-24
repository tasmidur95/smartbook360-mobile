"use client";

import { useEffect, useRef, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { newId } from "@/core/util/id";
import { formatMoney } from "@/core/util/money";
import { withStock } from "@/domain/stock";
import { stockAfter, type AdjustReason } from "@/services/stock-service";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { Icon } from "../common/icon";
import { Sheet } from "../common/layers";
import { Chips, Seg, Stepper } from "../common/primitives";
import { useBusy } from "../common/use-busy";

type Direction = "in" | "out";
const REASONS: Record<Direction, AdjustReason[]> = { in: ["rNew", "rReturn"], out: ["rDamage", "rCount"] };

export function AdjustSheet() {
  const { t } = useI18n();
  const { stock } = useServices();
  const { findProduct, patchProduct, refresh } = useShop();
  const layers = useLayers();
  const { busy, run } = useBusy();
  const payload = layers.payload<{ productId: string; mode?: Direction }>("s-adjust");
  const open = layers.isOpen("s-adjust");
  const product = payload ? findProduct(payload.productId) : undefined;
  const [direction, setDirection] = useState<Direction>("in");
  const [qty, setQty] = useState(1);
  const [reason, setReason] = useState<AdjustReason>("rNew");
  const [cost, setCost] = useState(0);
  const key = useRef(newId());

  useEffect(() => {
    if (!open) return;
    setDirection(payload?.mode ?? "in");
    setReason(REASONS[payload?.mode ?? "in"][0]);
    setQty(1);
    setCost(product?.cost ?? 0);
    key.current = newId();
  }, [open, payload]);

  const choose = (d: Direction) => {
    setDirection(d);
    setReason(REASONS[d][0]);
  };
  if (!product) return <Sheet id="s-adjust" title="">{null}</Sheet>;
  const current = product.stock ?? 0;
  const after = stockAfter(current, qty, direction);

  const seesStock = product.stock !== null;
  const needsCost = direction === "in" && seesStock && current <= 0 && !cost;
  const save = () =>
    run(async () => {
      if (needsCost) return layers.toast(t("needCost"));
      try {
        const left = await stock.adjust(product, qty, reason, key.current, cost);
        if (left !== null) patchProduct(product.id, withStock(product, left));
        // The average cost may have changed too.
        void refresh(["products"]);
        layers.unwind(1, () => layers.toast(`${t("tStock")} · ${product.name}`));
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });

  return (
    <Sheet id="s-adjust" title={product.name} subtitle={`${product.sku} · ${formatMoney(product.price)}`}>
      <Seg options={[["in", t("stockInL")], ["out", t("stockOutL")]] as const} value={direction} onChange={choose} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span className="muted">{t("quantity")}</span>
        <Stepper big value={qty} onMinus={() => setQty((q) => Math.max(1, q - 1))} onPlus={() => setQty((q) => q + 1)} />
      </div>
      <div className="chips">
        {[5, 10, 20].map((n) => <button key={n} className="chip" onClick={() => setQty((q) => q + n)}>+{localDigits(n)}</button>)}
      </div>
      <div>
        <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>{t("reason")}</div>
        <Chips options={REASONS[direction].map((r) => [r, t(r)] as const)} value={reason} onChange={setReason} />
      </div>
      {direction === "in" && (
        <label className="field"><span>{t("unitCost")}</span><AmountInput value={cost} onChange={setCost} /></label>
      )}
      {seesStock && <div className="card" style={{ padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span className="muted">{t("current")}: {localDigits(current)} {t("pcs")}</span>
        <span className="row"><Icon name="right" className="sm faint" /><b className="amt" style={{ fontSize: 18 }}>{localDigits(after)} {t("pcs")}</b></span>
      </div>}
      <button className={`btn primary block ${busy ? "busy" : ""}`} onClick={save}>{t("saveStock")}</button>
    </Sheet>
  );
}

