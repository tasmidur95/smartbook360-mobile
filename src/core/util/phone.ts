import { toEnglishDigits } from "./digits";

/** Normalizes a Bangladeshi phone number (01..., +8801..., 8801..., or Bangla digits) for WhatsApp wa.me links. */
export function formatBdPhoneForWa(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = toEnglishDigits(phone).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880") && digits.length >= 13) return digits;
  if (digits.startsWith("0") && digits.length === 11) return `88${digits}`;
  if (digits.startsWith("1") && digits.length === 10) return `880${digits}`;
  return digits;
}
