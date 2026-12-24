import { todayIso } from "@/core/util/dates";
import { newId } from "@/core/util/id";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { ifForbidden, listAll } from "@/core/http/paging";
import type { PurchaseOrderDto, PurchaseOrderListItemDto } from "./dto";
import { orderFromListItem } from "./mappers";
import type { OrderRepository } from "./ports";

export class ApiOrderRepository implements OrderRepository {
  constructor(private readonly http: HttpClient) {}

  async list() {
    const all = await listAll<PurchaseOrderListItemDto>(this.http, Endpoints.purchaseOrders.base, { filters: [["stage", "eq", "order"]], sortBy: "date", sortDirection: "desc" }, 1).catch(ifForbidden<PurchaseOrderListItemDto[]>([]));
    return all.map(orderFromListItem);
  }

  async lines(orderId: string) {
    const o = await this.http.get<PurchaseOrderDto>(Endpoints.purchaseOrders.item(orderId));
    return { supplierId: o.supplierId, lines: o.lines.map((l) => ({ variantId: l.variantId, name: l.description, qty: l.quantity, price: l.unitPrice })) };
  }

  async place(i: Parameters<OrderRepository["place"]>[0]) {
    const order = await this.http.post<{ id: string }>(
      Endpoints.purchaseOrders.base,
      { kind: "order", supplierId: i.supplierId, warehouseId: null, date: todayIso(), expectedDate: i.expected, notes: i.note || null, lines: i.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity, unitPrice: l.unitPrice, discount: 0 })) },
      i.key,
    );
    await this.http.post(Endpoints.purchaseOrders.placeOrder(order.id), { supplierId: i.supplierId }, newId());
  }

  async cancel(orderId: string) {
    await this.http.post(Endpoints.purchaseOrders.cancel(orderId), { reason: "Cancelled from mobile" }, newId());
  }
}
