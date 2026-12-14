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
