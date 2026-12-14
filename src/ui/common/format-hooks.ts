"use client";

import { formatDate, formatTime } from "@/core/util/dates";
import { formatMoney } from "@/core/util/money";
import { useI18n } from "@/state/i18n-provider";
import { messages } from "@/i18n/messages";

/** Words in a method's name (any case, spaces ignored) → the message that names it. First match wins. */
const METHOD_WORDS: [RegExp, string][] = [
  [/bkash|বিকাশ/, "mBkash"],
  [/nagad/, "mNagad"],
  [/rocket/, "mRocket"],
  [/card/, "mCard"],
  [/cheque|check/, "mCheque"],
  [/bank|a\/c|account/, "mBank"],
  [/wallet|mobile/, "mWallet"],
  [/cash|drawer/, "mCash"],
];
const KIND_KEY: Record<string, string> = { cash: "mCash", card: "mCard", bank_transfer: "mBank", mobile_wallet: "mWallet", cheque: "mCheque", other: "mOther" };

/**
 * A payment method for display. "Cash", "Card", "bKash"… (by name, or by kind when the name says nothing) are shown in the
 * shop's language; "Due" / "Credit" are translated; any other shop-defined name stays as typed.
 */
export function useMethodLabel() {
  const { t } = useI18n();
  return (name: string, kind?: string) => {
    if (!name) return name;
    const plain = name.toLowerCase();
    if (messages.en[plain] !== undefined) return t(plain);
    const compact = plain.replace(/\s+/g, "");
    const hit = METHOD_WORDS.find(([re]) => re.test(compact));
    if (hit) return t(hit[1]);
    return kind && KIND_KEY[kind] ? t(KIND_KEY[kind]) : name;
  };
}

export const useFormat = () => ({ money: formatMoney, time: formatTime, date: formatDate });
