import { describe, expect, it, vi } from "vitest";
import { AuthService } from "@/core/auth/auth-service";
import { InMemoryAccessTokenStore } from "@/core/auth/access-token-store";
import { ApiError } from "@/core/http/api-error";
import type { HttpClient } from "@/core/http/http-client";
import { ifForbidden } from "@/core/http/paging";
import { setDigitLanguage } from "@/core/util/digits";
import { groupDigits, parseAmount, payOff } from "@/core/util/money";
import { CatalogRepository } from "@/data/catalog";
import { txFromPayment, txFromPurchase, txFromSale } from "@/data/mappers";
import { StockService } from "@/services/stock-service";
import { cartTotals, changeQty, emptyCart } from "./cart";
import { addLine, docTax, docTotal, freshKeysIfChanged, newDraft, setLinePrice } from "./documents";
import { closeOutcome } from "./register";
import { keepFound, matchCode, withStock } from "./stock";
import type { TaxSetup } from "./tax";
import type { Product } from "./types";

const vat: TaxSetup = { profiles: [{ id: "std", rates: [{ taxCode: "VAT15", sequence: 1, isCompound: false, currentRate: 15 }] }], rates: [{ code: "VAT15", appliesTo: "both", isActive: true }], pricesIncludeTax: true, precision: 2 };
const product = (over: Partial<Product> = {}): Product => ({ id: "a", sku: "DEMO-1", barcode: "2001", name: "A", brand: "A", category: "X", price: 100, cost: 60, stock: 5, low: false, lowAt: 5, taxProfileId: "std", ...over });
const cash = { id: "m", name: "Cash", kind: "cash" as const, moneyAccountId: "a", requiresReference: false };
const supplier = { id: "s", name: "S", phone: "", due: 0 };
const line = (over = {}) => ({ id: "l", variantId: "v", description: "V", quantity: 3, unitPrice: 100, totalAmount: 270, ...over });

describe("amount fields", () => {
  it("never turns paisa into taka while editing", () => {
    expect(parseAmount("333.33")).toBe(333);
    expect(parseAmount("১,২৫০.৭৫")).toBe(1250);
    setDigitLanguage("en");
    expect(groupDigits(333.3333)).toBe("333.33");
  });
  it("clears a due that reads the same on screen, without leaving paisa", () => {
    expect(payOff(2288, 2288.4)).toBe(2288.4);
    expect(payOff(2289, 2288.5)).toBe(2288.5);
    expect(payOff(500, 2288.4)).toBe(500);
  });
});

describe("closing the day", () => {
  it("is balanced when the whole taka match", () => {
    expect(closeOutcome(19274, 19274.23)).toBe("balanced");
    expect(closeOutcome(19270, 19274.23)).toBe("short");
    expect(closeOutcome(19280, 19274.23)).toBe("over");
  });
});

describe("receipts", () => {
  const sale = { id: "1", invoiceNumber: "I", customerName: "X", customerPhone: null, date: "2026-12-01", status: "posted", grandTotal: 270, amountSettled: 270, amountDue: 0, invoiceDiscount: 30, discountTotal: 30, lines: [line()] };
  it("shows the discount once, and lines that add up to the total", () => {
    const tx = txFromSale(sale, "Cash");
    expect(tx.discount).toBe(30);
    expect(tx.lines![0].total! - tx.discount!).toBe(tx.amount);
    expect(tx.tax).toBe(0);
  });
  it("shows the VAT a purchase adds", () => {
    const tx = txFromPurchase({ id: "1", number: "P", supplierName: "S", date: "2026-12-01", status: "posted", grandTotal: 345, amountSettled: 0, amountDue: 345, lines: [line({ totalAmount: 345 })] }, "Cash");
    expect(tx.tax).toBe(45);
  });
  it("tells a refund from a payment", () => {
    const p = { id: "1", number: "N", partyName: "X", date: "2026-12-01", amount: 5 };
    expect(txFromPayment({ ...p, direction: "out", partyType: "customer" }).type).toBe("refundOut");
    expect(txFromPayment({ ...p, direction: "in", partyType: "supplier" }).type).toBe("refundIn");
    expect(txFromPayment({ ...p, direction: "out", partyType: "supplier" }).type).toBe("spay");
    expect(txFromPayment({ ...p, direction: "in", partyType: "customer" }).type).toBe("receipt");
  });
});

