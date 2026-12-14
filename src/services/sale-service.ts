import { bookDocument } from "@/domain/booking";
import { newAttempt, type BookingAttempt, type CartState, type CartTotals } from "@/domain/cart";
import { paymentsFor, type SalePayment } from "@/domain/payment";
import { isWalkIn, type TxRecord } from "@/domain/types";
import { txFromSale } from "@/data/mappers";
import type { SaleApi, SaleBody } from "@/data/ports";
import { todayIso } from "@/core/util/dates";

/** Books a cart as a posted sale (create draft, then post with the payment), retry-safe through the cart's attempt keys. */
export class SaleService {
  constructor(private readonly api: SaleApi) {}

  /** `attempt` is reused across retries of the same cart; the caller keeps it until the cart changes or the sale succeeds. */
  async book(cart: CartState, totals: CartTotals, payment: SalePayment, attempt: BookingAttempt = cart.attempt ?? newAttempt()): Promise<TxRecord> {
    const body = (): SaleBody => ({
      customerId: isWalkIn(cart.customer) ? null : cart.customer.id,
      warehouseId: null,
      date: todayIso(),
      dueDate: null,
      channel: "pos",
      pricesIncludeTax: null,
      invoiceDiscount: totals.discount,
      notes: null,
      lines: totals.lines.map((l) => ({ variantId: l.product.id, quantity: l.qty, unitPrice: l.product.price, discount: 0, serials: null, unitId: null })),
      postNow: false,
      payments: null,
    });
    const sale = await bookDocument(this.api, attempt, body, (total) => paymentsFor(payment, total));
    return { ...txFromSale(sale, payment.kind === "now" ? payment.method.name : "Due", new Date()) };
  }
}
