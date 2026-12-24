import type { Product } from "@/domain/types";
import type { StockAdjuster } from "@/data/ports";

export type AdjustReason = "rNew" | "rReturn" | "rDamage" | "rCount";

/** Server reason code and note for each reason the shop owner can pick. */
export const ADJUST_REASONS: Record<AdjustReason, { code: string; note: string; direction: "in" | "out" }> = {
  rNew: { code: "found", note: "New purchase", direction: "in" },
  rReturn: { code: "found", note: "Customer return", direction: "in" },
  rDamage: { code: "damage", note: "Damaged / lost", direction: "out" },
  rCount: { code: "correction", note: "Count correction", direction: "out" },
};

/** Stock after an adjustment, never below zero. */
export const stockAfter = (current: number, qty: number, direction: "in" | "out"): number => (direction === "in" ? current + qty : Math.max(0, current - qty));

export class StockService {
  constructor(private readonly adjuster: StockAdjuster) {}

  /** Returns the new stock level, or null when the person can't see stock. */
  async adjust(product: Product, qty: number, reason: AdjustReason, key: string, unitCost?: number): Promise<number | null> {
    const current = product.stock;
    const r = ADJUST_REASONS[reason];
    const amount = r.direction === "out" && current !== null ? Math.min(qty, current) : qty;
    if (amount <= 0) return current;
    // Asked each time: it differs per business, and a failed answer must not stick.
    const warehouseId = await this.adjuster.defaultWarehouseId();
    if (!warehouseId) throw new Error("No warehouse");
    await this.adjuster.adjust({ warehouseId, variantId: product.id, change: r.direction === "out" ? -amount : amount, unitCost: r.direction === "in" ? unitCost || product.cost || null : null, reason: r.code, notes: r.note, key });
    return current === null ? null : stockAfter(current, amount, r.direction);
  }
}
