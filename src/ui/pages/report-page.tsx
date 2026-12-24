"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/core/auth/session";
import { errorMessage } from "@/core/http/api-error";
import { localDigits } from "@/core/util/digits";
import { formatMoney } from "@/core/util/money";
import { filterRows, type ReportFilter } from "@/domain/report";
import type { DayReport } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useReceipts } from "@/state/use-receipts";
import { useServices } from "@/state/services-context";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { useMethodLabel } from "../common/format-hooks";
import { Page } from "../common/layers";
import { Empty, SectionHead, Skeleton } from "../common/primitives";
import { TxRow } from "../common/tx-row";

const FILTERS: [ReportFilter, string][] = [["all", "all"], ["sales", "fSales"], ["purch", "fPurch"], ["ret", "fRet"], ["exp", "fExp"], ["coll", "fColl"]];
const PALETTE = ["var(--brand)", "var(--blue)", "var(--amber)", "var(--ink3)", "var(--rose)"];

const Row = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div className="kv"><span>{label}</span><span className="amt" style={color ? { color } : undefined}>{value}</span></div>
);

export function ReportPage() {
  const { t } = useI18n();
  const methodLabel = useMethodLabel();
  const { reports } = useServices();
  const { can } = useSession();
  const { dashboard } = useShop();
  const layers = useLayers();
  const { openTx } = useReceipts();
  const open = layers.isOpen("p-report");
  const initial = layers.payload<ReportFilter>("p-report");
  const [report, setReport] = useState<DayReport | null>(null);
  const [filter, setFilter] = useState<ReportFilter>("all");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!open) return;
    setReport(null);
    setError("");
    setFilter(initial && initial in Object.fromEntries(FILTERS) ? initial : "all");
    let live = true;
    reports
      .today()
      .then((r) => live && setReport(r))
      .catch((e) => live && setError(errorMessage(e)));
    return () => {
      live = false;
    };
  }, [open, initial, reports, attempt]);

  const methods = report ? Object.keys(report.collectedByMethod) : [];
  const methodTotal = report ? methods.reduce((s, k) => s + report.collectedByMethod[k], 0) || 1 : 1;
  const rows = report ? filterRows(report.rows, filter) : [];

  return (
    <Page id="p-report" title={t("report")}>
      {error ? (
        <div className="card">
          <Empty icon="wifi" tone="amber" title={error} />
          <div style={{ padding: "0 16px 16px" }}><button className="btn ghost block" onClick={() => setAttempt((n) => n + 1)}>{t("tryAgain")}</button></div>
        </div>
      ) : !report ? (
        <Skeleton />
      ) : (
        <>
          <div className="card" style={{ padding: 18 }}>
            <div className="muted" style={{ fontSize: 13 }}>{t("todaySales")}</div>
            <div className="amt" style={{ fontSize: 32, fontWeight: 700 }}>{formatMoney(report.grossSales - report.salesReturns)}</div>
            <div className="sec-lbl" style={{ marginTop: 14 }}>{t("byMethod")}</div>
            <div className="bar" style={{ margin: "6px 0 10px" }}>
              {methods.map((k, i) => <i key={k} style={{ width: `${(report.collectedByMethod[k] / methodTotal) * 100}%`, background: PALETTE[i % PALETTE.length] }} />)}
            </div>
            {methods.map((k, i) => (
              <div key={k} className="kv" style={{ padding: "3px 0" }}>
                <span className="row"><i className="dot" style={{ background: PALETTE[i % PALETTE.length] }} />{methodLabel(k)}</span>
                <span className="amt">{formatMoney(report.collectedByMethod[k])}</span>
              </div>
            ))}
            {!methods.length && <div className="muted" style={{ fontSize: 13 }}>—</div>}
          </div>
          <div className="card" style={{ padding: "14px 16px" }}>
            <div className="sec-lbl">{t("opsSummary")}</div>
            <Row label={t("salesGross")} value={formatMoney(report.grossSales)} />
            <Row label={t("salesRetL")} value={"−" + formatMoney(report.salesReturns)} color="var(--rose)" />
            {can(Permission.PurchasesView) && <Row label={t("purchasesL")} value={formatMoney(report.purchases)} />}
            {can(Permission.PurchasesView) && <Row label={t("purchRetL")} value={formatMoney(report.purchaseReturns)} />}
            {can(Permission.ExpensesView) && <Row label={t("expensesL")} value={"−" + formatMoney(report.expenses)} color="var(--rose)" />}
            {can(Permission.PaymentsView) && <Row label={t("collectedL")} value={formatMoney(report.collections)} />}
            {can(Permission.PaymentsView) && <Row label={t("suppPaid")} value={formatMoney(report.supplierPayments)} />}
          </div>
          {can(Permission.ReportsView) && dashboard && (
            <div className="card" style={{ padding: "14px 16px" }}>
              <div className="sec-lbl">{t("month")}</div>
              <Row label={t("gross")} value={formatMoney(dashboard.monthGrossProfit)} />
              <Row label={t("expensesL")} value={"−" + formatMoney(dashboard.monthExpenses)} color="var(--rose)" />
              <div className="kv total"><span>{t("netProfit")}</span><span className="amt" style={{ color: "var(--brand-ink)" }}>{formatMoney(dashboard.monthNetProfit)}</span></div>
            </div>
          )}
          <div>
            <SectionHead title={t("txs")} action={<span className="muted amt" style={{ fontSize: 13 }}>{localDigits(rows.length)}</span>} />
            <div className="chips" style={{ marginBottom: 10 }}>
              {FILTERS.map(([k, l]) => <button key={k} className={`chip ${filter === k ? "on" : ""}`} onClick={() => setFilter(k)}>{t(l)}</button>)}
            </div>
            <div className="card list">
              {rows.map((x, i) => <TxRow key={`${x.type}-${x.id ?? i}`} tx={x} onOpen={openTx} />)}
              {!rows.length && <Empty title={t("noActivity")} />}
            </div>
          </div>
        </>
      )}
    </Page>
  );
}
