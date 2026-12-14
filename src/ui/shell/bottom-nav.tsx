"use client";

import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { useNav, type Tab } from "@/state/nav-provider";
import { Icon } from "../common/icon";

const TABS: { tab: Tab; icon: string; label: string }[] = [
  { tab: "home", icon: "home", label: "nHome" },
  { tab: "sell", icon: "cart", label: "nSell" },
  { tab: "prod", icon: "box", label: "nProd" },
  { tab: "more", icon: "grid", label: "nMore" },
];

export function BottomNav() {
  const { t } = useI18n();
  const { tab, go } = useNav();
  const layers = useLayers();
  const button = ({ tab: id, icon, label }: (typeof TABS)[number]) => (
    <button key={id} className={tab === id ? "on" : ""} onClick={() => go(id)}>
      <Icon name={icon} />
      <span>{t(label)}</span>
    </button>
  );
  return (
    <nav id="nav">
      {TABS.slice(0, 2).map(button)}
      <button className="scanfab" onClick={() => layers.open("p-scan", "sell")}>
        <i><Icon name="scan" className="lg" /></i>
        <span>{t("scan")}</span>
      </button>
      {TABS.slice(2).map(button)}
    </nav>
  );
}
