import type { Dashboard, DayReport, DueDoc, ExpenseCategory, Party, PaymentMethod, Product, PurchaseOrder, ReturnSource, WeekSales, CashToday, TxRecord } from "@/domain/types";
import type { DocumentApi, PaymentInput } from "@/domain/booking";
import type { TaxSetup } from "@/domain/tax";
import type { SaleDto, PurchaseDto } from "./dto";

/** One way of listing sellable products (stock levels, or the plain item lookup). Open for new sources, closed for change. */
export interface ProductSource {
  list(): Promise<Product[]>;
  search(term: string): Promise<Product[]>;
  page(term: string, page: number): Promise<ProductPage>;
}

export interface ProductPage {
  items: Product[];
  hasMore: boolean;
}

export interface ProductCatalog {
  load(canViewStock: boolean): Promise<Product[]>;
  search(term: string): Promise<Product[]>;
  /** Lookups for the scanner / pickers must return stock-less items too, so they use the item lookup. */
  searchItems(term: string): Promise<Product[]>;
  /** The shop has more products than `load` brings, so lists must ask the server for the rest. */
  readonly isPartial: boolean;
  /** Products after the ones `load` brought; with a search term, all matches from the first page on. */
  more(term: string, page: number): Promise<ProductPage>;
}

export interface PartyDirectory {
  list(): Promise<Party[]>;
  create(name: string, phone: string | null): Promise<Party>;
}

/** Open invoices and bills by due date, for the schedule calendar. */
export interface DueSchedule {
  list(): Promise<DueDoc[]>;
}

export interface PaymentMethods {
  list(): Promise<PaymentMethod[]>;
}

export interface TaxSettings {
  load(): Promise<TaxSetup>;
}

export interface SettlementGateway {
  settle(partyId: string, methodId: string, amount: number, reference: string | null, key: string): Promise<void>;
}

export type SaleBody = {
  customerId: string | null;
  warehouseId: null;
  date: string;
  dueDate: null;
  channel: "pos";
  pricesIncludeTax: null;
  invoiceDiscount: number;
  notes: null;
  lines: { variantId: string; quantity: number; unitPrice: number; discount: 0; serials: null; unitId: null }[];
  postNow: false;
  payments: null;
};

export type PurchaseBody = {
  supplierId: string;
  warehouseId: null;
  date: string;
  dueDate: null;
  supplierInvoiceNumber: null;
  supplierInvoiceDate: null;
  pricesIncludeTax: null;
  landedCost: 0;
  notes: null;
  lines: { variantId: string; quantity: number; unitPrice: number; discount: 0; serials: null; unitId: null }[];
  postNow: false;
  payments: null;
};

export type SaleApi = DocumentApi<SaleBody, SaleDto>;
export type PurchaseApi = DocumentApi<PurchaseBody, PurchaseDto> & {
  /** Turns a placed purchase order into a draft bill. */
  billOrder(orderId: string, key: string): Promise<PurchaseDto>;
};

export interface DocumentReader {
  sale(id: string): Promise<SaleDto>;
  purchase(id: string): Promise<PurchaseDto>;
}

export interface ExpenseRepository {
  categories(): Promise<ExpenseCategory[]>;
  record(input: { categoryId: string; amount: number; description: string; method: PaymentMethod; key: string }): Promise<void>;
}

export interface StockAdjuster {
  defaultWarehouseId(): Promise<string | null>;
  adjust(input: { warehouseId: string; variantId: string; change: number; unitCost: number | null; reason: string; notes: string; key: string }): Promise<void>;
}

export interface OrderRepository {
  list(): Promise<PurchaseOrder[]>;
  lines(orderId: string): Promise<{ supplierId: string | null; lines: NonNullable<PurchaseOrder["lines"]> }>;
  place(input: { supplierId: string; expected: string; note: string; lines: { variantId: string; quantity: number; unitPrice: number }[]; key: string }): Promise<void>;
  cancel(orderId: string): Promise<void>;
}

export interface ReturnInput {
  sourceId: string;
  reason: string;
  /** null = credited against the balance instead of refunded. */
  refundMethodId: string | null;
  refundReference: string | null;
  lines: { lineId: string; quantity: number; restock: boolean }[];
  key: string;
}

export interface ReturnGateway {
  /** Recent posted documents that can be returned against. */
  sources(): Promise<{ id: string; number: string; party: string; date: string; total: number }[]>;
  source(id: string): Promise<ReturnSource>;
  create(input: ReturnInput): Promise<{ id: string; number: string; total: number | null }>;
}

export interface ReportRepository {
  dashboard(): Promise<Dashboard>;
  week(): Promise<WeekSales>;
  cashToday(): Promise<CashToday>;
  /** The newest records of every kind, for the live feed. */
  live(): Promise<TxRecord[]>;
  today(): Promise<DayReport>;
}

export type { PaymentInput, TxRecord };
