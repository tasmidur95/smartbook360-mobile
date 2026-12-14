import { describe, expect, it } from "vitest";

import { cartTotals, cashSuggestions, changeQty, emptyCart, newAttempt, setDiscount } from "./cart";
import type { Product } from "./types";

const p = (over: Partial<Product> = {}): Product => ({ id: "a", sku: "A", barcode: null, name: "A", brand: "A", category: "X", price: 100, cost: 60, stock: 5, low: false, ...over });

describe("cart", () => {
  it("adds, increments and removes a line", () => {
    const a = p();
    let s = changeQty(emptyCart(), a, 1).state;
    s = changeQty(s, a, 1).state;
    expect(s.lines).toEqual([{ productId: "a", qty: 2 }]);
    s = changeQty(changeQty(s, a, -1).state, a, -1).state;
    expect(s.lines).toEqual([]);
  });

  it("stops at the stock on hand and reports the limit", () => {
    const a = p({ stock: 1 });
    const s = changeQty(emptyCart(), a, 1).state;
    const r = changeQty(s, a, 1);
    expect(r.limit).toBe(1);
    expect(r.state.lines[0].qty).toBe(1);
  });

  it("does not limit items without stock tracking", () => {
    const a = p({ stock: null });
    let s = emptyCart();
    for (let i = 0; i < 50; i++) s = changeQty(s, a, 1).state;
    expect(s.lines[0].qty).toBe(50);
  });

  it("drops the booking keys whenever the cart changes", () => {
    const s = { ...emptyCart(), attempt: newAttempt() };
    expect(setDiscount(s, 10).attempt).toBeNull();
    expect(changeQty(s, p(), 1).state.attempt).toBeNull();
  });

  it("totals with a discount capped at the subtotal", () => {
    const a = p();
    let s = changeQty(emptyCart(), a, 2).state;
    s = setDiscount(s, 500);
    const t = cartTotals(s, (id) => (id === "a" ? a : undefined));
    expect(t).toMatchObject({ subtotal: 200, discount: 200, total: 0, qty: 2 });
  });

  it("suggests cash amounts from exact upwards", () => {
    expect(cashSuggestions(870)).toEqual([870, 1000, 5000]);
  });
});
