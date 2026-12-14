import { todayIso } from "@/core/util/dates";
import { Endpoints } from "@/core/config/endpoints";
import type { HttpClient } from "@/core/http/http-client";
import { listAll } from "@/core/http/paging";
import type { WarehouseDto } from "./dto";
import type { StockAdjuster } from "./ports";

export class ApiStockAdjuster implements StockAdjuster {
  constructor(private readonly http: HttpClient) {}

  async defaultWarehouseId() {
    const all = (await listAll<WarehouseDto>(this.http, Endpoints.warehouses, {}, 1)).filter((w) => w.isActive);
    return (all.find((w) => w.isDefault) ?? all[0])?.id ?? null;
  }

  async adjust(i: Parameters<StockAdjuster["adjust"]>[0]) {
    await this.http.post(
      Endpoints.stockAdjustments,
      { date: todayIso(), warehouseId: i.warehouseId, reason: i.reason, notes: i.notes, lines: [{ variantId: i.variantId, quantityChange: i.change, unitCost: i.unitCost, serials: null }], postNow: true },
      i.key,
    );
  }
}
