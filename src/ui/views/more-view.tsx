"use client";

import { Permission } from "@/core/auth/session";
import { localDigits } from "@/core/util/digits";
import { formatTime } from "@/core/util/dates";
import { formatMoney, sum } from "@/core/util/money";
import { isOpenOrder } from "@/domain/types";
import { useDocActions } from "@/state/use-doc-actions";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav } from "@/state/nav-provider";
import { openInstallPopup, runInstall, useInstallState, useIsInstalled } from "@/state/pwa-install";
import { useRegister } from "@/state/register-provider";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { PALETTES, useTheme, type ThemeMode } from "@/state/theme-provider";
import { Icon } from "../common/icon";
import { ShopAvatar } from "../common/shop-avatar";
import { Pill, Tile, SectionHead, type Tone } from "../common/primitives";

interface Row {
  tone: Tone;
  icon: string;
  title: string;
  sub?: string;
  badge?: string;
  show?: boolean;
  onClick: () => void;
}

const RowButton = ({ row }: { row: Row }) => (
  <button className="press" onClick={row.onClick}>
    <Tile tone={row.tone}>
      <Icon name={row.icon} />
    </Tile>
    <span className="grow">
      <span className="t" style={{ display: "block" }}>{row.title}</span>
      {row.sub && <span className="s" style={{ display: "block" }}>{row.sub}</span>}
    </span>
    {row.badge && <span className="pill gray amt">{row.badge}</span>}
    <Icon name="right" className="sm faint" />
  </button>
);

