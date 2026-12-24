import { describe, expect, it } from "vitest";
import { asksReference, changeDue, paymentsFor, referenceFor, referenceMissing } from "./payment";

const method = { id: "m1", name: "Cash", kind: "cash" as const, moneyAccountId: "acc", requiresReference: false };

describe("paymentsFor", () => {
  it("pays exactly the total when nothing was typed", () => {
    expect(paymentsFor({ kind: "now", method, tendered: null, reference: null }, 500)).toEqual([{ paymentMethodId: "m1", moneyAccountId: null, amount: 500, reference: null }]);
  });
  it("never records more than the total (the rest is change)", () => {
    expect(paymentsFor({ kind: "now", method, tendered: 1000, reference: "r" }, 640)?.[0].amount).toBe(640);
    expect(changeDue(1000, 640)).toBe(360);
  });
  it("records nothing for a due sale", () => {
    expect(paymentsFor({ kind: "due" }, 500)).toBeNull();
  });
});

describe("transaction reference", () => {
  const bkash = { id: "m2", name: "bKash", kind: "mobile_wallet" as const, moneyAccountId: "acc", requiresReference: true };
  const bank = { id: "m3", name: "Bank", kind: "bank_transfer" as const, moneyAccountId: "acc", requiresReference: false };
  it("is asked for every method but cash, and required only when the method says so", () => {
    expect([method, bkash, bank, undefined].map(asksReference)).toEqual([false, true, true, false]);
    expect([method, bkash, bank].map((m) => referenceMissing(m, " "))).toEqual([false, true, false]);
  });
  it("is trimmed, and never sent for cash", () => {
    expect(referenceFor(bkash, " 9C7D ")).toBe("9C7D");
    expect(referenceFor(bank, " ")).toBeNull();
    expect(referenceFor(method, "9C7D")).toBeNull();
  });
});
