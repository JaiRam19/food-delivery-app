"use client";

import { useQueries } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { Search } from "lucide-react";
import { Suspense, useMemo, useState } from "react";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { RequireAuth } from "@/components/require-auth";
import { EmptyState, ErrorState, PageHeader, ServiceTag } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import { productApi } from "@/lib/services";
import { cn } from "@/lib/format";

function Menu() {
  const params = useSearchParams();
  const router = useRouter();
  const active = params.get("category") ?? "All";
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"name" | "price-asc" | "price-desc">("name");

  const cats = active === "All" ? CATEGORIES.map((c) => c.name) : [active];
  const results = useQueries({
    queries: cats.map((c) => ({ queryKey: ["products", "category", c], queryFn: () => productApi.byCategory(c) })),
  });
  const loading = results.some((r) => r.isLoading);
  const failed = results.find((r) => r.isError);

  const products = useMemo(() => {
    const all = results.flatMap((r) => r.data ?? []);
    const filtered = all.filter((p) => p.productName.toLowerCase().includes(q.toLowerCase()));
    return filtered.sort((a, b) =>
      sort === "name" ? a.productName.localeCompare(b.productName) : sort === "price-asc" ? a.price - b.price : b.price - a.price,
    );
  }, [results, q, sort]);

  const select = (c: string) => router.replace(c === "All" ? "/menu" : `/menu?category=${encodeURIComponent(c)}`, { scroll: false });

  return (
    <div className="container-page py-10">
      <PageHeader title="Menu" subtitle="Fresh picks across every category" action={<ServiceTag name="product-service · /all-products/category/{c}" />} />

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="name">Sort: Name</option>
          <option value="price-asc">Price: low → high</option>
          <option value="price-desc">Price: high → low</option>
        </select>
      </div>

      <div className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-2">
        {[{ name: "All", emoji: "✨" }, ...CATEGORIES].map((c) => (
          <button
            key={c.name}
            onClick={() => select(c.name)}
            className={cn("relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition", active === c.name ? "text-white" : "bg-white text-slate-600 ring-1 ring-royal-100 hover:ring-royal-300")}
          >
            {active === c.name && <motion.span layoutId="cat-pill" className="absolute inset-0 rounded-full bg-royal-500 shadow-md shadow-royal-500/30" />}
            <span className="relative">
              {c.emoji} {c.name}
            </span>
          </button>
        ))}
      </div>

      {failed ? (
        <ErrorState error={failed.error} onRetry={() => results.forEach((r) => r.refetch())} />
      ) : loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState emoji="🔍" title="Nothing here yet" text="Try another category or search term." />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <ProductCard key={p.productId} product={p} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MenuPage() {
  return (
    <RequireAuth>
      <Suspense>
        <Menu />
      </Suspense>
    </RequireAuth>
  );
}
