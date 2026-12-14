"use client";

import { useEffect, useState, type ReactNode } from "react";
import { localDigits } from "@/core/util/digits";
import { formatTime } from "@/core/util/dates";
import { formatMoney, sum } from "@/core/util/money";
import { isOpenOrder } from "@/domain/types";
import { stockState } from "@/domain/stock";
import { Permission } from "@/core/auth/session";
import { useDocActions } from "@/state/use-doc-actions";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { ShopAvatar } from "../common/shop-avatar";
import { Empty } from "../common/primitives";
import { LiveActivity } from "./live-activity";

function useClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/** The last seven days as small bars (oldest first, today highlighted), labelled with the weekday. */
function WeekBars({ points, lang }: { points: number[]; lang: string }) {
  const max = Math.max(...points, 1);
  const day = (i: number) => {
    const d = new Date();
    d.setDate(d.getDate() - (points.length - 1 - i));
    return d.toLocaleDateString(lang === "bn" ? "bn-BD" : "en-US", { weekday: "short" });
  };
  return (
    <div className="hm-bars">
      {points.map((v, i) => (
        <div key={i} className={i === points.length - 1 ? "now" : ""}>
          <i style={{ height: `${Math.max(6, Math.round((v / max) * 100))}%` }} />
          <span>{i === points.length - 1 ? "" : day(i)}</span>
        </div>
      ))}
    </div>
  );
}

interface Alert {
  key: string;
  tone: "amber" | "rose" | "blue";
  title: string;
  sub: string;
  action?: { label: string; run: () => void };
  amount?: string;
}

