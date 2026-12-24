import { bookDocument } from "@/domain/booking";
import { ADJUST, CREDIT, DOC_MODES, docTotal, type DocDraft, type DocMode } from "@/domain/documents";
import { referenceFor } from "@/domain/payment";
import type { PaymentMethod, TxRecord } from "@/domain/types";
import { txFromPurchase } from "@/data/mappers";
import type { OrderRepository, PurchaseApi, PurchaseBody, ReturnGateway } from "@/data/ports";
import { addDays, isoOf, todayIso } from "@/core/util/dates";
import { payOff } from "@/core/util/money";

export type Refresh = "products" | "customers" | "suppliers" | "orders";

export interface SaveOutcome {
  /** A receipt to show, if the document has one. */
  receipt: TxRecord | null;
  /** Translation key of the confirmation message. */
  messageKey: string;
  refresh: Refresh[];
}

export interface SaveContext {
  methods: PaymentMethod[];
}

/** Saves a finished document draft. One implementation per document kind, chosen by mode (open for new kinds, closed for change). */
export interface DocumentSaver {
  save(draft: DocDraft, ctx: SaveContext): Promise<SaveOutcome>;
}

const positive = (d: DocDraft) => d.lines.filter((l) => l.qty > 0);

export class PurchaseSaver implements DocumentSaver {
  constructor(private readonly api: PurchaseApi) {}

  async save(draft: DocDraft, ctx: SaveContext): Promise<SaveOutcome> {
    const method = ctx.methods.find((m) => m.id === draft.method);
    const lines = positive(draft);
    // Reuse the draft's keys on every attempt, so a retry never records the purchase twice.
    const attempt = { createKey: draft.key, postKey: draft.postKey, draftId: draft.draftId };
    let purchase;
    if (draft.orderId) {
      const bill = attempt.draftId ? await this.api.get(attempt.draftId) : await this.api.billOrder(draft.orderId, draft.key);
      attempt.draftId = bill.id;
      purchase = bill.status === "posted" ? bill : await this.api.post(bill.id, this.payments(draft, method, bill.grandTotal), attempt.postKey);
    } else {
      const body = (): PurchaseBody => ({ supplierId: draft.party!.id, warehouseId: null, date: todayIso(), dueDate: null, supplierInvoiceNumber: null, supplierInvoiceDate: null, pricesIncludeTax: null, landedCost: 0, notes: null, lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.qty, unitPrice: l.price, discount: 0, serials: null, unitId: null })), postNow: false, payments: null });
      purchase = await bookDocument(this.api, attempt, body, (total) => this.payments(draft, method, total));
    }
    return { receipt: txFromPurchase(purchase, method?.name ?? "", new Date()), messageKey: "tPurchase", refresh: ["suppliers", "orders", "products"] };
  }

  /** "Paid in full" means the server's grand total (it adds tax), not the sum of the lines. */
  private payments(d: DocDraft, method: PaymentMethod | undefined, grandTotal: number) {
    if (!method || d.method === CREDIT) return null;
    const amount = d.paid === null ? grandTotal : payOff(d.paid, grandTotal);
    return amount > 0 ? [{ paymentMethodId: method.id, moneyAccountId: null, amount, reference: referenceFor(method, d.reference) }] : null;
  }
}

export class OrderSaver implements DocumentSaver {
  constructor(private readonly orders: OrderRepository) {}

  async save(draft: DocDraft): Promise<SaveOutcome> {
    await this.orders.place({
      supplierId: draft.party!.id,
      expected: isoOf(addDays(draft.etaDays)),
      note: draft.note,
      lines: positive(draft).map((l) => ({ variantId: l.variantId, quantity: l.qty, unitPrice: l.price })),
      key: draft.key,
    });
    return { receipt: null, messageKey: "tPO", refresh: ["orders"] };
  }
}

const REASON_TEXT: Record<string, string> = { rsDefect: "Defective", rsWrong: "Wrong item", rsMind: "Changed mind", rsDamaged: "Damaged", rsExcess: "Excess stock" };

export class ReturnSaver implements DocumentSaver {
  constructor(private readonly gateway: ReturnGateway, private readonly isPurchase: boolean) {}

  async save(draft: DocDraft, ctx: SaveContext): Promise<SaveOutcome> {
    const lines = positive(draft);
    const refundMethodId = draft.method === ADJUST ? null : draft.method;
    const created = await this.gateway.create({
      sourceId: draft.source!.id,
      reason: REASON_TEXT[draft.reason ?? ""] ?? draft.reason ?? "",
      refundMethodId,
      refundReference: referenceFor(ctx.methods.find((m) => m.id === refundMethodId), draft.reference),
      lines: lines.map((l) => ({ lineId: l.lineId!, quantity: l.qty, restock: this.isPurchase ? true : draft.restock })),
      key: draft.key,
    });
    const type = this.isPurchase ? "preturn" : "sreturn";
    return {
      receipt: { type, id: created.id, party: draft.source!.party, amount: created.total ?? docTotal(draft), method: "", ref: created.number, ts: new Date(), reason: draft.reason ?? undefined, lines: lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price })) },
      messageKey: this.isPurchase ? "tPRetOk" : "tSRetOk",
      refresh: ["products", this.isPurchase ? "suppliers" : "customers"],
    };
  }
}

export type DocumentSavers = Record<DocMode, DocumentSaver>;
export const isReturnMode = (mode: DocMode) => DOC_MODES[mode].isReturn;
