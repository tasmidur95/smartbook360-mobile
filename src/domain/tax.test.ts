import { describe, expect, it } from "vitest";
import { allocateDiscount, computeCartTax, roundMoney, taxesFor, type TaxSetup } from "./tax";

const setup = (over: Partial<TaxSetup> = {}): TaxSetup => ({
  profiles: [
    { id: "std", rates: [{ taxCode: "VAT15", sequence: 1, isCompound: false, currentRate: 15 }] },
    {
      id: "dual",
      rates: [
        { taxCode: "SD10", sequence: 1, isCompound: false, currentRate: 10 },
        { taxCode: "VAT15", sequence: 2, isCompound: true, currentRate: 15 },
      ],
    },
    { id: "buyOnly", rates: [{ taxCode: "AIT5", sequence: 1, isCompound: false, currentRate: 5 }] },
  ],
  rates: [
    { code: "VAT15", appliesTo: "both", isActive: true },
    { code: "SD10", appliesTo: "output", isActive: true },
    { code: "AIT5", appliesTo: "input", isActive: true },
  ],
  pricesIncludeTax: false,
  precision: 2,
  ...over,
});

describe("tax preview", () => {
  it("rounds half up", () => {
    expect(roundMoney(1.005, 2)).toBe(1.01);
    expect(roundMoney(2.344, 2)).toBe(2.34);
  });

  it("adds 15% VAT on top of the price", () => {
    const r = computeCartTax([{ quantity: 2, unitPrice: 100, taxProfileId: "std" }], 0, setup());
    expect(r.lines[0]).toMatchObject({ net: 200, tax: 30, total: 230 });
    expect(r.total).toBe(230);
  });

  it("charges no VAT when the business is not registered, and keeps a tax-inclusive price", () => {
    const line = [{ quantity: 1, unitPrice: 115, taxProfileId: "std" }];
    expect(computeCartTax(line, 0, setup({ vatRegistered: false }))).toMatchObject({ tax: 0, total: 115 });
    expect(computeCartTax(line, 0, setup({ vatRegistered: false, pricesIncludeTax: true }))).toMatchObject({ net: 115, tax: 0, total: 115 });
    expect(computeCartTax(line, 0, setup({ vatRegistered: true })).tax).toBe(17.25);
  });

  it("charges a compound tax on the net plus the taxes before it", () => {
    const r = computeCartTax([{ quantity: 1, unitPrice: 100, taxProfileId: "dual" }], 0, setup());
    // SD 10 = 10; VAT 15% of (100 + 10) = 16.5
    expect(r.tax).toBe(26.5);
    expect(r.total).toBe(126.5);
  });

  it("takes the tax out of a tax-inclusive price so the customer pays the shelf price", () => {
    const r = computeCartTax([{ quantity: 1, unitPrice: 115, taxProfileId: "std" }], 0, setup({ pricesIncludeTax: true }));
    expect(r.lines[0]).toMatchObject({ net: 100, tax: 15, total: 115 });
  });

  it("leaves out purchase-only taxes and untaxed products", () => {
    expect(taxesFor("buyOnly", setup())).toEqual([]);
    expect(taxesFor("buyOnly", setup(), "input")).toHaveLength(1);
    const r = computeCartTax([{ quantity: 1, unitPrice: 50, taxProfileId: null }], 0, setup());
    expect(r.tax).toBe(0);
    expect(r.total).toBe(50);
  });

  it("spreads the invoice discount before tax, adding up exactly", () => {
    expect(allocateDiscount(10, [100, 100, 100], 2)).toEqual([3.34, 3.33, 3.33]);
    const r = computeCartTax(
      [
        { quantity: 1, unitPrice: 100, taxProfileId: "std" },
        { quantity: 1, unitPrice: 100, taxProfileId: null },
      ],
      20,
      setup(),
    );
    // each line gets 10 off; only the first is taxed: 15% of 90
    expect(r.discount).toBe(20);
    expect(r.tax).toBe(13.5);
    expect(r.total).toBe(193.5);
  });
});
