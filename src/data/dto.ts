/** Shapes of API responses the app reads (only the fields it uses). */

export interface StockLevelDto {
  variantId: string;
  productName: string;
  variantName: string | null;
  sku: string;
  barcode: string | null;
  categoryName: string | null;
  brandName: string | null;
  onHand: number;
  available: number;
  averageCost: number;
  salePrice: number;
  isLow: boolean;
  minimumStock?: number;
  reorderLevel?: number;
  taxProfileId?: string | null;
  /** The product has no VAT choice yet, so the API refuses to sell it. */
  taxMissing?: boolean;
}

export interface VariantDto {
  variantId: string;
  productName: string;
  variantName: string | null;
  sku: string;
  barcode: string | null;
  brandName: string | null;
  salePrice: number;
  purchasePrice: number;
}

export interface TaxProfileDto {
  id: string;
  rates: { taxCode: string; sequence: number; isCompound: boolean; currentRate: number | null }[];
}

export interface TaxRateDto {
  code: string;
  taxKind?: string;
  appliesTo: "output" | "input" | "both";
  isActive: boolean;
}

export interface OrganizationDto {
  vatRegistered?: boolean;
  pricesIncludeTax: boolean;
  moneyPrecision: number | null;
}

export interface PartyDto {
  id: string;
  name: string;
  phone: string | null;
}

export interface DueItemDto {
  partyId: string;
  partyName: string;
  open: number;
  number?: string;
  dueDate?: string;
  daysOverdue?: number;
}

export interface PaymentMethodDto {
  id: string;
  name: string;
  kind: "cash" | "bank_transfer" | "card" | "mobile_wallet" | "cheque" | "other";
  moneyAccountId: string;
  requiresReference: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface SaleLineDto {
  id: string;
  variantId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  returnedQuantity?: number;
}

export interface SaleDto {
  id: string;
  invoiceNumber: string | null;
  customerName: string;
  customerPhone: string | null;
  date: string;
  status: string;
  grandTotal: number;
  amountSettled: number;
  amountDue: number;
  invoiceDiscount: number;
  discountTotal: number;
  lines: SaleLineDto[];
}

export interface SaleListItemDto {
  id: string;
  invoiceNumber: string | null;
  customerName: string;
  date: string;
  paymentStatus: string;
  grandTotal: number;
  amountDue: number;
}

export interface PurchaseDto {
  id: string;
  number: string | null;
  supplierName: string;
  date: string;
  status: string;
  grandTotal: number;
  amountSettled: number;
  amountDue: number;
  discountTotal?: number;
  lines: SaleLineDto[];
}

export interface PurchaseListItemDto {
  id: string;
  number: string | null;
  supplierName: string;
  date: string;
  grandTotal: number;
  amountDue: number;
}

export interface DashboardDto {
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
  recentSales: { id: string; invoiceNumber: string | null; customerName: string; date: string; total: number; paymentStatus: string }[];
  recentPayments: { id: string; number: string | null; direction: "in" | "out"; partyName: string; date: string; amount: number }[];
}

export interface PaymentDto {
  id: string;
  number: string | null;
  direction: "in" | "out";
  partyType?: "customer" | "supplier";
  partyName: string;
  date: string;
  paymentMethodName?: string;
  amount: number;
}

export interface ExpenseDto {
  id: string;
  number: string | null;
  date: string;
  totalAmount?: number;
  amount?: number;
  payee?: string | null;
  expenseCategoryName?: string | null;
  description?: string | null;
}

export interface ReturnListItemDto {
  id: string;
  number: string | null;
  date: string;
  grandTotal?: number;
  customerName?: string;
  supplierName?: string;
}

export interface MoneySummaryDto {
  accounts: { moneyAccountId: string; kind: string }[];
}

export interface MoneyBookDto {
  totalIn: number;
  totalOut: number;
}

export interface WarehouseDto {
  id: string;
  isDefault: boolean;
  isActive: boolean;
}

export interface ExpenseCategoryDto {
  id: string;
  name: string;
  isActive: boolean;
}

export interface PurchaseOrderListItemDto {
  id: string;
  number: string | null;
  supplierName: string | null;
  date: string;
  expectedDate: string | null;
  status: string;
  estimatedTotal: number;
}

export interface PurchaseOrderDto {
  id: string;
  supplierId: string | null;
  lines: { variantId: string; description: string; quantity: number; unitPrice: number }[];
}
