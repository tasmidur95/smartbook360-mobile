import type { Party, Product } from "./types";
import { WALK_IN } from "./types";
import { newId } from "@/core/util/id";
import { computeCartTax, type TaxSetup } from "./tax";

export interface CartLine {
  productId: string;
  qty: number;
}

/** Keys that make booking retry-safe: reused until the cart changes, so the server records a sale at most once. */
export interface BookingAttempt {
  createKey: string;
  postKey: string;
  draftId: string | null;
}

export interface CartState {
  lines: CartLine[];
  discount: number;
  customer: Party;
  attempt: BookingAttempt | null;
}

export const emptyCart = (): CartState => ({ lines: [], discount: 0, customer: WALK_IN, attempt: null });

export const newAttempt = (): BookingAttempt => ({ createKey: newId(), postKey: newId(), draftId: null });

/** Units available to sell; unlimited when stock isn't tracked. */
export const available = (p: Product): number => (p.stock === null ? Infinity : p.stock);

export type ChangeResult = { state: CartState; limit?: number };

/** Any change to what is being sold invalidates the booking keys. */
const changed = (s: CartState, patch: Partial<CartState>): CartState => ({ ...s, ...patch, attempt: null });

export function changeQty(state: CartState, product: Product, delta: number): ChangeResult {
  const line = state.lines.find((l) => l.productId === product.id);
  const next = (line?.qty ?? 0) + delta;
  if (delta > 0 && next > available(product)) return { state, limit: product.stock ?? 0 };
  if (next <= 0) return { state: changed(state, { lines: state.lines.filter((l) => l.productId !== product.id) }) };
  const lines = line ? state.lines.map((l) => (l === line ? { ...l, qty: next } : l)) : [...state.lines, { productId: product.id, qty: next }];
  return { state: changed(state, { lines }) };
}

export const setDiscount = (s: CartState, discount: number): CartState => changed(s, { discount });
export const setCustomer = (s: CartState, customer: Party): CartState => changed(s, { customer });

export interface ResolvedLine {
  product: Product;
  qty: number;
}

export interface CartTotals {
  lines: ResolvedLine[];
  subtotal: number;
  discount: number;
  /** VAT added on top; 0 when the shop's prices include it. */
  tax: number;
  total: number;
  qty: number;
}

export function cartTotals(state: CartState, find: (id: string) => Product | undefined, setup: TaxSetup | null = null): CartTotals {
  const lines = state.lines.flatMap((l) => {
    const product = find(l.productId);
    return product ? [{ product, qty: l.qty }] : [];
  });
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const discount = Math.min(state.discount, subtotal);
  const tax = setup && !setup.pricesIncludeTax ? computeCartTax(lines.map((l) => ({ quantity: l.qty, unitPrice: l.product.price, taxProfileId: l.product.taxProfileId })), discount, setup).tax : 0;
  return { lines, subtotal, discount, tax, total: subtotal - discount + tax, qty: lines.reduce((s, l) => s + l.qty, 0) };
}

/** Quick "cash received" amounts: exact, then the next 500 / 1000 / 5000 note. */
export function cashSuggestions(total: number): number[] {
  return [...new Set([total, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000])].filter((x) => x >= total).slice(0, 4);
}
