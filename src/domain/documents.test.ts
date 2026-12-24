import { describe, expect, it } from "vitest";
import { ADJUST, CREDIT, addLine, changeLine, docPaidNow, docTotal, isDocValid, newDraft } from "./documents";

const supplier = { id: "s", name: "S", phone: "", due: 0 };
const cash = { id: "m", name: "Cash", kind: "cash" as const, moneyAccountId: "a", requiresReference: false };

describe("document drafts", () => {
  it("builds lines and totals", () => {
    let d = newDraft("purchase", cash, { party: supplier });
    d = addLine(d, { variantId: "v", name: "V", price: 50 });
    d = addLine(d, { variantId: "v", name: "V", price: 50 });
    expect(docTotal(d)).toBe(100);
    expect(isDocValid(d)).toBe(true);
  });
  it("pays in full by default, nothing on credit, and caps a partial payment", () => {
    let d = addLine(newDraft("purchase", cash, { party: supplier }), { variantId: "v", name: "V", price: 80 });
    expect(docPaidNow(d)).toBe(80);
    expect(docPaidNow({ ...d, paid: 500 })).toBe(80);
    expect(docPaidNow({ ...d, method: CREDIT })).toBe(0);
  });
  it("limits return quantities to what was sold", () => {
    let d = newDraft("sreturn", cash, { source: { id: "x", number: "N", party: "P", total: 100, amountDue: 0, lines: [] }, lines: [{ variantId: "v", lineId: "l", name: "V", qty: 1, price: 10, max: 1 }] });
    const r = changeLine(d, 0, 1);
    expect(r.limit).toBe(1);
    expect(isDocValid(d)).toBe(true);
  });
  it("only allows settling against the balance up to what is owed", () => {
    const base = newDraft("sreturn", cash, { method: ADJUST, lines: [{ variantId: "v", lineId: "l", name: "V", qty: 2, price: 100, max: 2 }] });
    expect(isDocValid({ ...base, source: { id: "x", number: "N", party: "P", total: 200, amountDue: 150, lines: [] } })).toBe(false);
    expect(isDocValid({ ...base, source: { id: "x", number: "N", party: "P", total: 200, amountDue: 250, lines: [] } })).toBe(true);
  });
  it("needs a party for purchases and a source for returns", () => {
    const line = { variantId: "v", name: "V", price: 10 };
    expect(isDocValid(addLine(newDraft("purchase", cash), line))).toBe(false);
    expect(isDocValid(addLine(newDraft("preturn", cash), line))).toBe(false);
  });
});
