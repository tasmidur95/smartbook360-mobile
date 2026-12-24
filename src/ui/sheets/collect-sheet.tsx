"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { newId } from "@/core/util/id";
import { formatMoney, payOff } from "@/core/util/money";
import { referenceFor, referenceMissing } from "@/domain/payment";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { useMethodLabel } from "../common/format-hooks";
import { Sheet } from "../common/layers";
import { Chips, Seg } from "../common/primitives";
import { TxnRefField } from "../common/txn-ref-field";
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
  const [reference, setReference] = useState("");
  const [key, setKey] = useState(newId);

  useEffect(() => {
    if (!open || !party) return;
    setAmount(party.due);
    setMethodId((methods.find((m) => m.kind === "cash") ?? methods[0])?.id ?? "");
    setReference("");
    setKey(newId());
    // Start fresh each time the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, payload?.partyId]);

  if (!payload || !party) return <Sheet id="s-collect" title="" subtitle="">{null}</Sheet>;
  const capped = payOff(amount, party.due);
  const half = Math.round(party.due / 2);
  const amounts: (readonly [string, string])[] = [[String(party.due), `${t("fullDue")} · ${formatMoney(party.due)}`]];
  if (half > 0 && half < party.due) amounts.push([String(half), `${localDigits(50)}% · ${formatMoney(half)}`]);
  const options = methods.map((m) => [m.id, methodLabel(m.name, m.kind)] as const);

  const method = methods.find((m) => m.id === methodId);

  const save = () =>
    run(async () => {
      try {
        await (supplier ? supplierPayments : collections).settle(party.id, methodId, capped, referenceFor(method, reference), key);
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
      <Chips options={amounts} onChange={(v) => setAmount(Number(v))} />
      <Seg options={options} value={methodId} onChange={(k) => { setMethodId(k); setReference(""); }} />
      <TxnRefField method={method} value={reference} onChange={setReference} />
      <button className={`btn primary block ${busy ? "busy" : ""}`} disabled={capped <= 0 || !methodId || referenceMissing(method, reference)} onClick={save}>
        {t(supplier ? "pay" : "collect")} {formatMoney(capped)}
      </button>
    </Sheet>
  );
}
