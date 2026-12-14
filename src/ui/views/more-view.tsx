"use client";

import { localDigits } from "@/core/util/digits";
import { formatTime } from "@/core/util/dates";
import { formatMoney, sum } from "@/core/util/money";
import { isOpenOrder } from "@/domain/types";
import { useDocActions } from "@/state/use-doc-actions";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { openInstallPopup, runInstall, useInstallState, useIsInstalled } from "@/state/pwa-install";
import { useSession } from "@/state/session-provider";
import { useShop } from "@/state/shop-provider";
import { Icon } from "../common/icon";
import { ShopAvatar } from "../common/shop-avatar";
import { Pill, Tile, SectionHead, type Tone } from "../common/primitives";

interface Row {
  tone: Tone;
  icon: string;
  title: string;
  sub?: string;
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
    <Icon name="right" className="sm faint" />
  </button>
);

export function MoreView() {
  const { t, lang, setLang } = useI18n();
  const { me, logout } = useSession();
  const shop = useShop();
  const layers = useLayers();
  const { openDoc } = useDocActions();
  const install = useInstallState();
  const installed = useIsInstalled();
  const d = shop.dashboard;
  const shopName = me?.tenant.name ?? "";
  const due = d?.customerDue ?? sum(shop.customers, (c) => c.due);
  const pay = d?.supplierDue ?? sum(shop.suppliers, (c) => c.due);

  const tiles: { icon: string; title: string; sub: string; warn?: boolean; run: () => void }[] = [
    { icon: "book", title: t("dueBook"), sub: `${formatMoney(due)} · ${localDigits(shop.customers.filter((c) => c.due > 0).length)} ${t("dueFrom")}`, run: () => layers.open("p-dues") },
    { icon: "truck", title: t("suppliersT"), sub: `${formatMoney(pay)} · ${localDigits(shop.suppliers.filter((c) => c.due > 0).length)} ${t("toPay")}`, warn: true, run: () => layers.open("p-sup") },
    { icon: "clock", title: t("schedT"), sub: t("schedHint"), run: () => layers.open("p-sched") },
    { icon: "clip", title: t("poT"), sub: `${localDigits(shop.orders.filter(isOpenOrder).length)} ${t("poPending")}`, run: () => layers.open("p-po") },
    { icon: "bag", title: t("newPurchase"), sub: t("hBuySub"), run: () => openDoc("purchase") },
    { icon: "out", title: t("recordExp"), sub: t("expHint"), run: () => layers.open("s-exp") },
    { icon: "chart", title: t("report"), sub: t("reportHint"), run: () => layers.open("p-report") },
    { icon: "lock", title: t("counterClose"), sub: t("closeHint"), run: () => layers.open("p-close") },
  ];
  const links: { icon: string; label: string; run: () => void }[] = [
    { icon: "undo", label: t("newSRet"), run: () => openDoc("sreturn") },
    { icon: "truck", label: t("newPRet"), run: () => openDoc("preturn") },
    { icon: "tag", label: t("nConv"), run: () => layers.open("s-num") },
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
            <b style={{ fontSize: 16 }}>{shopName}</b>
            <div className="muted" style={{ fontSize: 13 }}>{me?.user.fullName}{me?.subscription ? ` · ${me.subscription.planName}` : ""}</div>
          </div>
          <Pill tone="green"><i className="dot" />{t("regOpen")}</Pill>
        </div>

        <section className="hm-card">
          <div className="hm-head">
            <h2>{t("daily")}</h2>
            <small>{t("hTapHint")}</small>
          </div>
          <div className="hm-grid">
            {tiles.map((a) => (
              <button key={a.title} className={`hm-act ${a.warn ? "warn" : ""}`} onClick={a.run}>
                <span className="ic"><Icon name={a.icon} /></span>
                <span>
                  <b>{a.title}</b>
                  <small>{a.sub}</small>
                </span>
              </button>
            ))}
          </div>
          <div className="hm-grid">
            {links.map((a) => (
              <button key={a.label} className="hm-mini" onClick={a.run}>
                <Icon name={a.icon} className="sm" />
                <span>{a.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <SectionHead title={t("settings")} />
          <div className="card list">
            <div>
              <Tile><Icon name="globe" /></Tile>
              <span className="grow"><span className="t" style={{ display: "block" }}>{t("language")}</span></span>
              <div className="seg" style={{ gridTemplateColumns: "1fr 1fr", width: 140 }}>
                <button className={lang === "bn" ? "on" : ""} onClick={() => setLang("bn")}>বাংলা</button>
                <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button>
              </div>
            </div>
            <div>
              <Tile><Icon name="wifi" /></Tile>
              <span className="grow">
                <span className="t" style={{ display: "block" }}>{t("offline")}</span>
                <span className="s" style={{ display: "block" }}>{t("offlineHint")}</span>
              </span>
              <Pill tone={shop.offline ? "amber" : "green"}>{shop.offline ? t("netErr").split(".")[0] : t("on")}</Pill>
            </div>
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
            <RowButton row={{ tone: "", icon: "trend", title: t("syncNow"), sub: shop.syncedAt ? t("syncedAt", { t: formatTime(shop.syncedAt) }) : "", onClick: () => void shop.loadAll().then(() => layers.toast(t("tSyncOk"))) }} />
            <RowButton row={{ tone: "rose", icon: "lock", title: t("logout"), onClick: () => void logout() }} />
            <RowButton row={{ tone: "", icon: "help", title: t("help"), onClick: () => layers.toast(t("helpMsg")) }} />
          </div>
        </section>
        <p className="faint" style={{ textAlign: "center", fontSize: 12 }}>SmartBook360 · v2.0</p>
      </div>
    </>
  );
}
