"use client";

import { useState } from "react";
import { toBanglaDigits, toEnglishDigits } from "@/core/util/digits";
import { useI18n } from "@/state/i18n-provider";
import { useLayers } from "@/state/layers-provider";
import { Sheet } from "../common/layers";

/** Type a number in either digits and see it in both: 1250 ⇄ ১২৫০. */
export function NumberSheet() {
  const { t } = useI18n();
  const layers = useLayers();
  const [text, setText] = useState("");
  const english = toEnglishDigits(text);
  const bangla = toBanglaDigits(english);

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      layers.toast(t("nCopied"));
    } catch {
      layers.toast(value);
    }
  };

  const row = (label: string, value: string) => (
    <div className="card" style={{ padding: 14, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
      <span>
        <span className="muted" style={{ display: "block", fontSize: 12 }}>{label}</span>
        <b className="amt" style={{ fontSize: 22 }}>{value || "—"}</b>
      </span>
      <button className="btn sm dark" disabled={!value} onClick={() => void copy(value)}>{t("nCopy")}</button>
    </div>
  );

  return (
    <Sheet id="s-num" title={t("nConv")} subtitle={t("nConvHint")}>
      <label className="field">
        <span>{t("nType")}</span>
        <input className="input big amt" inputMode="decimal" value={text} placeholder="১২৫০ / 1250" onChange={(e) => setText(e.target.value)} />
      </label>
      {row(t("nBangla"), bangla)}
      {row(t("nEnglish"), english)}
    </Sheet>
  );
}
