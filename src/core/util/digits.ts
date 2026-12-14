const BN = "০১২৩৪৫৬৭৮৯";

/** 123 → ১২৩ (only the digits 0-9; everything else is left alone). */
export const toBanglaDigits = (s: string | number): string => String(s).replace(/\d/g, (d) => BN[Number(d)]);

/** ১২৩ → 123 (Bangla digits only; Latin digits and text stay as they are). */
export const toEnglishDigits = (s: string | number): string => String(s).replace(/[০-৯]/g, (d) => String(BN.indexOf(d)));

let banglaDigits = true;

/** The shop's language decides which digits the screens show; the i18n provider calls this on every change. */
export const setDigitLanguage = (lang: "bn" | "en"): void => {
  banglaDigits = lang === "bn";
};

export const getDigitLanguage = (): "bn" | "en" => (banglaDigits ? "bn" : "en");

/** Digits as the shop owner reads them: Bangla in Bangla mode, Latin in English mode. */
export const localDigits = (s: string | number): string => (banglaDigits ? toBanglaDigits(s) : toEnglishDigits(s));