export function MoreView() {
  const { t, lang, setLang } = useI18n();
  const { mode: themeMode, setMode: setThemeMode, palette, setPalette } = useTheme();
  const { me, logout, can } = useSession();
  const register = useRegister();
  const shop = useShop();
  const layers = useLayers();
  const { openDoc, canDoc } = useDocActions();
  const { go } = useNav();
  const install = useInstallState();
  const installed = useIsInstalled();
  const d = shop.dashboard;
  const shopName = me?.tenant.name ?? "";
  const due = d?.customerDue ?? sum(shop.customers, (c) => c.due);
  const pay = d?.supplierDue ?? sum(shop.suppliers, (c) => c.due);
  const dueCustCount = shop.customers.filter((c) => c.due > 0).length;
  const dueSupCount = shop.suppliers.filter((c) => c.due > 0).length;
  const openOrders = shop.orders.filter(isOpenOrder).length;

  const canReports = can(Permission.ReportsView);
  const duesRows: Row[] = !canReports ? [] : [
    { tone: "green", icon: "book", title: t("dueBook"), sub: `${localDigits(dueCustCount)} ${t("dueFrom")}`, badge: formatMoney(due), onClick: () => layers.open("p-dues") },
    { tone: "amber", icon: "users", title: t("suppliersT"), sub: `${localDigits(dueSupCount)} ${t("toPay")}`, badge: formatMoney(pay), onClick: () => layers.open("p-sup") },
    { tone: "blue", icon: "clock", title: t("schedT"), sub: t("schedHint"), onClick: () => layers.open("p-sched") },
  ];

  const tradeRows: Row[] = [
    { tone: "blue" as const, icon: "bag", title: t("newPurchase"), sub: t("hBuySub"), onClick: () => openDoc("purchase"), show: canDoc("purchase") },
    { tone: "" as const, icon: "clip", title: t("poT"), sub: `${localDigits(openOrders)} ${t("poPending")}`, onClick: () => layers.open("p-po"), show: can(Permission.PurchasesView) },
    { tone: "rose" as const, icon: "undo", title: t("newSRet"), sub: t("retSalesSub"), onClick: () => openDoc("sreturn"), show: canDoc("sreturn") },
    { tone: "amber" as const, icon: "truck", title: t("newPRet"), sub: t("retPurchSub"), onClick: () => openDoc("preturn"), show: canDoc("preturn") },
  ].filter((row) => row.show);

  const reportRows: Row[] = [
    { tone: "green", icon: "chart", title: t("report"), sub: t("reportHint"), onClick: () => layers.open("p-report") },
    { tone: "", icon: "lock", title: t("counterClose"), sub: t("closeHint"), onClick: () => layers.open("p-close") },
  ];

  const themes: readonly [ThemeMode, string][] = [
    ["light", t("themeLight")],
    ["dark", t("themeDark")],
    ["system", t("themeSystem")],
  ];

  return (
    <>
      <div className="topbar">
        <h1>{t("moreT")}</h1>
      </div>
      <div className="pad stack">
        <div className="card shopcard" style={{ marginTop: 0 }}>
          <ShopAvatar name={shopName} size={48} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontSize: 16, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{shopName}</b>
            <div className="muted" style={{ fontSize: 13 }}>{me?.user.fullName}{me?.subscription ? ` · ${me.subscription.planName}` : ""}</div>
          </div>
          <Pill tone={register.isOpen ? "green" : "amber"}>
            <i className={`dot ${register.isOpen ? "" : "amber"}`.trim()} />
            {t(register.isOpen ? "regOpen" : "regClosed")}
          </Pill>
        </div>

        {duesRows.length > 0 && (
          <section>
            <SectionHead title={t("secDues")} />
            <div className="card list">
              {duesRows.map((row) => <RowButton key={row.title} row={row} />)}
            </div>
          </section>
        )}

        {tradeRows.length > 0 && (
          <section>
            <SectionHead title={t("secTrade")} />
            <div className="card list">
              {tradeRows.map((row) => <RowButton key={row.title} row={row} />)}
            </div>
          </section>
        )}

        <section>
          <SectionHead title={t("secReports")} />
          <div className="card list">
            {reportRows.map((row) => <RowButton key={row.title} row={row} />)}
          </div>
        </section>

        <section>
          <SectionHead title={t("settings")} />
          <div className="card list">
            <div style={{ flexDirection: "column", alignItems: "stretch", gap: 12 }}>
              {/* <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Tile><Icon name="sun" /></Tile>
                <span className="grow"><span className="t" style={{ display: "block" }}>{t("theme")}</span></span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {PALETTES.map((p) => {
                  const on = palette === p.id;
                  return (
                    <button
                      key={p.id}
                      aria-pressed={on}
                      onClick={() => setPalette(p.id)}
                      style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, padding: "6px 10px", textAlign: "left", cursor: "pointer", fontSize: 12.5, fontWeight: on ? 700 : 500, color: on ? "var(--brand-ink)" : "var(--ink)", background: on ? "var(--brand-soft)" : "var(--surface-2)", border: on ? "1.5px solid var(--brand)" : "1.5px solid var(--line)", borderRadius: "var(--r-ctl)" }}
                    >
                      <span style={{ display: "flex", flex: "none", width: 26, height: 26, borderRadius: 999, overflow: "hidden", border: "1px solid var(--line)" }}>
                        <span style={{ flex: 1, background: p.swatch[0] }} />
                        <span style={{ flex: 1, background: p.swatch[1] }} />
                      </span>
                      <span>{t(`palette_${p.id}`)}</span>
                    </button>
                  );
                })}
              </div> */}
              <div className="seg" style={{ gridTemplateColumns: "repeat(3, 1fr)", width: "100%" }}>
                {themes.map(([k, label]) => (
                  <button key={k} className={themeMode === k ? "on" : ""} onClick={() => setThemeMode(k)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Tile><Icon name="globe" /></Tile>
              <span className="grow"><span className="t" style={{ display: "block" }}>{t("language")}</span></span>
              <div className="seg" style={{ gridTemplateColumns: "1fr 1fr", width: 148 }}>
                <button className={lang === "bn" ? "on" : ""} onClick={() => setLang("bn")}>বাংলা</button>
                <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button>
              </div>
            </div>
            <div>
              <Tile tone={shop.offline ? "amber" : "green"}><Icon name="wifi" /></Tile>
              <span className="grow">
                <span className="t" style={{ display: "block" }}>{t("connStatus")}</span>
                <span className="s" style={{ display: "block" }}>{t(shop.offline ? "connOfflineHint" : "connOnlineHint")}</span>
              </span>
              <Pill tone={shop.offline ? "amber" : "green"}>{t(shop.offline ? "connOffline" : "connOnline")}</Pill>
            </div>
            <RowButton row={{ tone: "", icon: "tag", title: t("nConv"), sub: t("nConvHint"), onClick: () => layers.open("s-num") }} />
            {!installed && (
              <RowButton
                row={{
                  tone: "green",
                  icon: "download",
                  title: t("pwaInstall"),
                  sub: t(install === "ios" ? "moreInstallIos" : install === "prompt" ? "moreInstallHint" : "moreInstallManual"),
                  onClick: () => {
                    if (install === "prompt") void runInstall();
                    else if (install === "ios") openInstallPopup();
                    else layers.toast(t("moreInstallManual"));
                  },
                }}
              />
            )}
            <RowButton row={{ tone: "", icon: "trend", title: t("syncNow"), sub: shop.syncedAt ? t("syncedAt", { t: formatTime(shop.syncedAt) }) : "", onClick: () => void shop.loadAll().then((online) => layers.toast(t(online ? "tSyncOk" : "netErr"))) }} />
            <RowButton row={{ tone: "", icon: "help", title: t("help"), onClick: () => layers.toast(t("helpMsg")) }} />
            <RowButton row={{ tone: "rose", icon: "lock", title: t("logout"), onClick: () => void logout().then(() => go("home")) }} />
          </div>
        </section>
        <p className="faint" style={{ textAlign: "center", fontSize: 12 }}>SmartBook360 · v2.0</p>
      </div>
    </>
  );
}
