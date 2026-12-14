"use client";

import { useCallback } from "react";
import { errorMessage } from "@/core/http/api-error";
import { txFromPurchase, txFromSale } from "@/data/mappers";
import type { TxRecord } from "@/domain/types";
import { formatMoney } from "@/core/util/money";
import { useLayers } from "./layers-provider";
import { useServices } from "./services-context";

/** Opens the receipt page for a record; sales and purchases are read in full from the API first. */
export function useReceipts() {
  const { lookup } = useServices();
  const layers = useLayers();

  const show = useCallback((tx: TxRecord) => layers.open("p-receipt", tx), [layers]);

  const openTx = useCallback(
    async (tx: TxRecord) => {
      try {
        if (tx.type === "sale" && tx.id) {
          const sale = await lookup.sale(tx.id);
          return show(txFromSale(sale, tx.method));
        }
        if (tx.type === "purchase" && tx.id) {
          const purchase = await lookup.purchase(tx.id);
          return show(txFromPurchase(purchase, tx.method));
        }
        layers.toast(`${tx.ref || tx.party} · ${formatMoney(tx.amount)}`);
      } catch (e) {
        layers.toast(errorMessage(e));
      }
    },
    [lookup, layers, show],
  );

  return { show, openTx };
}
