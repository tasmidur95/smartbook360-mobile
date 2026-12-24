"use client";

import { useEffect, useState } from "react";
import { Permission } from "@/core/auth/session";
import { formatMoney } from "@/core/util/money";
import { closeOutcome, expectedDrawer } from "@/domain/register";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useRegister } from "@/state/register-provider";
import { useServices } from "@/state/services-context";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { AmountInput } from "../common/amount-input";
import { Icon } from "../common/icon";
import { Page } from "../common/layers";
import { sum } from "@/core/util/money";

const Line = ({ label, value, color }: { label: string; value: string; color?: string }) => (
  <div className="kv"><span>{label}</span><span className="amt" style={color ? { color } : undefined}>{value}</span></div>
);

/** End of day: compare the cash that should be in the drawer with what was counted, then close the register. */
export function ClosePage() {
  const { t } = useI18n();
  const { reports } = useServices();
  const { can } = useSession();
  const shop = useShop();
  const register = useRegister();
  const layers = useLayers();
  const { go } = useNav();
  const open = layers.isOpen("p-close");
  // Without the cash book nobody can say what should be in the drawer, so the count is kept without judging it.
  const seesCash = can(Permission.MoneyView);
  const canReports = can(Permission.ReportsView);
  const [step, setStep] = useState(0);
  const [counted, setCounted] = useState(0);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setCounted(0);
    if (seesCash) reports.cashToday().then(shop.setCash).catch(() => undefined);
    // Refresh the cash book each time the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const d = shop.dashboard;
  const expected = expectedDrawer(register.opening, shop.cash);
  const diff = seesCash ? Math.round(counted) - Math.round(expected) : 0;
  const outcome = closeOutcome(counted, expected);
  const steps = [t("stReview"), t("stCount"), t("stFinish")];

  const next = () => {
    if (step < 2) return setStep(step + 1);
    register.close(counted, diff);
    layers.unwind(1, () => {
      go("home");
      layers.toast(t("tClosed"));
    });
  };

  return (
    <Page
      id="p-close"
      title={t("counterClose")}
      bodyClassName="page-b"
      footer={
        <div className="page-f" style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 8 }}>
          <button className="btn ghost" style={{ visibility: step === 0 ? "hidden" : "visible" }} onClick={() => setStep(step - 1)}>{t("back")}</button>
          <button className={`btn block ${step === 2 ? "dark" : "primary"}`} onClick={next}>{step === 2 ? t("closeReg") : t("next")}</button>
        </div>
      }
    >
      <div className="steps">
        {steps.map((l, i) => <div key={l} className={`st ${i === step ? "on" : ""} ${i < step ? "done" : ""}`}><i />{l}</div>)}
      </div>
      {step === 0 && (
        <>
          <div className="card" style={{ padding: "14px 16px" }}>
            <Line label={t("opening")} value={formatMoney(register.opening)} />
            {seesCash && (
              <>
                <Line label={t("cashIn")} value={"+" + formatMoney(shop.cash.in)} color="var(--brand-ink)" />
                <Line label={t("cashOutL2")} value={"−" + formatMoney(shop.cash.out)} color="var(--rose)" />
                <div className="kv total"><span>{t("expected")}</span><span className="amt">{formatMoney(expected)}</span></div>
              </>
            )}
          </div>
          {!seesCash && <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>{t("noCashBook")}</p>}
          <p className="muted" style={{ fontSize: 13, marginTop: 12, display: "flex", gap: 8 }}>
            <Icon name="phone" className="sm" />
            <span>{t("digitalNote")}{canReports ? ` (${formatMoney((d?.bankBalance ?? 0) + (d?.walletBalance ?? 0))})` : ""}</span>
          </p>
        </>
      )}
      {step === 1 && (
        <>
          <p className="muted" style={{ marginBottom: 14 }}>{t("countHint")}</p>
          <label className="field"><span>{t("counted")}</span><AmountInput value={counted} onChange={setCounted} /></label>
          {seesCash && (
            <div className="chips" style={{ marginTop: 10 }}>
              <button className="chip" onClick={() => setCounted(Math.round(expected))}>{t("matches")} · {formatMoney(expected)}</button>
            </div>
          )}
        </>
      )}
      {step === 2 && (
        <>
          {seesCash && (
            <div className={`diffbox ${outcome === "balanced" ? "ok" : outcome === "short" ? "bad" : "warn"}`}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{t(outcome === "balanced" ? "balanced" : outcome)}</div>
              <b className="amt">{formatMoney(Math.abs(diff))}</b>
            </div>
          )}
          <div className="card" style={{ padding: "14px 16px", marginTop: 16 }}>
            {seesCash && <Line label={t("expected")} value={formatMoney(expected)} />}
            <Line label={t("counted")} value={formatMoney(counted)} />
          </div>
          <div className="card" style={{ padding: "14px 16px", marginTop: 12 }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{t("summary")}</div>
            <Line label={t("todaySales")} value={formatMoney(d?.todaySales ?? shop.week.today)} />
            {canReports && (
              <>
                <Line label={t("netProfitM")} value={formatMoney(d?.monthNetProfit ?? 0)} />
                <Line label={t("custDue")} value={formatMoney(d?.customerDue ?? sum(shop.customers, (c) => c.due))} />
                <Line label={t("payableL")} value={formatMoney(d?.supplierDue ?? sum(shop.suppliers, (c) => c.due))} />
              </>
            )}
          </div>
        </>
      )}
    </Page>
  );
}

