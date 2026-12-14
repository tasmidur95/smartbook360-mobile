import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import type { PaymentInput } from "@/domain/booking";
import type { PurchaseDto, SaleDto } from "./dto";
import type { DocumentReader, PurchaseApi, PurchaseBody, SaleApi, SaleBody } from "./ports";

export class SaleRepository implements SaleApi {
  constructor(private readonly http: HttpClient) {}
  create(body: SaleBody, key: string) {
    return this.http.post<SaleDto>(Endpoints.sales.base, body, key);
  }
  get(id: string) {
    return this.http.get<SaleDto>(Endpoints.sales.item(id));
  }
  post(id: string, payments: PaymentInput[] | null, key: string) {
    return this.http.post<SaleDto>(Endpoints.sales.post(id), payments, key);
  }
}

export class PurchaseRepository implements PurchaseApi {
  constructor(private readonly http: HttpClient) {}
  create(body: PurchaseBody, key: string) {
    return this.http.post<PurchaseDto>(Endpoints.purchases.base, body, key);
  }
  get(id: string) {
    return this.http.get<PurchaseDto>(Endpoints.purchases.item(id));
  }
  post(id: string, payments: PaymentInput[] | null, key: string) {
    return this.http.post<PurchaseDto>(Endpoints.purchases.post(id), payments, key);
  }
  billOrder(orderId: string, key: string) {
    return this.http.post<PurchaseDto>(Endpoints.purchaseOrders.bill(orderId), {}, key);
  }
}

export class DocumentLookup implements DocumentReader {
  constructor(private readonly http: HttpClient) {}
  sale(id: string) {
    return this.http.get<SaleDto>(Endpoints.sales.item(id));
  }
  purchase(id: string) {
    return this.http.get<PurchaseDto>(Endpoints.purchases.item(id));
  }
}
