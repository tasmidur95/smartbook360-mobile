"use client";

import { useState, type FormEvent } from "react";
import { env } from "@/core/config/env";
import { errorMessage } from "@/core/http/api-error";
import type { TenantOption } from "@/core/auth/session";
import { monogram } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { useSession } from "@/state/session-provider";
import { Icon } from "../common/icon";
import { Tile } from "../common/primitives";

/** Public demo sign-ins created by the API's demo seeder (smartbook360-api/src/seed). Their password is public on purpose. */
const DEMO_PASSWORD = "12345678";
const demoEmail = (login: string, shop?: string) => `${login}@${shop ? `${shop}.` : ""}${env.demoEmailDomain}`;
const DEMO_USERS = [[demoEmail("owner"), "demoOwner", "store"], [demoEmail("accountant"), "demoAccountant", "chart"], [demoEmail("cashier"), "demoCashier", "cart"],
  // Other target businesses (created by the API's shop seeders); the label is shown as is, in both languages.
  [demoEmail("owner", "plastic"), "Plastic shop", "box"], [demoEmail("owner", "sanitary"), "Sanitary & tiles", "tag"],
  [demoEmail("owner", "fishfeed"), "Fish feed & medicine", "chart"], [demoEmail("owner", "general"), "General store", "store"]] as const;

export function LoginScreen({ hidden }: { hidden: boolean }) {
  const { t, toggle } = useI18n();
  const { login } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenants, setTenants] = useState<TenantOption[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent | null, tenantId?: string, credentials?: { email: string; password: string }) => {
    e?.preventDefault();
    setError("");
    setBusy(true);
    try {
      const r = await login((credentials?.email ?? email).trim(), credentials?.password ?? password, tenantId);
      setTenants(r.tenants);
      if (!r.tenants) setPassword("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div id="login" className={hidden ? "off" : ""}>
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="langbtn" onClick={toggle}>{t("langSwitch")}</button>
      </div>
      <h1 style={{ marginTop: 12 }}>{t("loginT")}</h1>
      <p className="lead">{t("loginLead")}</p>
      <form onSubmit={(e) => void submit(e)} style={{ marginTop: 24, display: "grid", gap: 14 }}>
        <label className="field"><span>{t("email")}</span><input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@shop.com" /></label>
        <label className="field"><span>{t("password")}</span><input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></label>
        {tenants && (
          <div className="card list">
            <div className="sec-lbl" style={{ padding: "12px 14px 0", margin: 0 }}>{t("chooseShop")}</div>
            {tenants.map((x) => (
              <button key={x.tenantId} type="button" className="press" onClick={() => void submit(null, x.tenantId)}>
                <Tile>{monogram(x.name)}</Tile>
                <span className="grow"><span className="t" style={{ display: "block" }}>{x.name}</span></span>
                <Icon name="right" className="sm faint" />
              </button>
            ))}
          </div>
        )}
        <p className="warn-t" style={{ minHeight: 18 }}>{error}</p>
        <button className={`btn primary block ${busy ? "busy" : ""}`} type="submit">{busy ? t("signingIn") : t("signIn")}</button>
      </form>
      {env.demoLogin && (
        <section style={{ marginTop: 24 }} aria-label={t("demoUsers")}>
          <p className="sec-lbl" style={{ textAlign: "center", textTransform: "uppercase", letterSpacing: "0.04em" }}>{t("demoUsers")}</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
            {DEMO_USERS.map(([demoEmail, label, icon]) => (
              <button
                key={demoEmail}
                type="button"
                disabled={busy}
                className="card press"
                style={{ minHeight: 80, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 8, fontSize: 14, fontWeight: 500, opacity: busy ? 0.6 : 1 }}
                onClick={() => {
                  const credentials = { email: demoEmail, password: DEMO_PASSWORD };
                  setEmail(credentials.email);
                  setPassword(credentials.password);
                  void submit(null, undefined, credentials);
                }}
              >
                <Icon name={icon} />
                {t(label)}
              </button>
            ))}
          </div>
        </section>
      )}
      <div style={{ flex: 1 }} />
      <p className="faint" style={{ textAlign: "center", fontSize: 12 }}>SmartBook360 · v2.0</p>
    </div>
  );
}
