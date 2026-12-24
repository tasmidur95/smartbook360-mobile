/** Backend URLs the app calls (mirrors the API's ApiRoutes; same contract as smart-book360-mobile). */
const API = "/api/v1";
const id = (base: string) => (value: string) => `${API}/${base}/${encodeURIComponent(value)}`;

export const Endpoints = {
  authPrefix: `${API}/auth/`,
  auth: { login: `${API}/auth/login`, refresh: `${API}/auth/refresh`, logout: `${API}/auth/logout`, me: `${API}/auth/me` },
  dashboard: `${API}/dashboard`,
  sales: { base: `${API}/sales`, item: id("sales"), post: (value: string) => `${API}/sales/${encodeURIComponent(value)}/post` },
  purchases: { base: `${API}/purchases`, item: id("purchases"), post: (value: string) => `${API}/purchases/${encodeURIComponent(value)}/post` },
  customers: `${API}/customers`,
  suppliers: `${API}/suppliers`,
  /** The API lists only items due on or before `on` (default today), so ask for everything still open. */
  partyDue: (kind: "customer" | "supplier") => `${API}/parties/${kind}/due?on=2099-12-31`,
  organization: `${API}/organization`,
  taxProfiles: `${API}/tax-profiles`,
  taxRates: `${API}/tax-rates`,
  paymentMethods: `${API}/payment-methods`,
  payments: { base: `${API}/payments`, receive: `${API}/payments/receive`, pay: `${API}/payments/pay` },
  expenses: `${API}/expenses`,
  expenseCategories: `${API}/expense-categories`,
  variants: `${API}/product-variants`,
  stockLevels: `${API}/stock/levels`,
  stockAdjustments: `${API}/stock-adjustments`,
  warehouses: `${API}/warehouses`,
  moneySummary: `${API}/money/summary`,
  moneyBook: (accountId: string) => `${API}/money/money-accounts/${encodeURIComponent(accountId)}/book`,
  purchaseOrders: {
    base: `${API}/purchase-orders`,
    item: id("purchase-orders"),
    placeOrder: (value: string) => `${API}/purchase-orders/${encodeURIComponent(value)}/place-order`,
    cancel: (value: string) => `${API}/purchase-orders/${encodeURIComponent(value)}/cancel`,
    bill: (value: string) => `${API}/purchase-orders/${encodeURIComponent(value)}/bill`,
  },
  saleReturns: `${API}/sale-returns`,
  purchaseReturns: `${API}/purchase-returns`,
} as const;
