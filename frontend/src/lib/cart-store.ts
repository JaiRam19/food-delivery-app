"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { OrderItem, ProductDto } from "./types";

export interface CartLine {
  productId: number;
  productName: string;
  productCategory: string;
  price: number;
  quantity: number;
  stock: number;
}

interface CartState {
  lines: CartLine[];
  /** bumps on every add so the navbar badge can play a "pop" animation */
  pulse: number;
  add: (p: ProductDto, qty?: number) => void;
  setQty: (productId: number, qty: number) => void;
  remove: (productId: number) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      pulse: 0,
      add: (p, qty = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === p.productId);
          const lines = existing
            ? s.lines.map((l) =>
                l.productId === p.productId ? { ...l, quantity: Math.min(l.quantity + qty, l.stock || 99) } : l,
              )
            : [
                ...s.lines,
                {
                  productId: p.productId!,
                  productName: p.productName,
                  productCategory: p.productCategory,
                  price: p.price,
                  quantity: qty,
                  stock: p.stock,
                },
              ];
          return { lines, pulse: s.pulse + 1 };
        }),
      setQty: (productId, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.productId !== productId) : s.lines.map((l) => (l.productId === productId ? { ...l, quantity: qty } : l)),
        })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "codewave-cart", partialize: (s) => ({ lines: s.lines }) },
  ),
);

export const cartCount = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.quantity, 0);

export const toOrderItems = (lines: CartLine[]): OrderItem[] =>
  lines.map((l) => ({
    productId: l.productId,
    productName: l.productName,
    price: l.price,
    quantity: l.quantity,
    totalPrice: +(l.price * l.quantity).toFixed(2),
  }));
