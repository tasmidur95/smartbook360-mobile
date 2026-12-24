/** One open invoice (customer) or bill (supplier) with the day it falls due. */
export interface DueDoc {
  kind: "customer" | "supplier";
  partyId: string;
  partyName: string;
  number: string;
  /** yyyy-mm-dd */
  dueDate: string;
  open: number;
  daysOverdue: number;
}

/** The built-in walk-in customer: a sale to it sends no customer id. */
export const WALK_IN_ID = "walk-in";

export interface Product {
  id: string; // the variant id
  sku: string;
  barcode: string | null;
  name: string;
  brand: string;
  category: string;
  price: number;
  cost: number;
  /** null when the user can't see stock or the item isn't stock-tracked. */
  stock: number | null;
  low: boolean;
  /** At or below this many the item counts as low (0 = no limit set). */
  lowAt?: number;
  taxProfileId?: string | null;
  /** No VAT choice (taxed, zero-rated or exempt) yet: the API refuses to sell it. */
  taxMissing?: boolean;
}

export interface Party {
  id: string;
  name: string;
  phone: string;
  /** Customer: what they owe the shop. Supplier: what the shop owes them. */
  due: number;
}

export const isWalkIn = (p: Party | null | undefined): boolean => !p || p.id === WALK_IN_ID;
export const WALK_IN: Party = { id: WALK_IN_ID, name: "Walk-in", phone: "", due: 0 };

export type PaymentKind = "cash" | "bank_transfer" | "card" | "mobile_wallet" | "cheque" | "other";

export interface PaymentMethod {
  id: string;
  name: string;
  kind: PaymentKind;
  moneyAccountId: string;
  /** The API refuses a payment with this method unless it has a transaction reference. */
  requiresReference: boolean;
}

export interface ExpenseCategory {
  id: string;
  name: string;
}

export type StockState = "in" | "low" | "out";

export type TxType = "sale" | "receipt" | "preturn" | "expense" | "purchase" | "sreturn" | "spay" | "refundOut" | "refundIn";

export interface TxLine {
  name: string;
  qty: number;
  price: number;
  total?: number;
}

/** One thing that happened: a sale, a purchase, a collection… Used by the activity list, the report and the receipt. */
export interface TxRecord {
  type: TxType;
  id?: string;
  party: string;
  amount: number;
  /** A payment method name, or "Due" / "Credit". Empty when unknown. */
  method: string;
  ref: string;
  ts: Date;
  /** The API gave only a date, not a time. */
  dateOnly?: boolean;
  lines?: TxLine[];
  discount?: number;
  /** VAT charged on top of the lines (nothing when the prices already include it). */
  tax?: number;
  paid?: number;
  due?: number;
  phone?: string;
  /** Translation key of a return reason. */
  reason?: string;
}

export interface Dashboard {
  todaySales: number;
  todayPurchases: number;
  todayExpenses: number;
  monthSales: number;
  monthGrossProfit: number;
  monthExpenses: number;
  monthNetProfit: number;
  cashBalance: number;
  bankBalance: number;
  walletBalance: number;
  customerDue: number;
  supplierDue: number;
  recent: TxRecord[];
}

export interface WeekSales {
  /** The six days before today, oldest first. */
  previous: number[];
  today: number;
  todayCount: number;
}

export interface PurchaseOrderLine {
  variantId: string;
  name: string;
  qty: number;
  price: number;
}

export interface PurchaseOrder {
  id: string;
  ref: string;
  supplierId: string | null;
  supplier: string;
  total: number;
  expected: Date | null;
  status: string;
  date: Date;
  lines: PurchaseOrderLine[] | null;
}

export const isOpenOrder = (o: Pick<PurchaseOrder, "status">): boolean => ["ordered", "draft", "submitted", "approved"].includes(o.status.toLowerCase());

export interface CashToday {
  in: number;
  out: number;
}

export interface DayReport {
  rows: TxRecord[];
  collectedByMethod: Record<string, number>;
  grossSales: number;
  salesReturns: number;
  purchases: number;
  purchaseReturns: number;
  expenses: number;
  collections: number;
  supplierPayments: number;
}

/** A posted sale or purchase a return is made against. */
export interface ReturnSource {
  id: string;
  number: string;
  party: string;
  total: number;
  amountDue: number;
  /** `unitPrice` is what one piece is worth on the return: after discount, with VAT. */
  lines: { variantId: string; lineId: string; name: string; unitPrice: number; max: number }[];
}
