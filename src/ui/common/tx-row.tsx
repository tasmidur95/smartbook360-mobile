"use client";

import { isOutflow } from "@/domain/report";
import type { TxRecord, TxType } from "@/domain/types";
import { formatDate, formatTime } from "@/core/util/dates";
import { formatMoney } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { Icon } from "./icon";
import { Tile, type Tone } from "./primitives";
import { useMethodLabel } from "./format-hooks";

const META: Record<TxType, { tone: Tone; icon: string; label: string }> = {
  sale: { tone: "green", icon: "in", label: "txSale" },
  receipt: { tone: "blue", icon: "wallet", label: "txRecv" },
  preturn: { tone: "blue", icon: "truck", label: "txPRet" },
  expense: { tone: "rose", icon: "out", label: "txExp" },
  purchase: { tone: "amber", icon: "bag", label: "txPurchase" },
  sreturn: { tone: "rose", icon: "undo", label: "txSRet" },
  spay: { tone: "amber", icon: "wallet", label: "txSpay" },
  refundOut: { tone: "rose", icon: "undo", label: "txRefundOut" },
  refundIn: { tone: "blue", icon: "undo", label: "txRefundIn" },
};

export const txLabelKey = (type: TxType) => META[type].label;

/** One line of the activity list or report. */
export function TxRow({ tx, onOpen, fresh }: { tx: TxRecord; onOpen: (tx: TxRecord) => void; fresh?: boolean }) {
  const { t } = useI18n();
  const method = useMethodLabel();
  const meta = META[tx.type];
  const out = isOutflow(tx.type);
  const when = tx.dateOnly ? formatDate(tx.ts) : formatTime(tx.ts);
  const sub = `${when} · ${t(meta.label)}${tx.type !== "expense" && tx.method ? " · " + method(tx.method) : ""}`;
  return (
    <button className={`press ${fresh ? "tx-fresh" : ""}`.trim()} onClick={() => onOpen(tx)}>
      <Tile tone={meta.tone}>
        <Icon name={meta.icon} />
      </Tile>
      <span className="grow">
        <span className="t" style={{ display: "block" }}>
          {tx.party}
        </span>
        <span className="s num" style={{ display: "block" }}>
          {sub}
        </span>
      </span>
      <span className="amt" style={{ flex: "none", fontSize: 16, fontWeight: 700, color: out ? "var(--rose)" : "var(--ink)" }}>
        {out ? "−" : "+"}
        {formatMoney(tx.amount)}
      </span>
    </button>
  );
}
