import type { Party, PaymentMethod, ReturnSource } from "./types";
import { newId } from "@/core/util/id";
import { payOff } from "@/core/util/money";
import { computeCartTax, type TaxSetup } from "./tax";

export type DocMode = "purchase" | "po" | "sreturn" | "preturn";

export interface DocModeConfig {
  titleKey: string;
  saveKey: string;
  /** Prices are costs (purchase side) rather than selling prices. */
  isCost: boolean;
  party: "supplier" | "customer";
  isReturn: boolean;
}

export const DOC_MODES: Record<DocMode, DocModeConfig> = {
  purchase: { titleKey: "newPurchase", saveKey: "savePurchase", isCost: true, party: "supplier", isReturn: false },
  po: { titleKey: "newPO", saveKey: "savePO", isCost: true, party: "supplier", isReturn: false },
  sreturn: { titleKey: "newSRet", saveKey: "saveSRet", isCost: false, party: "customer", isReturn: true },
  preturn: { titleKey: "newPRet", saveKey: "savePRet", isCost: true, party: "supplier", isReturn: true },
};

export interface DocLine {
  variantId: string;
  /** The line on the original document (returns only). */
  lineId?: string;
  name: string;
  qty: number;
  price: number;
  /** Most that can be returned (returns only). */
  max?: number;
  /** The product's tax profile (purchases only: the bill adds VAT to the cost). */
  taxProfileId?: string | null;
}

/** How a purchase is paid for / a return is settled: a payment method id, "credit" (purchase on account) or "adjust" (against the balance). */
export type SettleChoice = string;
export const CREDIT = "credit";
export const ADJUST = "adjust";

export interface DocDraft {
  mode: DocMode;
  party: Party | null;
  lines: DocLine[];
  method: SettleChoice;
  /** Transaction / reference number of the payment or refund, for methods other than cash. */
  reference: string;
  /** What is paid now; null = the full total. */
  paid: number | null;
  reason: string | null;
  restock: boolean;
  etaDays: number;
  note: string;
  source: ReturnSource | null;
  /** A purchase order being received. */
  orderId: string | null;
  key: string;
  /** Key for posting the document (a UUID, as the API requires). */
  postKey: string;
  draftId: string | null;
}

export function newDraft(mode: DocMode, defaultMethod: PaymentMethod | undefined, init: Partial<DocDraft> = {}): DocDraft {
  return {
    mode,
    party: null,
    lines: [],
    method: defaultMethod?.id ?? CREDIT,
    reference: "",
    paid: null,
    reason: mode === "sreturn" ? "rsDefect" : mode === "preturn" ? "rsDamaged" : null,
    restock: true,
    etaDays: 1,
    note: "",
    source: null,
    orderId: null,
    key: newId(),
    postKey: newId(),
    draftId: null,
    ...init,
  };
}

/** VAT the API adds to a purchase: supplier prices are entered without it. */
export const docTax = (d: DocDraft, setup: TaxSetup | null = null): number =>
  d.mode === "purchase" && setup ? computeCartTax(d.lines.map((l) => ({ quantity: l.qty, unitPrice: l.price, taxProfileId: l.taxProfileId })), 0, { ...setup, pricesIncludeTax: false }, "input").tax : 0;

export const docTotal = (d: DocDraft, setup: TaxSetup | null = null): number => d.lines.reduce((s, l) => s + l.price * l.qty, 0) + docTax(d, setup);

export function docPaidNow(d: DocDraft, setup: TaxSetup | null = null): number {
  if (d.method === CREDIT) return 0;
  const total = docTotal(d, setup);
  return d.paid === null ? total : payOff(d.paid, total);
}

/**
 * The API ties a retry key to exactly what was sent. When a save failed half way and the document is then changed, it needs new keys, or it
 * could never be saved. The payment is not part of what the first key covers, so changing only that keeps the keys. An order being received
 * keeps them too: its bill is made from the order itself.
 */
export function freshKeysIfChanged(before: DocDraft, after: DocDraft): DocDraft {
  const same = before.lines === after.lines && before.party === after.party && before.note === after.note && before.etaDays === after.etaDays;
  if (same || after.orderId || DOC_MODES[after.mode].isReturn) return after;
  return { ...after, key: newId(), postKey: newId(), draftId: null };
}

export function isDocValid(d: DocDraft): boolean {
  const cfg = DOC_MODES[d.mode];
  if (d.lines.length === 0 || docTotal(d) <= 0) return false;
  if (cfg.isReturn) {
    if (!d.source) return false;
    if (d.method === ADJUST) return d.source.amountDue > 0 && docTotal(d) <= d.source.amountDue;
    return true;
  }
  return !!d.party;
}

/** Changes a line's quantity by `delta`; returns the limit that stopped it, if any. */
export function changeLine(d: DocDraft, index: number, delta: number): { draft: DocDraft; limit?: number } {
  const line = d.lines[index];
  if (!line) return { draft: d };
  if (delta > 0 && line.max !== undefined && line.qty + delta > line.max) return { draft: d, limit: line.max };
  const qty = line.qty + delta;
  const lines = qty <= 0 ? d.lines.filter((_, i) => i !== index) : d.lines.map((l, i) => (i === index ? { ...l, qty } : l));
  return { draft: { ...d, lines } };
}

export function addLine(d: DocDraft, line: Omit<DocLine, "qty">): DocDraft {
  const index = d.lines.findIndex((l) => l.variantId === line.variantId);
  if (index >= 0) return changeLine(d, index, 1).draft;
  return { ...d, lines: [...d.lines, { ...line, qty: 1 }] };
}

export const setLinePrice = (d: DocDraft, index: number, price: number): DocDraft => ({ ...d, lines: d.lines.map((l, i) => (i === index ? { ...l, price } : l)) });
