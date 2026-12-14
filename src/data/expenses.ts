import { todayIso } from "@/core/util/dates";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listAll } from "@/core/http/paging";
import type { ExpenseCategory } from "@/domain/types";
import type { ExpenseCategoryDto } from "./dto";
import type { ExpenseRepository } from "./ports";

export class ApiExpenseRepository implements ExpenseRepository {
  constructor(private readonly http: HttpClient) {}

  async categories(): Promise<ExpenseCategory[]> {
    const all = await listAll<ExpenseCategoryDto>(this.http, Endpoints.expenseCategories, { sortBy: "name" }, 1);
    return all.filter((c) => c.isActive).map((c) => ({ id: c.id, name: c.name }));
  }

  async record({ categoryId, amount, description, method, key }: Parameters<ExpenseRepository["record"]>[0]) {
    await this.http.post(
      Endpoints.expenses,
      { date: todayIso(), expenseCategoryId: categoryId, paymentMode: "paid", supplierId: null, payeeName: null, moneyAccountId: method.moneyAccountId, paymentMethodId: method.id, amount, amountIncludesTax: false, taxRateId: null, reference: null, description },
      key,
    );
  }
}