export function HomeView() {
  const { t, toggle, lang } = useI18n();
  const { can, me } = useSession();
  const shop = useShop();
  const { go, goStock } = useNav();
  const layers = useLayers();
  const { openDoc } = useDocActions();
  const now = useClock();
  const [more, setMore] = useState(false);
  const d = shop.dashboard;
  const canReports = can(Permission.ReportsView);
  const shopName = me?.tenant.name ?? "";

  const today = d?.todaySales ?? shop.week.today;
  const customerDue = d?.customerDue ?? sum(shop.customers, (c) => c.due);
  const supplierDue = d?.supplierDue ?? sum(shop.suppliers, (c) => c.due);
  const low = shop.products.filter((p) => stockState(p) === "low").length;
  const out = shop.products.filter((p) => stockState(p) === "out").length;
  const dueCustomers = shop.customers.filter((c) => c.due > 0).length;
  const dueSuppliers = shop.suppliers.filter((c) => c.due > 0).length;
  const openOrders = shop.orders.filter(isOpenOrder).length;
  const alertCount = low + out;
  const orders = shop.week.todayCount;
  const week = [...shop.week.previous, today];

  const alerts: Alert[] = [];
  if (out) alerts.push({ key: "out", tone: "amber", title: t("hOutN", { n: out }), sub: t("hOutSub"), action: { label: t("hAddGoods"), run: () => goStock("out") } });
  if (low) alerts.push({ key: "low", tone: "amber", title: t("hLowN", { n: low }), sub: t("hOutSub"), action: { label: t("hAddGoods"), run: () => goStock("low") } });
  if (openOrders) alerts.push({ key: "po", tone: "blue", title: t("hPOn", { n: openOrders }), sub: t("hPOSub"), action: { label: t("hReceive"), run: () => layers.open("p-po") } });
  if (dueSuppliers) alerts.push({ key: "pay", tone: "rose", title: t("hPayN", { n: dueSuppliers }), sub: t("hPaySub"), amount: formatMoney(supplierDue), action: { label: t("pay"), run: () => layers.open("p-sup") } });
  if (dueCustomers) alerts.push({ key: "due", tone: "blue", title: t("hCollN", { n: dueCustomers }), sub: t("hCollSub2"), amount: formatMoney(customerDue), action: { label: t("collect"), run: () => layers.open("p-dues") } });

  const snaps: { key: string; label: string; value: string; rose?: boolean; run?: () => void }[] = [
    { key: "cust", label: t("hCustDue"), value: formatMoney(customerDue), run: () => layers.open("p-dues") },
    { key: "exp", label: t("hTodayExp"), value: formatMoney(d?.todayExpenses ?? 0), run: () => layers.open("p-report") },
    { key: "co", label: t("hCoDue"), value: formatMoney(supplierDue), rose: true, run: () => layers.open("p-sup") },
    { key: "buy", label: t("hTodayBuy"), value: formatMoney(d?.todayPurchases ?? 0), run: () => layers.open("p-report", "purch") },
  ];

  const main: { icon: string; title: string; sub: string; warn?: boolean; run: () => void }[] = [
    { icon: "bag", title: t("hBuy"), sub: t("hBuySub"), run: () => openDoc("purchase") },
    { icon: "box", title: t("hAdj"), sub: t("hAdjSub"), warn: true, run: () => goStock(out ? "out" : "all") },
    { icon: "wallet", title: t("hColl"), sub: t("hCollSub"), run: () => layers.open("p-dues") },
    { icon: "receipt", title: t("hExp"), sub: t("hExpSub"), run: () => layers.open("s-exp") },
  ];
  const other: { icon: string; label: string; run: () => void }[] = [
    { icon: "undo", label: t("hCustRet"), run: () => openDoc("sreturn") },
    { icon: "truck", label: t("hCoRet"), run: () => openDoc("preturn") },
    { icon: "clip", label: t("hCoOrder"), run: () => layers.open("p-po") },
    { icon: "users", label: t("hCoList"), run: () => layers.open("p-sup") },
  ];

  return (
    <>
      <div className="topbar">
        <div className="who">
          <ShopAvatar name={shopName} />
          <div style={{ minWidth: 0 }}>
            <b>{shopName}</b>
            <small>
              <i className="dot" />
              <span>{t("regOpen")}</span>
              <span className="faint">·</span>
              <span className="num">{now ? formatTime(now) : ""}</span>
            </small>
          </div>
        </div>
        <div className="row">
          <button className="langbtn" onClick={toggle}>
            {lang === "bn" ? "EN" : "বাং"}
          </button>
          <button className="ibtn" onClick={() => document.getElementById("home-alerts")?.scrollIntoView({ behavior: "smooth" })} aria-label={t("hAlerts")}>
            <Icon name="bell" />
            {alertCount > 0 && <span className="badge">{localDigits(alertCount)}</span>}
          </button>
        </div>
      </div>

      <div className="pad stack">
        <section className="hm-card">
          <div className="hm-money">
            <div>
              <small>{t("todaySales")}</small>
              <b className="v amt">{formatMoney(today)}</b>
              <span className="s">
                {t("hMonth")}: <b className="amt">{formatMoney(d?.monthSales ?? 0)}</b> · {t("hOrdersShort")}: <b>{localDigits(orders)}</b>
              </span>
            </div>
            <div>
              <small>{t("hCash")}</small>
              <b className="v cash amt">{formatMoney(d?.cashBalance ?? 0)}</b>
              <span className="s">
                {t("hDigital")}: <b className="amt">{formatMoney((d?.bankBalance ?? 0) + (d?.walletBalance ?? 0))}</b>
              </span>
            </div>
          </div>
          <button className="hm-toggle" onClick={() => setMore((m) => !m)} aria-expanded={more}>
            <span>{more ? `▴ ${t("hLess")}` : `▾ ${t("hMore")}`}</span>
            <em>{t("hCalc")}</em>
          </button>
          {more && (
            <>
              <div className="hm-trio">
                <div>
                  <small>{t("hAvg")}</small>
                  <b className="amt">{orders ? formatMoney(today / orders) : "৳0"}</b>
                </div>
                <div>
                  <small>{t("hTotOrders")}</small>
                  <b>{localDigits(orders)}</b>
                </div>
                <div>
                  <small>{t("hProfit")}</small>
                  <b className="amt">{canReports ? formatMoney(d?.monthNetProfit ?? 0) : "—"}</b>
                </div>
              </div>
              <div className="hm-week">
                <header>
                  <span>{t("hWeek")}</span>
                  <b>
                    {t("hToday")}: {formatMoney(today)}
                  </b>
                </header>
                <WeekBars points={week} lang={lang} />
              </div>
            </>
          )}
        </section>

        <section className="hm-card">
          <div className="hm-head">
            <h2>{t("hDaily")}</h2>
            <small>{t("hTapHint")}</small>
          </div>
          <button className="hm-cta" onClick={() => go("sell")}>
            <Icon name="cart" />
            <span>{t("hSellBtn")}</span>
          </button>
          <div className="hm-grid">
            {main.map((a) => (
              <button key={a.title} className={`hm-act ${a.warn ? "warn" : ""}`} onClick={a.run}>
                <span className="ic">
                  <Icon name={a.icon} />
                </span>
                <span>
                  <b>{a.title}</b>
                  <small>{a.sub}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="hm-grid">
            {other.map((a) => (
              <button key={a.label} className="hm-mini" onClick={a.run}>
                <Icon name={a.icon} className="sm" />
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="hm-card">
          <div className="hm-grid">
            {snaps.map((x) => (
              <button key={x.key} className={`hm-snap ${x.rose ? "rose" : ""}`} onClick={x.run}>
                <span>{x.label}</span>
                <strong className="amt">{x.value}</strong>
              </button>
            ))}
          </div>
        </section>

        <section id="home-alerts" className="hm-card">
          <div className="hm-head">
            <h2>{t("attention")}</h2>
          </div>
          {alerts.length ? (
            alerts.map((a: Alert): ReactNode => (
              <div key={a.key} className={`hm-alert ${a.tone === "blue" ? "" : a.tone}`}>
                <span>
                  <b>{a.title}</b>
                  <small>{a.sub}</small>
                </span>
                {a.amount && <span className="amt">{a.amount}</span>}
                {a.action && (
                  <button className={`go ${a.tone === "amber" ? "" : a.tone}`} onClick={a.action.run}>
                    {a.action.label}
                  </button>
                )}
              </div>
            ))
          ) : (
            <Empty title={t("allGood")} style={{ padding: 20 }} />
          )}
        </section>

        <LiveActivity />
      </div>
    </>
  );
}
