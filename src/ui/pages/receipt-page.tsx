"use client";

import { formatDate, formatTime } from "@/core/util/dates";
import { localDigits } from "@/core/util/digits";
import { formatMoney } from "@/core/util/money";
import { formatBdPhoneForWa } from "@/core/util/phone";
import type { TxRecord } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useSession } from "@/state/session-provider";
import { Icon } from "../common/icon";
import { Page, IconButton } from "../common/layers";
import { useMethodLabel } from "../common/format-hooks";
import { txLabelKey } from "../common/tx-row";

const TITLE: Partial<Record<TxRecord["type"], string>> = { purchase: "tPurch", sreturn: "tSRet", preturn: "tPRet" };

export function ReceiptPage() {
  const { t } = useI18n();
  const layers = useLayers();
  const { go } = useNav();
  const { me } = useSession();
  const method = useMethodLabel();
  const x = layers.payload<TxRecord>("p-receipt");
  const open = layers.isOpen("p-receipt");

  const finish = (dest?: "sell") => layers.unwind(1, () => dest && go(dest));
  const shareWhatsApp = () => {
    if (!x) return;
    const shop = me?.tenant.name ?? "SmartBook360";
    const body = [`${t("waSale")} ${x.ref}`, ...(x.lines ?? []).map((l) => `${l.name} × ${localDigits(l.qty)} = ${formatMoney(l.total ?? l.price * l.qty)}`), ...(x.discount ? [`${t("discount")}: −${formatMoney(x.discount)}`] : []), ...(x.tax ? [`${t("vat")}: ${formatMoney(x.tax)}`] : []), `${t("total")}: ${formatMoney(x.amount)}`, t("waThanks", { shop })].join("\n");
    const phone = formatBdPhoneForWa(x.phone);
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(body)}`, "_blank", "noopener");
  };

  const isSale = x?.type === "sale";
  const owed = x?.type === "purchase" ? x.amount - (x.paid ?? 0) : 0;
  const balance = owed >= 0.5 ? owed : 0;
  const amber = !!x && ((isSale && x.method === "Due") || balance > 0);
  const title = x ? (isSale ? (amber ? "dueTitle" : "paidTitle") : (TITLE[x.type] ?? "paidTitle")) : "paidTitle";
  const lines = x ? (x.lines?.length ? x.lines : [{ name: t(txLabelKey(x.type)), qty: 1, price: x.amount }]) : [];

  return (
    <Page
      id="p-receipt"
      title={t("receipt")}
      left={<span className="sp" />}
      right={<IconButton icon="x" label="Close" onClick={() => finish()} />}
      bodyClassName="page-b"
      footer={
        <div className="page-f" style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <button className="btn ghost" onClick={shareWhatsApp}><Icon name="share" /><span>{t("share")}</span></button>
            <button className="btn ghost" onClick={() => window.print()}><Icon name="printer" /><span>{t("print")}</span></button>
          </div>
          <button className="btn primary block" onClick={() => finish(isSale ? "sell" : undefined)}>{isSale ? t("newSale") : t("pickDone")}</button>
        </div>
      }
    >
      {open || x ? x && (
        <>
          <div style={{ textAlign: "center" }}>
            <div className={`okmark ${amber ? "amber" : ""}`}><Icon name={amber ? "book" : "check"} /></div>
            <div className="muted" style={{ fontSize: 14 }}>{t(title)}</div>
            <div className="amt" style={{ fontSize: 36, fontWeight: 700 }}>{formatMoney(x.amount)}</div>
          </div>
          <div className="card ticket">
            <div className="kv"><span>{t("refNo")}</span><b className="num">{x.ref}</b></div>
            <div className="kv"><span>{t("date")}</span><span className="num">{formatDate(x.ts)}{x.dateOnly ? "" : `, ${formatTime(x.ts)}`}</span></div>
            <div className="kv"><span>{t(isSale || x.type === "sreturn" ? "customerLbl" : "supplierL")}</span><span>{x.party}</span></div>
            {x.method && <div className="kv"><span>{t("method")}</span><span className={`pill ${amber ? "amber" : "green"}`}>{method(x.method)}</span></div>}
            {x.reason && <div className="kv"><span>{t("reasonL")}</span><span>{t(x.reason)}</span></div>}
            <div style={{ borderTop: "1px dashed var(--line)", margin: "10px 0 6px" }} />
            {lines.map((l, i) => (
              <div key={i} className="kv">
                <span style={{ color: "var(--ink)" }}>{l.name}{l.qty > 1 && <span className="faint"> × {localDigits(l.qty)}</span>}</span>
                <span className="amt">{formatMoney(l.total ?? l.price * l.qty)}</span>
              </div>
            ))}
            {!!x.discount && <div className="kv"><span>{t("discount")}</span><span className="amt" style={{ color: "var(--brand-ink)" }}>−{formatMoney(x.discount)}</span></div>}
            {!!x.tax && <div className="kv"><span>{t("vat")}</span><span className="amt">{formatMoney(x.tax)}</span></div>}
            <div className="kv total"><span>{t("total")}</span><span className="amt">{formatMoney(x.amount)}</span></div>
            {x.type === "purchase" && (
              <>
                <div className="kv"><span>{t("paidNow")}</span><span className="amt">{formatMoney(x.paid ?? 0)}</span></div>
                {balance > 0 && <div className="kv"><span>{t("balancePay")}</span><b className="amt" style={{ color: "var(--amber)" }}>{formatMoney(balance)}</b></div>}
              </>
            )}
            {isSale && (x.due ?? 0) > 0 && (x.paid ?? 0) > 0 && <div className="kv"><span>{t("due")}</span><b className="amt" style={{ color: "var(--amber)" }}>{formatMoney(x.due ?? 0)}</b></div>}
          </div>
        </>
      ) : null}
    </Page>
  );
}
