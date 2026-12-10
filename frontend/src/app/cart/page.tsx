"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui";
import { categoryMeta } from "@/lib/categories";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { money } from "@/lib/format";
import { useMounted } from "@/lib/hooks";

export default function CartPage() {
  const { lines, setQty, remove, clear } = useCart();
  const mounted = useMounted();
  if (!mounted) return null;

  if (lines.length === 0)
    return (
      <div className="container-page py-16">
        <EmptyState emoji="🛒" title="Your cart is empty" text="Add something tasty from the menu." action={<Link href="/menu" className="btn-primary">Browse menu</Link>} />
      </div>
    );

  const subtotal = cartSubtotal(lines);

  return (
    <div className="container-page py-10">
      <PageHeader title="Your cart" subtitle={`${lines.length} item${lines.length > 1 ? "s" : ""}`} action={<button className="btn-ghost text-red-500" onClick={clear}>Clear cart</button>} />
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.div key={l.productId} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -60, height: 0, marginBottom: 0 }} className="card flex items-center gap-4 p-4">
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-3xl ${categoryMeta(l.productCategory).tile}`}>
                  {categoryMeta(l.productCategory).emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-royal-900">{l.productName}</p>
                  <p className="text-sm text-slate-500">{money(l.price)} each</p>
                </div>
                <div className="flex items-center rounded-xl ring-1 ring-royal-100">
                  <button className="p-2 text-royal-600 hover:bg-royal-50" onClick={() => setQty(l.productId, l.quantity - 1)}>
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-bold">{l.quantity}</span>
                  <button className="p-2 text-royal-600 hover:bg-royal-50" onClick={() => setQty(l.productId, Math.min(l.stock || 99, l.quantity + 1))}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <p className="w-24 text-right font-extrabold text-royal-800">{money(l.price * l.quantity)}</p>
                <button className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => remove(l.productId)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <motion.aside initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-bold text-royal-900">Summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Subtotal</dt><dd className="font-semibold">{money(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Delivery</dt><dd className="font-semibold text-emerald-600">FREE</dd></div>
          </dl>
          <div className="mt-4 flex justify-between border-t border-royal-100 pt-4 text-lg font-extrabold text-royal-900">
            <span>Estimated total</span>
            <span>{money(subtotal)}</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">The final total is calculated by product-service at checkout.</p>
          <Link href="/checkout" className="btn-accent mt-6 w-full py-3 text-base">
            Checkout <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.aside>
      </div>
    </div>
  );
}
