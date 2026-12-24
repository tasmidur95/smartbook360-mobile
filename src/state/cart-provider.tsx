"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cartTotals, changeQty, emptyCart, newAttempt, setCustomer as withCustomer, setDiscount as withDiscount, type BookingAttempt, type CartState, type CartTotals } from "@/domain/cart";
import type { Party, Product } from "@/domain/types";

import { useSession } from "./session-provider";
import { useShop } from "./shop-provider";

interface Cart {
  cart: CartState;
  totals: CartTotals;
  qtyOf: (productId: string) => number;
  /** Adds `delta` of a product; returns the stock limit when it was refused. */
  change: (product: Product, delta: number) => number | undefined;
  setDiscount: (amount: number) => void;
  setCustomer: (party: Party) => void;
  clear: () => void;
  /** The keys for booking this cart; the same object is returned until the cart changes. */
  attempt: () => BookingAttempt;
}

const CartContext = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { findProduct, tax } = useShop();
  const { me } = useSession();
  const [cart, setCart] = useState<CartState>(emptyCart);

  // A cart belongs to who made it. It survives a lost session (the same person signs in again), but not a change of person or business.
  const owner = me ? `${me.tenant.id}/${me.user.id}` : null;
  const lastOwner = useRef(owner);
  useEffect(() => {
    if (!owner) return;
    if (lastOwner.current && lastOwner.current !== owner) setCart(emptyCart());
    lastOwner.current = owner;
  }, [owner]);

  const change = useCallback(
    (product: Product, delta: number) => {
      const r = changeQty(cart, product, delta);
      if (r.state !== cart) setCart(r.state);
      return r.limit;
    },
    [cart],
  );

  const attempt = useCallback(() => {
    const a = cart.attempt ?? newAttempt();
    if (!cart.attempt) setCart((s) => ({ ...s, attempt: a }));
    return a;
  }, [cart.attempt]);

  const value = useMemo<Cart>(
    () => ({
      cart,
      totals: cartTotals(cart, findProduct, tax),
      qtyOf: (id) => cart.lines.find((l) => l.productId === id)?.qty ?? 0,
      change,
      setDiscount: (amount) => setCart((s) => withDiscount(s, amount)),
      setCustomer: (party) => setCart((s) => withCustomer(s, party)),
      clear: () => setCart(emptyCart()),
      attempt,
    }),
    [cart, findProduct, tax, change, attempt],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): Cart {
  const c = useContext(CartContext);
  if (!c) throw new Error("CartProvider is missing");
  return c;
}