describe("VAT on screen", () => {
  it("is part of a purchase's total, but not of an order's", () => {
    const l = { variantId: "v", name: "V", price: 50000, taxProfileId: "std" };
    const d = addLine(newDraft("purchase", cash, { party: supplier }), l);
    expect(docTax(d, vat)).toBe(7500);
    expect(docTotal(d, vat)).toBe(57500);
    expect(docTotal(addLine(newDraft("po", cash, { party: supplier }), l), vat)).toBe(50000);
  });
  it("is added to a sale only when the shop's prices leave it out", () => {
    const s = changeQty(emptyCart(), product(), 1).state;
    expect(cartTotals(s, () => product(), vat).total).toBe(100);
    expect(cartTotals(s, () => product(), { ...vat, pricesIncludeTax: false }).total).toBe(115);
  });
});

describe("retry keys of a document", () => {
  const d = addLine(newDraft("purchase", cash, { party: supplier }), { variantId: "v", name: "V", price: 50 });
  it("change with what is bought, so a corrected document can be saved after a failure", () => {
    expect(freshKeysIfChanged(d, setLinePrice(d, 0, 40)).key).not.toBe(d.key);
  });
  it("stay when only the payment changes, and while receiving an order", () => {
    expect(freshKeysIfChanged(d, { ...d, method: "credit", paid: 5 }).key).toBe(d.key);
    const receiving = { ...d, orderId: "o" };
    expect(freshKeysIfChanged(receiving, setLinePrice(receiving, 0, 1)).key).toBe(d.key);
  });
});

describe("stock", () => {
  it("uses the product's own low-stock level", () => {
    expect(withStock(product(), 4)).toEqual({ stock: 4, low: true });
    expect(withStock(product({ lowAt: 0 }), 2)).toEqual({ stock: 2, low: false });
  });
  it("keeps products found by search when the list is loaded again", () => {
    expect(keepFound([product({ price: 1 })], [product(), product({ id: "b" })]).map((p) => [p.id, p.price])).toEqual([["a", 1], ["b", 100]]);
  });
  it("finds a code typed in Bangla digits", () => {
    expect(matchCode([product(), product({ id: "b", sku: "Z", barcode: "9" })], "২০০১")?.id).toBe("a");
  });
  it("asks for the warehouse again after a failure", async () => {
    const adjuster = { defaultWarehouseId: vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue("w"), adjust: vi.fn().mockResolvedValue(undefined) };
    const s = new StockService(adjuster);
    await expect(s.adjust(product(), 1, "rNew", "k")).rejects.toThrow("offline");
    await expect(s.adjust(product(), 1, "rNew", "k")).resolves.toBe(6);
  });
});

describe("a catalogue bigger than what is loaded up front", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => product({ id: String(i) }));
  const source = (n: number) => ({ list: vi.fn().mockResolvedValue(many(n)), search: vi.fn(), page: vi.fn().mockResolvedValue({ items: [], hasMore: false }) });
  it("asks the server for the pages after the loaded ones, and searches from the first", async () => {
    const stock = source(500);
    const catalog = new CatalogRepository(stock, source(0));
    await catalog.load(true);
    expect(catalog.isPartial).toBe(true);
    await catalog.more("", 1);
    await catalog.more("fan", 1);
    expect(stock.page.mock.calls).toEqual([["", 6], ["fan", 1]]);
  });
  it("needs nothing more when everything was loaded", async () => {
    const catalog = new CatalogRepository(source(480), source(0));
    await catalog.load(true);
    expect(catalog.isPartial).toBe(false);
  });
});

describe("connection problems", () => {
  it("do not make the catalogue forget stock figures", async () => {
    const page = vi.fn();
    const stock = { page, list: vi.fn(), search: vi.fn().mockResolvedValue([product()]) };
    const variants = { page, list: vi.fn().mockResolvedValue([]), search: vi.fn().mockResolvedValue([product({ stock: null })]) };
    const catalog = new CatalogRepository(stock, variants);
    stock.list.mockRejectedValueOnce(new ApiError(0, null, true));
    await expect(catalog.load(true)).rejects.toMatchObject({ network: true });
    expect((await catalog.search("a"))[0].stock).toBe(5);
    stock.list.mockRejectedValueOnce(new ApiError(403, null));
    await catalog.load(true);
    expect((await catalog.search("a"))[0].stock).toBeNull();
  });
  it("are not mistaken for missing permission", () => {
    expect(ifForbidden([1])(new ApiError(403, null))).toEqual([1]);
    expect(() => ifForbidden([])(new ApiError(0, null, true))).toThrow();
  });
  it("do not end the session", async () => {
    const post = vi.fn();
    const auth = new AuthService({ post } as unknown as HttpClient, new InMemoryAccessTokenStore());
    post.mockRejectedValueOnce(new ApiError(0, null, true));
    await expect(auth.renew()).rejects.toMatchObject({ network: true });
    post.mockRejectedValueOnce(new ApiError(401, null));
    await expect(auth.renew()).resolves.toBe(false);
  });
});
