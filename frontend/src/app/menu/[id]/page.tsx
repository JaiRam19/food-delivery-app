"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { ProductTile } from "@/components/product-card";
import { RequireAuth } from "@/components/require-auth";
import { ErrorState, PageLoader, ServiceTag } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";
import { useCart } from "@/lib/cart-store";
import { dateOnly, money } from "@/lib/format";
import { productApi } from "@/lib/services";

function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const add = useCart((s) => s.add);
  const [qty, setQty] = useState(1);
  const product = useQuery({ queryKey: ["product", id], queryFn: () => productApi.get(Number(id)), retry: false });

  if (product.isLoading) return <PageLoader />;
  if (product.isError) {
    const forbidden = product.error instanceof ApiError && product.error.status === 403;
    return (
      <div className="container-page py-10">
        {forbidden ? (
          <div className="card p-8 text-center">
            <div className="text-5xl">🛡️</div>
            <h2 className="mt-3 text-lg font-bold text-royal-900">Data role required</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              product-service checks the <code>data-roles</code> claim for <code>DATA_ROLE_PRODUCT_CATEGORY_&lt;CATEGORY&gt;</code>. Ask an admin to
              assign it in Keycloak.
            </p>
          </div>
        ) : (
          <ErrorState error={product.error} onRetry={() => product.refetch()} />
        )}
      </div>
    );
  }
  const p = product.data!;
  const out = p.stock <= 0;

  return (
    <div className="container-page py-10">
      <Link href="/menu" className="btn-ghost mb-6 -ml-3">
        <ArrowLeft className="h-4 w-4" /> Back to menu
      </Link>
      <div className="grid gap-10 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card p-4">
          <ProductTile category={p.productCategory} size="lg" />
        </motion.div>
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
          <span className="chip bg-royal-50 text-royal-600">{p.productCategory}</span>
          <h1 className="mt-3 text-4xl font-extrabold text-royal-900">{p.productName}</h1>
          <p className="mt-4 text-3xl font-extrabold text-peach-500">{money(p.price)}</p>

          <dl className="mt-6 grid grid-cols-3 gap-3 text-sm">
            {[
              ["In stock", String(p.stock)],
              ["Manufactured", dateOnly(p.manufactureDate)],
              ["Best before", dateOnly(p.expirationDate)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-royal-50 p-3">
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="mt-0.5 font-bold text-royal-900">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex items-center gap-4">
            <div className="flex items-center rounded-xl bg-white ring-1 ring-royal-100">
              <button className="p-3 text-royal-600 hover:bg-royal-50" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                <Minus className="h-4 w-4" />
              </button>
              <motion.span key={qty} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="w-10 text-center font-bold">
                {qty}
              </motion.span>
              <button className="p-3 text-royal-600 hover:bg-royal-50" onClick={() => setQty((q) => Math.min(p.stock, q + 1))}>
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              className="btn-accent flex-1 py-3 text-base"
              disabled={out}
              onClick={() => {
                add(p, qty);
                toast.success(`${qty} × ${p.productName} added to cart`);
              }}
            >
              <ShoppingBag className="h-5 w-5" /> {out ? "Out of stock" : `Add to cart · ${money(p.price * qty)}`}
            </button>
          </div>
          <div className="mt-6">
            <ServiceTag name="product-service · GET /api/products/{id} (data-role check)" />
          </div>
        </motion.div>
      </div>
    </div>
  );
}

export default function ProductPage() {
  return (
    <RequireAuth>
      <ProductDetail />
    </RequireAuth>
  );
}
