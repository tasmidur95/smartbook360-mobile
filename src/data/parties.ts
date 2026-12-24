import { newId } from "@/core/util/id";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { ifForbidden, listAll } from "@/core/http/paging";
import type { Party } from "@/domain/types";
import type { DueItemDto, PartyDto } from "./dto";
import { dueByParty } from "./mappers";
import type { PartyDirectory } from "./ports";

type Kind = "customer" | "supplier";

/** Customers and suppliers differ only in their endpoint and the body of a new record. */
export class PartyGateway implements PartyDirectory {
  constructor(
    private readonly http: HttpClient,
    private readonly kind: Kind,
  ) {}

  private get path() {
    return this.kind === "customer" ? Endpoints.customers : Endpoints.suppliers;
  }

  async list(): Promise<Party[]> {
    const filters = this.kind === "customer" ? ([["isWalkIn", "eq", false], ["status", "eq", "active"]] as const) : ([["status", "eq", "active"]] as const);
    const [records, dues] = await Promise.all([
      listAll<PartyDto>(this.http, this.path, { filters: [...filters], sortBy: "name" }, 3).catch(ifForbidden<PartyDto[]>([])),
      this.http.get<DueItemDto[]>(Endpoints.partyDue(this.kind)).catch(ifForbidden<DueItemDto[]>([])),
    ]);
    const due = dueByParty(dues);
    const parties: Party[] = records.map((c) => ({ id: c.id, name: c.name, phone: c.phone ?? "", due: due.get(c.id) ?? 0 }));
    // A party owing money that is not on the first pages still has to show in the due book.
    for (const d of dues) if (!parties.some((p) => p.id === d.partyId)) parties.push({ id: d.partyId, name: d.partyName, phone: "", due: due.get(d.partyId) ?? 0 });
    return parties;
  }

  async create(name: string, phone: string | null, key = newId()): Promise<Party> {
    const body =
      this.kind === "customer"
        ? { code: null, name, customerType: "individual", phone, email: null, address: null, bin: null, tin: null, creditLimit: null, paymentTermsDays: 0, notes: null, status: "active" }
        : { code: null, name, contactPerson: null, phone, email: null, address: null, bin: null, tin: null, paymentTermsDays: 0, notes: null, status: "active" };
    const created = await this.http.post<PartyDto>(this.path, body, key);
    return { id: created.id, name: created.name, phone: created.phone ?? "", due: 0 };
  }
}
