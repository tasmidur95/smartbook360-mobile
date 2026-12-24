import type { PaymentInput } from "./booking";
import type { PaymentMethod } from "./types";

/** How the customer pays: a method (and what was handed over; null = exactly the total), or nothing now (all on due). */
export type SalePayment = { kind: "now"; method: PaymentMethod; tendered: number | null; reference: string | null } | { kind: "due" };

/** What is recorded as paid: the amount handed over, but never more than the total (the rest is change). */
export function paymentsFor(payment: SalePayment, grandTotal: number): PaymentInput[] | null {
  if (payment.kind === "due") return null;
  const handed = payment.tendered ?? grandTotal;
  const amount = Math.min(handed || grandTotal, grandTotal);
  if (amount <= 0) return null;
  return [{ paymentMethodId: payment.method.id, moneyAccountId: null, amount, reference: payment.reference }];
}

export const changeDue = (tendered: number, total: number): number => Math.max(tendered - total, 0);

/** Longest reference the API stores. */
export const REFERENCE_MAX = 100;

/** Card, mobile wallet, bank transfer, cheque…: everything but cash has a transaction number worth writing down. */
export const asksReference = (method: PaymentMethod | undefined): boolean => !!method && (method.requiresReference || method.kind !== "cash");

/** True when the method needs a reference and none is typed. */
export const referenceMissing = (method: PaymentMethod | undefined, reference: string): boolean => !!method?.requiresReference && !reference.trim();

/** What to send: the typed reference, or null when it is empty or the method has none. */
export const referenceFor = (method: PaymentMethod | undefined, reference: string): string | null => (asksReference(method) ? reference.trim() || null : null);
