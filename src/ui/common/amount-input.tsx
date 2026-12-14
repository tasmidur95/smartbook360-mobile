"use client";

import { groupDigits, parseAmount } from "@/core/util/money";

/** A whole-taka field that groups digits as you type and reports the number. */
export function AmountInput({ value, onChange, big = true, id, placeholder = "৳ 0" }: { value: number; onChange: (n: number) => void; big?: boolean; id?: string; placeholder?: string }) {
  return <input id={id} className={`input ${big ? "big" : ""} amt`} inputMode="numeric" placeholder={placeholder} value={groupDigits(value)} onChange={(e) => onChange(parseAmount(e.target.value))} />;
}
