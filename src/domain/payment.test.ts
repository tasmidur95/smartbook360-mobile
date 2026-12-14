import { describe, expect, it } from "vitest";
import { changeDue, paymentsFor } from "./payment";

const method = { id: "m1", name: "Cash", kind: "cash" as const, moneyAccountId: "acc" };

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
