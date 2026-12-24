import { isoOf, parseDay, todayIso } from "@/core/util/dates";
import { sum } from "@/core/util/money";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { ifForbidden, listAll, listPage } from "@/core/http/paging";
import type { Filter } from "@/core/http/query";
import type { CashToday, DayReport, TxRecord } from "@/domain/types";
import type { DashboardDto, ExpenseDto, MoneyBookDto, MoneySummaryDto, PaymentDto, PurchaseListItemDto, ReturnListItemDto, SaleListItemDto } from "./dto";
import { dashboardFromDto, expenseAmount, txFromExpense, txFromPayment, txFromPurchaseListItem, txFromSaleListItem } from "./mappers";
import type { ReportRepository } from "./ports";

/** Up to 2,000 records: a day or week that is cut off would show too little without saying so. */
const MAX_PAGES = 20;

const dateOnly = (r: Omit<TxRecord, "dateOnly" | "ts"> & { date: string }): TxRecord => {
  const { date, ...rest } = r;
  return { ...rest, ts: parseDay(date), dateOnly: true };
};

export class ApiReportRepository implements ReportRepository {
  constructor(private readonly http: HttpClient) {}

  async dashboard() {
    return dashboardFromDto(await this.http.get<DashboardDto>(Endpoints.dashboard));
  }

  async week() {
    const start = new Date();
    start.setDate(start.getDate() - 6);
    const rows = await listAll<SaleListItemDto>(this.http, Endpoints.sales.base, { filters: [["date", "gte", isoOf(start)], ["status", "eq", "posted"]], sortBy: "date", sortDirection: "desc" }, MAX_PAGES);
    const byDay = new Map<string, number>();
    for (const r of rows) byDay.set(r.date.slice(0, 10), (byDay.get(r.date.slice(0, 10)) ?? 0) + r.grandTotal);
    const previous: number[] = [];
    for (let i = 6; i >= 1; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      previous.push(byDay.get(isoOf(d)) ?? 0);
    }
    const today = todayIso();
    return { previous, today: byDay.get(today) ?? 0, todayCount: rows.filter((r) => r.date.slice(0, 10) === today).length };
  }

  /** Cash that came in and went out of the cash accounts today, from the money book. */
  async cashToday(): Promise<CashToday> {
    const summary = await this.http.get<MoneySummaryDto>(Endpoints.moneySummary);
    const d = todayIso();
    const books = await Promise.all(summary.accounts.filter((a) => a.kind === "cash").map((a) => this.http.get<MoneyBookDto>(`${Endpoints.moneyBook(a.moneyAccountId)}?from=${d}&to=${d}`)));
    return books.reduce<CashToday>((acc, b) => ({ in: acc.in + b.totalIn, out: acc.out + b.totalOut }), { in: 0, out: 0 });
  }

  /** The newest of each kind of record, interleaved (the lists carry dates, not times, so each kind is read newest-first by creation). */
  async live(): Promise<TxRecord[]> {
    const newest = <T,>(path: string, extra: Filter[] = []) => listPage<T>(this.http, path, { pageSize: 4, filters: extra, sortBy: "createdAt", sortDirection: "desc" }).catch(ifForbidden<T[]>([]));
    const posted: Filter = ["status", "eq", "posted"];
    const [sales, payments, expenses, purchases] = await Promise.all([
      newest<SaleListItemDto>(Endpoints.sales.base, [posted]),
      newest<PaymentDto>(Endpoints.payments.base),
      newest<ExpenseDto>(Endpoints.expenses),
      newest<PurchaseListItemDto>(Endpoints.purchases.base, [posted]),
    ]);
    const lanes = [sales.map(txFromSaleListItem), payments.map(txFromPayment), expenses.map(txFromExpense), purchases.map(txFromPurchaseListItem)];
    const out: TxRecord[] = [];
    for (let i = 0; i < 4; i++) for (const lane of lanes) if (lane[i]) out.push(lane[i]);
    return out;
  }

  async today(): Promise<DayReport> {
    const today: Filter = ["date", "eq", todayIso()];
    const list = <T,>(path: string, extra: Filter[] = []) => listAll<T>(this.http, path, { filters: [today, ...extra], sortBy: "date", sortDirection: "desc" }, MAX_PAGES).catch(ifForbidden<T[]>([]));
    const posted: Filter = ["status", "eq", "posted"];
    const [sales, purchases, expenses, payments, saleReturns, purchaseReturns] = await Promise.all([
      list<SaleListItemDto>(Endpoints.sales.base, [posted]),
      list<PurchaseListItemDto>(Endpoints.purchases.base, [posted]),
      list<ExpenseDto>(Endpoints.expenses),
      list<PaymentDto>(Endpoints.payments.base),
      list<ReturnListItemDto>(Endpoints.saleReturns),
      list<ReturnListItemDto>(Endpoints.purchaseReturns),
    ]);
    const rows: TxRecord[] = [
      ...sales.map(txFromSaleListItem),
      ...purchases.map(txFromPurchaseListItem),
      ...expenses.map(txFromExpense),
      ...payments.map(txFromPayment),
      ...saleReturns.map((r) => dateOnly({ type: "sreturn", id: r.id, party: r.customerName ?? "", amount: r.grandTotal ?? 0, method: "", ref: r.number || "", date: r.date })),
      ...purchaseReturns.map((r) => dateOnly({ type: "preturn", id: r.id, party: r.supplierName ?? "", amount: r.grandTotal ?? 0, method: "", ref: r.number || "", date: r.date })),
    ];
    const incoming = payments.filter((p) => p.direction === "in");
    const collectedByMethod: Record<string, number> = {};
    for (const p of incoming) collectedByMethod[p.paymentMethodName ?? "—"] = (collectedByMethod[p.paymentMethodName ?? "—"] ?? 0) + p.amount;
    return {
      rows,
      collectedByMethod,
      grossSales: sum(sales, (s) => s.grandTotal),
      salesReturns: sum(saleReturns, (r) => r.grandTotal ?? 0),
      purchases: sum(purchases, (p) => p.grandTotal),
      purchaseReturns: sum(purchaseReturns, (r) => r.grandTotal ?? 0),
      expenses: sum(expenses, expenseAmount),
      collections: sum(incoming, (p) => p.amount),
      supplierPayments: sum(payments.filter((p) => p.direction === "out"), (p) => p.amount),
    };
  }
}
