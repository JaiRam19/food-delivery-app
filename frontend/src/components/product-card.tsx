"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { categoryMeta } from "@/lib/categories";
import { useCart } from "@/lib/cart-store";
import { money } from "@/lib/format";
import type { ProductDto } from "@/lib/types";

export function ProductTile({ category, size = "md" }: { category: string; size?: "md" | "lg" }) {
  const meta = categoryMeta(category);
  return (
    <div className={`flex items-center justify-center rounded-xl bg-gradient-to-br ${meta.tile} ${size === "lg" ? "h-72 text-8xl" : "h-36 text-5xl"}`}>
      <motion.span whileHover={{ scale: 1.15, rotate: -6 }} transition={{ type: "spring", stiffness: 300 }}>
        {meta.emoji}
      </motion.span>
    </div>
  );
}

export function ProductCard({ product, index = 0 }: { product: ProductDto; index?: number }) {
  const add = useCart((s) => s.add);
  const [added, setAdded] = useState(false);
  const out = product.stock <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.4) }}
      whileHover={{ y: -4 }}
      className="card group flex flex-col overflow-hidden p-3"
    >
      <Link href={`/menu/${product.productId}`} className="block">
        <ProductTile category={product.productCategory} />
        <div className="mt-3 px-1">
          <p className="text-[11px] font-semibold tracking-wide text-royal-400 uppercase">{product.productCategory}</p>
          <h3 className="line-clamp-1 font-bold text-royal-900 group-hover:text-royal-600">{product.productName}</h3>
          <p className="mt-0.5 text-xs text-slate-400">{out ? "Out of stock" : `${product.stock} in stock`}</p>
        </div>
      </Link>
      <div className="mt-3 flex items-center justify-between px-1">
        <span className="text-lg font-extrabold text-royal-800">{money(product.price)}</span>
        <motion.button
          whileTap={{ scale: 0.85 }}
          disabled={out}
          onClick={() => {
            add(product);
            setAdded(true);
            setTimeout(() => setAdded(false), 1200);
          }}
          className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-md transition disabled:opacity-40 ${added ? "bg-emerald-500" : "bg-peach-400 shadow-peach-400/30 hover:bg-peach-500"}`}
          aria-label="Add to cart"
        >
          <motion.span key={String(added)} initial={{ rotate: -90, scale: 0.5 }} animate={{ rotate: 0, scale: 1 }}>
            {added ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
          </motion.span>
        </motion.button>
      </div>
    </motion.div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card p-3">
      <div className="skeleton h-36" />
      <div className="skeleton mt-3 h-3 w-1/3" />
      <div className="skeleton mt-2 h-4 w-2/3" />
      <div className="skeleton mt-4 h-8 w-full" />
    </div>
  );
}
