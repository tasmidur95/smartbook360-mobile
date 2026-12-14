"use client";

import { useEffect, useRef, useState } from "react";
import { errorMessage } from "@/core/http/api-error";
import { newId } from "@/core/util/id";
import { formatMoney } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useServices } from "@/state/services-context";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { Sheet } from "../common/layers";
import { Chips } from "../common/primitives";
import { useBusy } from "../common/use-busy";

export function ExpenseSheet() {
  const { t } = useI18n();
  const { expenses } = useServices();
  const { expenseCategories, methods, refreshMoney } = useShop();
  const layers = useLayers();
  const { busy, run } = useBusy();
  const open = layers.isOpen("s-exp");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("");
  const [note, setNote] = useState("");
  const key = useRef(newId());

  useEffect(() => {
    if (!open) return;
    setAmount(0);
    setNote("");
    setCategory((c) => c || expenseCategories[0]?.id || "");
  }, [open, expenseCategories]);

  const cash = methods.find((m) => m.kind === "cash") ?? methods[0];
  const chosen = expenseCategories.find((c) => c.id === category);

  const save = () =>
    run(async () => {
      if (!cash || !chosen) return;
      try {
        // The same key is reused if saving is retried, so one expense is never recorded twice.
        await expenses.record({ categoryId: chosen.id, amount, description: note.trim() || chosen.name, method: cash, key: key.current });
        key.current = newId();
        layers.unwind(1, () => {
          refreshMoney();
          layers.toast(`${t("tExp")} · ${formatMoney(amount)}`);
        });
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    });

  return (
    <Sheet id="s-exp" title={t("recordExp")}>
      <label className="field">
        <span>{t("amount")}</span>
        <AmountInput value={amount} onChange={setAmount} />
      </label>
      <div>
        <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>{t("category")}</div>
        <Chips options={expenseCategories.map((c) => [c.id, c.name] as const)} value={category} onChange={setCategory} />
      </div>
      <label className="field">
        <span>{t("note")}</span>
        <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button className={`btn primary block ${busy ? "busy" : ""}`} disabled={amount <= 0 || !chosen || !cash} onClick={save}>{t("save")}</button>
    </Sheet>
  );
}
