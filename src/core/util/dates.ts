import { getDigitLanguage, localDigits } from "./digits";

const pad = (n: number) => String(n).padStart(2, "0");

/** yyyy-mm-dd in the device's local time (what the API's DateOnly fields expect). */
export const isoOf = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayIso = (): string => isoOf(new Date());

export function addDays(n: number, from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + n);
  d.setHours(10, 0, 0, 0);
  return d;
}

/** A DateOnly string from the API as a local date (no time zone shift). */
export function parseDay(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

const localeOf = () => (getDigitLanguage() === "bn" ? "bn-BD" : "en-US");

export const formatTime = (d: Date) => localDigits(d.toLocaleTimeString(localeOf(), { hour: "numeric", minute: "2-digit" }));
export const formatDate = (d: Date) => localDigits(d.toLocaleDateString(localeOf(), { day: "2-digit", month: "short", year: "numeric" }));
