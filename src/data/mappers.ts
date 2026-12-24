import { parseDay } from "@/core/util/dates";
import type { Dashboard, PaymentMethod, Product, PurchaseOrder, TxRecord } from "@/domain/types";
import type { DashboardDto, DueItemDto, ExpenseDto, PaymentDto, PaymentMethodDto, PurchaseDto, PurchaseListItemDto, PurchaseOrderListItemDto, SaleDto, SaleListItemDto, StockLevelDto, VariantDto } from "./dto";

const nameOf = (product: string, variant: string | null) => product + (variant ? " · " + variant : "");

export function productFromLevel(l: StockLevelDto): Product {
  return {
    id: l.variantId,
    sku: l.sku,
    barcode: l.barcode,
    name: nameOf(l.productName, l.variantName),
    brand: l.brandName || l.productName,
    category: l.categoryName || "Other",
    price: l.salePrice,
    cost: l.averageCost || 0,
    stock: l.available ?? l.onHand,
    low: !!l.isLow,
    lowAt: Math.max(l.reorderLevel ?? 0, l.minimumStock ?? 0),
    taxProfileId: l.taxProfileId ?? null,
    taxMissing: l.taxMissing ?? false,
  };
}

export function productFromVariant(v: VariantDto): Product {
  return {
    id: v.variantId,
    sku: v.sku,
    barcode: v.barcode,
    name: nameOf(v.productName, v.variantName),
    brand: v.brandName || v.productName,
    category: "Other",
    price: v.salePrice,
    cost: v.purchasePrice || 0,
    stock: null,
    low: false,
  };
}

export const methodFromDto = (m: PaymentMethodDto): PaymentMethod => ({ id: m.id, name: m.name, kind: m.kind, moneyAccountId: m.moneyAccountId, requiresReference: m.requiresReference });

/** Total open amount per party from the per-invoice due list. */
export function dueByParty(items: DueItemDto[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const i of items) map.set(i.partyId, (map.get(i.partyId) ?? 0) + i.open);
  return map;
}

/** Just saved: with the time. Opened later: the API gives only the date. */
const moment = (date: string, now?: Date) => (now ? { ts: now } : { ts: parseDay(date), dateOnly: true });

/** Lines at their own price, and the VAT that comes on top of them after the discount (0 when the prices include it). */
function receiptLines(doc: Pick<SaleDto, "grandTotal" | "lines">, discount: number) {
  const lines = doc.lines.map((l) => ({ name: l.description, qty: l.quantity, price: l.unitPrice, total: l.quantity * l.unitPrice }));
  const tax = doc.grandTotal - (lines.reduce((s, l) => s + l.total, 0) - discount);
  return { lines, tax: tax >= 0.5 ? tax : 0 };
}

/** A posted sale as a receipt. `method` is what was paid with ("Due" when nothing was paid). */
export function txFromSale(s: SaleDto, method: string, now?: Date): TxRecord {
  const unpaid = s.amountSettled <= 0 && s.grandTotal > 0;
  // The API's discount total already contains the invoice discount.
  const discount = s.discountTotal || 0;
  return {
    type: "sale",
    id: s.id,
    party: s.customerName,
    amount: s.grandTotal,
    method: unpaid ? "Due" : method,
    ref: s.invoiceNumber || "—",
    ...moment(s.date, now),
    ...receiptLines(s, discount),
    discount,
    due: s.amountDue,
    paid: s.amountSettled,
    phone: s.customerPhone || "",
  };
}

export function txFromPurchase(p: PurchaseDto, method: string, now?: Date): TxRecord {
  const unpaid = p.amountDue > 0 && p.amountSettled <= 0;
  return {
    type: "purchase",
    id: p.id,
    party: p.supplierName,
    amount: p.grandTotal,
    paid: p.amountSettled,
    method: unpaid ? "Credit" : method,
    ref: p.number || "—",
    ...moment(p.date, now),
    ...receiptLines(p, p.discountTotal ?? 0),
    discount: p.discountTotal ?? 0,
  };
}

/** Money in from a customer is a collection and money out to a supplier a payment; the other way round it is a refund. */
const paymentType = (p: PaymentDto): TxRecord["type"] => (p.direction === "in" ? (p.partyType === "supplier" ? "refundIn" : "receipt") : p.partyType === "customer" ? "refundOut" : "spay");

export function txFromPayment(p: PaymentDto): TxRecord {
  return { type: paymentType(p), id: p.id, party: p.partyName, amount: p.amount, method: p.paymentMethodName ?? "", ref: p.number || "", ts: parseDay(p.date), dateOnly: true };
}

export function dashboardFromDto(d: DashboardDto): Dashboard {
  const recent: TxRecord[] = [
    ...d.recentSales.map((s): TxRecord => ({ type: "sale", id: s.id, party: s.customerName, amount: s.total, method: s.paymentStatus === "unpaid" ? "Due" : "", ref: s.invoiceNumber || "", ts: parseDay(s.date), dateOnly: true })),
    ...d.recentPayments.map(txFromPayment),
  ];
  recent.sort((a, b) => b.ts.getTime() - a.ts.getTime());
  const { recentSales: _s, recentPayments: _p, ...numbers } = d;
  void _s;
  void _p;
  return { ...numbers, recent: recent.slice(0, 8) };
}

export function orderFromListItem(o: PurchaseOrderListItemDto): PurchaseOrder {
  return {
    id: o.id,
    ref: o.number || "—",
    supplierId: null,
    supplier: o.supplierName || "—",
    total: o.estimatedTotal,
    expected: o.expectedDate ? parseDay(o.expectedDate) : null,
    status: o.status,
    date: parseDay(o.date),
    lines: null,
  };
}

/** A sale as a list row (no lines, no payment method: the list doesn't carry them). */
export const txFromSaleListItem = (s: SaleListItemDto): TxRecord => ({ type: "sale", id: s.id, party: s.customerName, amount: s.grandTotal, method: s.paymentStatus === "unpaid" ? "Due" : "", ref: s.invoiceNumber || "", ts: parseDay(s.date), dateOnly: true });

export const txFromPurchaseListItem = (p: PurchaseListItemDto): TxRecord => ({ type: "purchase", id: p.id, party: p.supplierName, amount: p.grandTotal, paid: p.grandTotal - p.amountDue, method: p.amountDue > 0 ? "Credit" : "", ref: p.number || "", ts: parseDay(p.date), dateOnly: true });

export const expenseAmount = (e: ExpenseDto): number => e.totalAmount ?? e.amount ?? 0;

export const txFromExpense = (e: ExpenseDto): TxRecord => ({ type: "expense", id: e.id, party: e.payee || e.expenseCategoryName || e.description || "Expense", amount: expenseAmount(e), method: "", ref: e.number || "", ts: parseDay(e.date), dateOnly: true });
