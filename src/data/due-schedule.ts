import { Endpoints } from "@/core/config/endpoints";
import { parseDay, todayIso } from "@/core/util/dates";
import type { HttpClient } from "@/core/http/http-client";
import { ifForbidden } from "@/core/http/paging";
import type { DueDoc } from "@/domain/types";
import type { DueItemDto } from "./dto";
import type { DueSchedule } from "./ports";

/** Every open invoice (customers) and bill (suppliers) that has a due date, from the due endpoints. */
export class ApiDueSchedule implements DueSchedule {
  constructor(private readonly http: HttpClient) {}

  async list(): Promise<DueDoc[]> {
    const [customers, suppliers] = await Promise.all([this.load("customer"), this.load("supplier")]);
    return [...customers, ...suppliers].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }

  private async load(kind: DueDoc["kind"]): Promise<DueDoc[]> {
    const items = await this.http.get<DueItemDto[]>(Endpoints.partyDue(kind)).catch(ifForbidden<DueItemDto[]>([]));
    return items
      .filter((i) => i.open > 0 && i.dueDate)
      .map((i) => ({ kind, partyId: i.partyId, partyName: i.partyName, number: i.number ?? "", dueDate: i.dueDate!.slice(0, 10), open: i.open, daysOverdue: Math.max(0, Math.round((parseDay(todayIso()).getTime() - parseDay(i.dueDate!).getTime()) / 86400000)) }));
  }
}
