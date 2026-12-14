"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { newId } from "@/core/util/id";
import { formatMoney } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { useMethodLabel } from "../common/format-hooks";
import { Sheet } from "../common/layers";
import { Chips, Seg } from "../common/primitives";
import { useBusy } from "../common/use-busy";

interface Payload {
  kind: "customer" | "supplier";
  partyId: string;
}

/** Collect a customer's due, or pay a supplier: the same sheet, a different gateway. */
export function CollectSheet() {
  const { t } = useI18n();
  const methodLabel = useMethodLabel();
  const { collections, supplierPayments } = useServices();
  const { customers, suppliers, methods, refresh, refreshMoney } = useShop();
  const layers = useLayers();
  const { busy, run } = useBusy();
  const payload = layers.payload<Payload>("s-collect");
  const open = layers.isOpen("s-collect");
  const supplier = payload?.kind === "supplier";
  const party = payload && (supplier ? suppliers : customers).find((p) => p.id === payload.partyId);

  const [amount, setAmount] = useState(0);
  const [methodId, setMethodId] = useState("");
  const [key, setKey] = useState(newId);

  useEffect(() => {
    if (!open || !party) return;
    setAmount(party.due);
    setMethodId((methods.find((m) => m.kind === "cash") ?? methods[0])?.id ?? "");
    setKey(newId());
    // Start fresh each time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, payload?.partyId]);

  if (!payload || !party) return <Sheet id="s-collect" title="" subtitle="">{null}</Sheet>;
  const capped = Math.min(amount, party.due);
  const options = methods.slice(0, 3).map((m) => [m.id, methodLabel(m.name, m.kind)] as const);

  const save = () =>
    run(async () => {
      try {
        await (supplier ? supplierPayments : collections).settle(party.id, methodId, capped, key);
        layers.unwind(1, () => {
          void refresh([supplier ? "suppliers" : "customers"]);
          refreshMoney();
          layers.toast(`${t(supplier ? "tPaid" : "tCollected")} ${formatMoney(capped)} · ${party.name}`);
        });
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });

  return (
    <Sheet id="s-collect" title={t(supplier ? "paySupplier" : "collectDue")} subtitle={`${party.name} · ${t(supplier ? "payableL" : "due")} ${formatMoney(party.due)}`}>
      <label className="field">
        <span>{t(supplier ? "amountPaid" : "amountRecv")}</span>
        <AmountInput value={capped} onChange={setAmount} />
      </label>
      <Chips options={[[String(party.due), `${t("fullDue")} · ${formatMoney(party.due)}`], [String(Math.round(party.due / 2)), `${localDigits(50)}% · ${formatMoney(Math.round(party.due / 2))}`]] as const} onChange={(v) => setAmount(Number(v))} />
      <Seg options={options} value={methodId} onChange={setMethodId} />
      <button className={`btn primary block ${busy ? "busy" : ""}`} disabled={capped <= 0 || !methodId} onClick={save}>
        {t(supplier ? "pay" : "collect")} {formatMoney(capped)}
      </button>
    </Sheet>
  );
}
