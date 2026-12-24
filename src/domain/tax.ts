/**
 * Tax preview: the same steps the API takes when it saves a document (smartbook360-api src/foundation/document-math.ts and
 * TaxResolver.forProfile), so the total on screen is the total that is charged. Kept in step with the web till's copy
 * (smartbook360-frontend src/features/pos-terminal/tax.ts). The API stays the authority: it recalculates when the document is saved.
 */

export interface TaxComponent {
  code: string;
  rate: number;
  isCompound: boolean;
}

/** What a tax profile from Settings → Tax gives, and the current rates with what they apply to. */
export interface TaxSetup {
  profiles: { id: string; rates: { taxCode: string; sequence: number; isCompound: boolean; currentRate: number | null }[] }[];
  rates: { code: string; taxKind?: string; appliesTo: "output" | "input" | "both"; isActive: boolean }[];
  /** false: the business is not VAT-registered, so its sales carry no VAT or supplementary duty. */
  vatRegistered?: boolean;
  pricesIncludeTax: boolean;
  precision: number;
}

export interface TaxLineInput {
  quantity: number;
  unitPrice: number;
  taxProfileId: string | null | undefined;
}

export interface TaxLineResult {
  /** quantity × price, rounded. */
  gross: number;
  /** This line's share of the invoice discount. */
  discount: number;
  /** Amount before tax, after discount. */
  net: number;
  tax: number;
  /** net + tax. */
  total: number;
  /** The tax rates applied, e.g. "VAT 15%". */
  components: TaxComponent[];
}

export interface TaxCartResult {
  lines: TaxLineResult[];
  gross: number;
  discount: number;
  net: number;
  tax: number;
  total: number;
}

/** Half-up rounding to `precision` decimals, like the API's round(). The small epsilon keeps 1.005 from becoming 1.00. */
export function roundMoney(value: number, precision: number): number {
  const f = 10 ** precision;
  return Math.sign(value) * Math.round(Math.abs(value) * f + 1e-9) / f;
}

/** The taxes of a profile on sales ("output") or purchases ("input"), in order; codes without a current rate, inactive or for the other side are left out. */
export function taxesFor(profileId: string | null | undefined, setup: TaxSetup, side: "output" | "input" = "output"): TaxComponent[] {
  if (!profileId) return [];
  const profile = setup.profiles.find((p) => p.id === profileId);
  if (!profile) return [];
  const byCode = new Map(setup.rates.map((r) => [r.code, r]));
  return [...profile.rates]
    .sort((a, b) => a.sequence - b.sequence)
    .flatMap((r) => {
      const rate = byCode.get(r.taxCode);
      if (r.currentRate == null || !rate || !rate.isActive || (rate.appliesTo !== "both" && rate.appliesTo !== side)) return [];
      if (side === "output" && setup.vatRegistered === false && REGISTERED_ONLY.includes(rate.taxKind ?? "vat")) return [];
      return [{ code: r.taxCode, rate: r.currentRate, isCompound: r.isCompound }];
    });
}

/** Taxes only a VAT-registered business may charge. */
const REGISTERED_ONLY = ["vat", "supplementary_duty"];

/** The multiplier from net to tax-inclusive, e.g. 1.15 for one 15 % tax (compound taxes build on the ones before). */
function taxFactor(taxes: TaxComponent[]): number {
  let running = 1;
  for (const t of taxes) running += (1 + (t.isCompound ? running - 1 : 0)) * (t.rate / 100);
  return running;
}

/** Splits the invoice discount over the lines by their amounts; the parts add up exactly (largest remainder, ties to the earlier line). */
export function allocateDiscount(discount: number, weights: number[], precision: number): number[] {
  const totalWeight = weights.reduce((a, w) => a + w, 0);
  if (discount <= 0 || totalWeight <= 0) return weights.map(() => 0);
  const unit = 10 ** -precision;
  const raw = weights.map((w) => (discount * w) / totalWeight);
  const floors = raw.map((r) => Math.floor(r / unit + 1e-9) * unit);
  const leftover = Math.round((discount - floors.reduce((a, f) => a + f, 0)) / unit);
  const order = weights
    .map((_, i) => i)
    .filter((i) => weights[i] > 0)
    .sort((a, b) => raw[b] - floors[b] - (raw[a] - floors[a]) || a - b)
    .slice(0, Math.max(leftover, 0));
  for (const i of order) floors[i] += unit;
  return floors.map((f) => roundMoney(f, precision));
}

/** One line: net and each tax rounded to the precision; with tax-inclusive prices the last tax absorbs rounding. */
export function computeLineTax(quantity: number, unitPrice: number, allocated: number, taxes: TaxComponent[], pricesIncludeTax: boolean, precision: number): TaxLineResult {
  const gross = roundMoney(quantity * unitPrice, precision);
  const afterDiscount = gross - allocated;
  const net = pricesIncludeTax && taxes.length > 0 ? roundMoney(afterDiscount / taxFactor(taxes), precision) : afterDiscount;
  const amounts: number[] = [];
  let soFar = 0;
  for (const t of taxes) {
    const amount = roundMoney(((net + (t.isCompound ? soFar : 0)) * t.rate) / 100, precision);
    amounts.push(amount);
    soFar += amount;
  }
  if (pricesIncludeTax && amounts.length > 0) {
    // The customer pays exactly the shelf price.
    amounts[amounts.length - 1] = roundMoney(amounts[amounts.length - 1] + (afterDiscount - (net + soFar)), precision);
  }
  const tax = roundMoney(amounts.reduce((a, v) => a + v, 0), precision);
  return { gross, discount: allocated, net: roundMoney(net, precision), tax, total: roundMoney(net + tax, precision), components: taxes };
}

/** The whole cart: invoice discount spread over the lines, then each line's tax, then the totals. */
export function computeCartTax(lines: TaxLineInput[], invoiceDiscount: number, setup: TaxSetup, side: "output" | "input" = "output"): TaxCartResult {
  const { precision, pricesIncludeTax } = setup;
  const grosses = lines.map((l) => roundMoney(l.quantity * l.unitPrice, precision));
  const shares = allocateDiscount(Math.min(invoiceDiscount, grosses.reduce((a, g) => a + g, 0)), grosses, precision);
  const results = lines.map((l, i) => computeLineTax(l.quantity, l.unitPrice, shares[i], taxesFor(l.taxProfileId, setup, side), pricesIncludeTax, precision));
  const add = (pick: (r: TaxLineResult) => number) => roundMoney(results.reduce((a, r) => a + pick(r), 0), precision);
  return { lines: results, gross: add((r) => r.gross), discount: add((r) => r.discount), net: add((r) => r.net), tax: add((r) => r.tax), total: add((r) => r.total) };
}
