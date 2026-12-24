"use client";

import { REFERENCE_MAX, asksReference } from "@/domain/payment";
import type { PaymentMethod } from "@/domain/types";
import { useI18n } from "@/state/i18n-provider";

/** Transaction / reference number of a card, wallet or bank payment. Nothing for cash; required when the method says so. */
export function TxnRefField({ method, value, onChange }: { method: PaymentMethod | undefined; value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  if (!asksReference(method)) return null;
  const required = !!method?.requiresReference;
  return (
    <label className="field">
      <span>
        {t("txnRef")} {required ? <b style={{ color: "var(--rose)" }}>*</b> : `(${t("optionalW")})`}
      </span>
      <input className="input" value={value} maxLength={REFERENCE_MAX} autoComplete="off" autoCapitalize="characters" placeholder={t("txnRefHint")} aria-required={required} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
