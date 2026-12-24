import { localDigits, toEnglishDigits } from "./digits";

/** Taka with Indian digit grouping, e.g. ৳1,23,456 (negatives with a real minus sign). */
export function formatMoney(n: number): string {
  const v = Math.round(Number.isFinite(n) ? n : 0);
  return localDigits((v < 0 ? "−" : "") + "৳" + Math.abs(v).toLocaleString("en-IN"));
}

/** A whole number: what a money field holds. Bangla digits (১২৩) count the same as 123, and paisa are dropped (333.33 → 333, never 33333). */
export function parseAmount(value: string | number): number {
  return parseInt(toEnglishDigits(value).split(".")[0].replace(/[^\d]/g, ""), 10) || 0;
}

export const groupDigits = (n: number): string => (n ? localDigits(n.toLocaleString("en-IN", { maximumFractionDigits: 2 })) : "");

/** The screens show whole taka, so two amounts that read the same count as the same. */
export const sameTaka = (a: number, b: number): boolean => Math.round(a) === Math.round(b);

/** What a typed amount pays of `owed`: never more, and all of it when the two read the same on screen (no paisa are left over). */
export const payOff = (typed: number, owed: number): number => (typed >= owed || sameTaka(typed, owed) ? owed : typed);

export function compactMoney(v: number): string {
  if (v >= 100000) return localDigits((v / 100000).toFixed(v % 100000 ? 1 : 0)) + "L";
  if (v >= 1000) return localDigits(Math.round(v / 1000)) + "k";
  return localDigits(v);
}

export const sum = <T,>(items: readonly T[], pick: (item: T) => number): number => items.reduce((s, x) => s + pick(x), 0);

/** First grapheme cluster of a word (keeps Bangla conjuncts/kars intact). */
function firstGrapheme(word: string): string {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const it = new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(word)[Symbol.iterator]();
    return it.next().value?.segment ?? "";
  }
  return Array.from(word)[0] ?? "";
}

/** Two-character badge text from a name ("Anker Distribution" → "AD", "রহিম স্টোর" → "রস"). */
export function monogram(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{M}\p{N} ]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "•";
  return words
    .slice(0, 2)
    .map(firstGrapheme)
    .join("")
    .toUpperCase();
}
