import { localDigits, toEnglishDigits } from "./digits";

/** Taka with Indian digit grouping, e.g. ৳1,23,456 (negatives with a real minus sign). */
export function formatMoney(n: number): string {
  const v = Math.round(Number.isFinite(n) ? n : 0);
  return localDigits((v < 0 ? "−" : "") + "৳" + Math.abs(v).toLocaleString("en-IN"));
}

/** Digits only, as a whole number: what a money field holds. Bangla digits (১২৩) count the same as 123. */
export function parseAmount(value: string | number): number {
  return parseInt(toEnglishDigits(value).replace(/[^\d]/g, ""), 10) || 0;
}

export const groupDigits = (n: number): string => (n ? localDigits(n.toLocaleString("en-IN")) : "");

export function compactMoney(v: number): string {
  if (v >= 100000) return localDigits((v / 100000).toFixed(v % 100000 ? 1 : 0)) + "L";
  if (v >= 1000) return localDigits(Math.round(v / 1000)) + "k";
  return localDigits(v);
}

export const sum = <T,>(items: readonly T[], pick: (item: T) => number): number => items.reduce((s, x) => s + pick(x), 0);

/** Two-letter badge text from a name ("Anker Distribution" → "AD"). */
export function monogram(name: string): string {
  const letters = name
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return letters || "•";
}
