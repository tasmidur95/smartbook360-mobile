import { todayIso } from "@/core/util/dates";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listAll } from "@/core/http/paging";
import type { PaymentMethodDto } from "./dto";
import { methodFromDto } from "./mappers";
import type { PaymentMethods, SettlementGateway } from "./ports";

export class PaymentMethodRepository implements PaymentMethods {
  constructor(private readonly http: HttpClient) {}
  async list() {
    const all = await listAll<PaymentMethodDto>(this.http, Endpoints.paymentMethods, {}, 1);
    return all.filter((m) => m.isActive).sort((a, b) => a.sortOrder - b.sortOrder).map(methodFromDto);
  }
}

/** Takes a payment from a customer (`customer`) or pays a supplier (`supplier`) against what is owed, oldest invoices first. */
export class PartySettlement implements SettlementGateway {
  constructor(
    private readonly http: HttpClient,
    private readonly kind: "customer" | "supplier",
  ) {}

  async settle(partyId: string, methodId: string, amount: number, reference: string | null, key: string) {
    const body = { date: todayIso(), paymentMethodId: methodId, moneyAccountId: null, amount, feeAmount: null, reference, notes: null, allocations: null, autoAllocate: true, [this.kind === "customer" ? "customerId" : "supplierId"]: partyId };
    await this.http.post(this.kind === "customer" ? Endpoints.payments.receive : Endpoints.payments.pay, body, key);
  }
}
