import { describe, expect, it } from "vitest";
import { dueByParty, productFromLevel, txFromSale } from "./mappers";

describe("mappers", () => {
  it("maps a stock level to a product with its availability", () => {
    const p = productFromLevel({ variantId: "v", productName: "Cam", variantName: "Black", sku: "C1", barcode: "123", categoryName: null, brandName: null, onHand: 5, available: 4, averageCost: 10, salePrice: 20, isLow: true });
    expect(p).toMatchObject({ id: "v", name: "Cam · Black", brand: "Cam", category: "Other", stock: 4, low: true, price: 20, cost: 10 });
  });
  it("sums what each party owes across invoices", () => {
    const m = dueByParty([{ partyId: "a", partyName: "A", open: 10 }, { partyId: "a", partyName: "A", open: 5 }, { partyId: "b", partyName: "B", open: 1 }]);
    expect(m.get("a")).toBe(15);
  });
  it("shows a sale with nothing paid as Due", () => {
    const sale = { id: "1", invoiceNumber: "INV-1", customerName: "X", customerPhone: null, date: "2026-12-01", status: "posted", grandTotal: 100, amountSettled: 0, amountDue: 100, invoiceDiscount: 0, discountTotal: 0, lines: [] };
    expect(txFromSale(sale, "Cash").method).toBe("Due");
    expect(txFromSale({ ...sale, amountSettled: 100, amountDue: 0 }, "Cash").method).toBe("Cash");
  });
});
