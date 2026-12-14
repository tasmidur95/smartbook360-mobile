"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/state/i18n-provider";
import { useRegister } from "@/state/register-provider";
import { useSession } from "@/state/session-provider";
import { AmountInput } from "../common/amount-input";
import { Icon } from "../common/icon";
import { ShopAvatar } from "../common/shop-avatar";

/** Shown until today's register is opened with its opening cash. */
export function WelcomeScreen() {
  const { t, toggle } = useI18n();
  const { me } = useSession();
  const register = useRegister();
  const [cash, setCash] = useState(0);
  useEffect(() => setCash(register.suggestedOpening), [register.suggestedOpening]);
  const closed = register.closedToday;
  const shop = me?.tenant.name ?? "";

  return (
    <div id="welcome" className={register.isOpen ? "off" : ""}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="logo">SB</div>
        <button className="langbtn" onClick={toggle}>{t("langSwitch")}</button>
      </div>
      <h1>{t(closed ? "closedTitle" : "welcome")}</h1>
      <p className="lead">{t(closed ? "closedLead" : "tagline")}</p>
      <div className="card shopcard">
        <ShopAvatar name={shop} size={48} />
        <div style={{ flex: 1 }}>
          <b style={{ fontSize: 16 }}>{shop}</b>
          <div className="muted" style={{ fontSize: 13 }}>{me?.user.fullName}</div>
        </div>
        <span className="pill green">{t("wSelected")}</span>
      </div>
      <label className="field" style={{ marginTop: 20 }}>
        <span>{t("openingCash")}</span>
        <AmountInput value={cash} onChange={setCash} />
      </label>
      <p className="muted" style={{ fontSize: 14, margin: "4px 0 0" }}>{t("wCashAsk")}</p>
      <div className="card" style={{ padding: 12, marginTop: 10, fontSize: 13, background: "var(--brand-soft)", borderColor: "transparent" }}>
        <b>{t("wExample")}</b>
        <div>{t("wExampleText")}</div>
      </div>
      <div className="feat">
        <span><Icon name="wifi" /><span>{t("f1")}</span></span>
        <span><Icon name="zap" /><span>{t("f2")}</span></span>
        <span><Icon name="mic" /><span>{t("f3")}</span></span>
      </div>
      <div style={{ flex: 1 }} />
      <button className="btn primary block" onClick={() => (register.open(cash), void 0)}>{t(closed ? "openNew" : "openRegister")}</button>
    </div>
  );
}
