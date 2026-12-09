"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type CartLine = { itemId: string; name: string; priceKes: number; qty: number };

type CartContextValue = {
  lines: CartLine[];
  count: number;
  total: number;
  add: (item: { id: string; name: string; priceKes: number }) => void;
  setQty: (itemId: string, qty: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      total: lines.reduce((sum, l) => sum + l.qty * l.priceKes, 0),
      add: (item) =>
        setLines((prev) =>
          prev.some((l) => l.itemId === item.id)
            ? prev.map((l) => (l.itemId === item.id ? { ...l, qty: l.qty + 1 } : l))
            : [...prev, { itemId: item.id, name: item.name, priceKes: item.priceKes, qty: 1 }],
        ),
      setQty: (itemId, qty) =>
        setLines((prev) =>
          qty <= 0
            ? prev.filter((l) => l.itemId !== itemId)
            : prev.map((l) => (l.itemId === itemId ? { ...l, qty } : l)),
        ),
      clear: () => setLines([]),
    }),
    [lines],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider.");
  return ctx;
}
