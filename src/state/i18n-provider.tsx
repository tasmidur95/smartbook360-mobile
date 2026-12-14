"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { messages, type Lang } from "@/i18n/messages";
import { localDigits, setDigitLanguage } from "@/core/util/digits";
import { LocalKeyValueStore } from "@/core/util/storage";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

interface I18n {
  lang: Lang;
  t: Translate;
  setLang: (l: Lang) => void;
  toggle: () => void;
}

const I18nContext = createContext<I18n | null>(null);
const KEY = "sb2.lang";

export const translate = (lang: Lang, key: string, vars?: Record<string, string | number>): string => {
  let s = messages[lang][key] ?? messages.en[key] ?? key;
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, typeof vars[k] === "number" ? localDigits(vars[k]) : String(vars[k]));
  return s;
};

/** Bangla first (the shop owner's language), English on request; the choice is remembered on the device. */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");
  useEffect(() => {
    const saved = new LocalKeyValueStore().get(KEY);
    if (saved === "en" || saved === "bn") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    new LocalKeyValueStore().set(KEY, l);
  }, []);
  // Set during render so every formatMoney / number call in this pass already uses the right digits.
  setDigitLanguage(lang);
  const value = useMemo<I18n>(() => ({ lang, setLang, toggle: () => setLang(lang === "bn" ? "en" : "bn"), t: (k, v) => translate(lang, k, v) }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const c = useContext(I18nContext);
  if (!c) throw new Error("I18nProvider is missing");
  return c;
}
