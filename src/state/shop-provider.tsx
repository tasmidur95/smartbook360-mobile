"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Permission } from "@/core/auth/session";
import { keepFound, mergeProducts as mergeInto } from "@/domain/stock";
import type { TaxSetup } from "@/domain/tax";
import { WALK_IN, type CashToday, type Dashboard, type ExpenseCategory, type Party, type PaymentMethod, type Product, type PurchaseOrder, type WeekSales } from "@/domain/types";
import type { Refresh } from "@/services/document-savers";
import { useServices } from "./services-context";
import { useSession } from "./session-provider";

export interface ShopData {
  products: Product[];
  /** Includes the walk-in customer first. */
  customers: Party[];
  suppliers: Party[];
  methods: PaymentMethod[];
  /** null until loaded, or when the person may not see it: totals are then shown without VAT on top. */
  tax: TaxSetup | null;
  expenseCategories: ExpenseCategory[];
  dashboard: Dashboard | null;
  week: WeekSales;
  orders: PurchaseOrder[];
  cash: CashToday;
  syncedAt: Date | null;
  /** The first load is running. */
  loading: boolean;
  /** The last load failed because the server couldn't be reached. */
  offline: boolean;
}

interface ShopActions {
  /** Loads everything (after sign-in, or on "refresh"). Resolves to false when the server couldn't be reached. */
  loadAll: () => Promise<boolean>;
  /** Reloads only some parts (after a document changed them). */
  refresh: (parts: Refresh[]) => Promise<void>;
  /** Re-reads the figures that move with money (dashboard, week, balances, cash) a moment later. */
  refreshMoney: () => void;
  mergeProducts: (items: Product[]) => void;
  patchProduct: (id: string, patch: Partial<Product>) => void;
  addParty: (kind: "customer" | "supplier", party: Party) => void;
  setOrders: (orders: PurchaseOrder[]) => void;
  setOrderLines: (id: string, lines: PurchaseOrder["lines"], supplierId: string | null) => void;
  setCash: (cash: CashToday) => void;
  reset: () => void;
  findProduct: (id: string) => Product | undefined;
}

const EMPTY_WEEK: WeekSales = { previous: [0, 0, 0, 0, 0, 0], today: 0, todayCount: 0 };
const INITIAL: ShopData = { products: [], customers: [WALK_IN], suppliers: [], methods: [], tax: null, expenseCategories: [], dashboard: null, week: EMPTY_WEEK, orders: [], cash: { in: 0, out: 0 }, syncedAt: null, loading: false, offline: false };

/** A reloaded order list keeps the lines already read for orders that are still there. */
const keepLines = (fresh: PurchaseOrder[], old: PurchaseOrder[]): PurchaseOrder[] =>
  fresh.map((o) => {
    const known = old.find((x) => x.id === o.id);
    return known?.lines ? { ...o, lines: known.lines, supplierId: known.supplierId } : o;
  });

const ShopContext = createContext<(ShopData & ShopActions) | null>(null);

/** The shop's working data, loaded from the API through the injected repositories. */
export function ShopProvider({ children }: { children: ReactNode }) {
  const s = useServices();
  const { can } = useSession();
  const [data, setData] = useState<ShopData>(INITIAL);
  const moneyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const patch = useCallback((p: Partial<ShopData>) => setData((d) => ({ ...d, ...p })), []);

  const loaders = useMemo(
    () => ({
      products: async () => {
        const fresh = await s.catalog.load(can(Permission.InventoryView));
        setData((d) => ({ ...d, products: keepFound(fresh, d.products) }));
      },
      customers: async () => patch({ customers: [WALK_IN, ...(await s.customers.list())] }),
      suppliers: async () => patch({ suppliers: await s.suppliers.list() }),
      orders: async () => {
        const fresh = await s.orders.list();
        setData((d) => ({ ...d, orders: keepLines(fresh, d.orders) }));
      },
      methods: async () => patch({ methods: await s.methods.list() }),
      tax: async () => patch({ tax: await s.taxes.load() }),
      categories: async () => patch({ expenseCategories: await s.expenses.categories() }),
      week: async () => patch({ week: await s.reports.week() }),
      dashboard: async () => patch({ dashboard: await s.reports.dashboard() }),
      cash: async () => patch({ cash: await s.reports.cashToday() }),
    }),
    [s, can, patch],
  );

  const run = useCallback(async (names: (keyof typeof loaders)[]) => {
    const results = await Promise.allSettled(names.map((n) => loaders[n]()));
    const network = results.some((r) => r.status === "rejected" && (r.reason as { network?: boolean })?.network);
    patch({ offline: network });
    return !network;
  }, [loaders, patch]);

  const moneyParts = useCallback((): (keyof typeof loaders)[] => [...(can(Permission.ReportsView) ? (["dashboard"] as const) : []), ...(can(Permission.MoneyView) ? (["cash"] as const) : [])], [can]);

  const loadAll = useCallback(async () => {
    patch({ loading: true });
    const online = await run(["methods", "tax", "products", "customers", "suppliers", "categories", "orders", "week", ...moneyParts()]);
    // The time shown is the last time the figures really came from the server.
    patch(online ? { loading: false, syncedAt: new Date() } : { loading: false });
    return online;
  }, [run, moneyParts, patch]);

  const refresh = useCallback(
    async (parts: Refresh[]) => {
      const map: Record<Refresh, keyof typeof loaders> = { products: "products", customers: "customers", suppliers: "suppliers", orders: "orders" };
      await run([...new Set(parts)].map((p) => map[p]));
    },
    [run],
  );

  const refreshMoney = useCallback(() => {
    if (moneyTimer.current) clearTimeout(moneyTimer.current);
    moneyTimer.current = setTimeout(() => {
      void run(["week", "customers", "suppliers", ...moneyParts()]);
    }, 400);
  }, [run, moneyParts]);

  const actions = useMemo<Omit<ShopActions, "findProduct">>(
    () => ({
      loadAll,
      refresh,
      refreshMoney,
      mergeProducts: (items) => setData((d) => ({ ...d, products: mergeInto(d.products, items) })),
      patchProduct: (id, p) => setData((d) => ({ ...d, products: d.products.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
      addParty: (kind, party) => setData((d) => (kind === "customer" ? { ...d, customers: [...d.customers, party] } : { ...d, suppliers: [...d.suppliers, party] })),
      setOrders: (orders) => setData((d) => ({ ...d, orders: keepLines(orders, d.orders) })),
      setOrderLines: (id, lines, supplierId) => setData((d) => ({ ...d, orders: d.orders.map((o) => (o.id === id ? { ...o, lines, supplierId } : o)) })),
      setCash: (cash) => patch({ cash }),
      reset: () => setData(INITIAL),
    }),
    [loadAll, refresh, refreshMoney, patch],
  );
  const findProduct = useCallback((id: string) => data.products.find((p) => p.id === id), [data.products]);
  const value = useMemo(() => ({ ...data, ...actions, findProduct }), [data, actions, findProduct]);

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const c = useContext(ShopContext);
  if (!c) throw new Error("ShopProvider is missing");
  return c;
}
