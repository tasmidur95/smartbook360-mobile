import { todayIso } from "@/core/util/dates";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listPage } from "@/core/http/paging";
import type { ReturnSource } from "@/domain/types";
import type { PurchaseDto, PurchaseListItemDto, SaleDto, SaleListItemDto } from "./dto";
import type { ReturnGateway, ReturnInput } from "./ports";

interface Created {
  id: string;
  number: string | null;
  grandTotal?: number;
}

const POSTED = [["status", "eq", "posted"]] as const;

/** Sale returns and purchase returns are the same flow against different endpoints and fields; this class holds the difference. */
class ReturnApi implements ReturnGateway {
  constructor(
    private readonly http: HttpClient,
    private readonly side: "sale" | "purchase",
  ) {}

  private get isSale() {
    return this.side === "sale";
  }

  async sources() {
    if (this.isSale) {
      const rows = await listPage<SaleListItemDto>(this.http, Endpoints.sales.base, { pageSize: 25, filters: [...POSTED], sortBy: "date", sortDirection: "desc" });
      return rows.map((s) => ({ id: s.id, number: s.invoiceNumber || "—", party: s.customerName, date: s.date, total: s.grandTotal }));
    }
    const rows = await listPage<PurchaseListItemDto>(this.http, Endpoints.purchases.base, { pageSize: 25, filters: [...POSTED], sortBy: "date", sortDirection: "desc" });
    return rows.map((s) => ({ id: s.id, number: s.number || "—", party: s.supplierName, date: s.date, total: s.grandTotal }));
  }

  async source(id: string): Promise<ReturnSource> {
    const doc = this.isSale ? await this.http.get<SaleDto>(Endpoints.sales.item(id)) : await this.http.get<PurchaseDto>(Endpoints.purchases.item(id));
    const number = this.isSale ? (doc as SaleDto).invoiceNumber : (doc as PurchaseDto).number;
    const party = this.isSale ? (doc as SaleDto).customerName : (doc as PurchaseDto).supplierName;
    return {
      id: doc.id,
      number: number || "—",
      party,
      total: doc.grandTotal,
      amountDue: doc.amountDue,
      lines: doc.lines
        .map((l) => ({ variantId: l.variantId, lineId: l.id, name: l.description, unitPrice: l.quantity > 0 ? l.totalAmount / l.quantity : l.unitPrice, max: Math.max(0, l.quantity - (l.returnedQuantity ?? 0)) }))
        .filter((l) => l.max > 0),
    };
  }

  async create(i: ReturnInput) {
    const body = {
      [this.isSale ? "saleId" : "purchaseId"]: i.sourceId,
      date: todayIso(),
      reason: i.reason,
      settlement: i.refundMethodId === null ? (this.isSale ? "credit_to_account" : "debit_to_account") : "refund",
      lines: i.lines.map((l) => ({ documentLineId: l.lineId, quantity: l.quantity, serialIds: null, restock: l.restock, damaged: false })),
      refundPaymentMethodId: i.refundMethodId,
      refundMoneyAccountId: null,
      refundReference: i.refundReference,
      warehouseId: null,
    };
    const created = await this.http.post<Created>(this.isSale ? Endpoints.saleReturns : Endpoints.purchaseReturns, body, i.key);
    return { id: created.id, number: created.number || "—", total: created.grandTotal ?? null };
  }
}

export const saleReturns = (http: HttpClient): ReturnGateway => new ReturnApi(http, "sale");
export const purchaseReturns = (http: HttpClient): ReturnGateway => new ReturnApi(http, "purchase");
