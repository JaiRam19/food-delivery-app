"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { DataTable, HBarChart, StatTile } from "@/components/admin/charts";
import { ErrorState, PageHeader, ServiceTag } from "@/components/ui";
import { CATEGORIES } from "@/lib/categories";
import { isoDate, money } from "@/lib/format";
import { analyticsApi, orderApi, productApi, userApi } from "@/lib/services";
import type { CustomResponse } from "@/lib/types";

/** analytics endpoints return human-readable strings; parse them into numbers for charts */
function parseSales(rows: CustomResponse[] = []) {
  const byProduct = new Map<string, { orders: number; sales: number }>();
  for (const r of rows) {
    const name = r.message.match(/Product Name:\s*([^,]+)/)?.[1]?.trim();
    const orders = Number(r.message.match(/Total orders:\s*([\d.]+)/)?.[1] ?? 0);
    const sales = Number(r.message.match(/Total Sales:\s*([\d.]+)/)?.[1] ?? 0);
    if (!name) continue;
    const prev = byProduct.get(name) ?? { orders: 0, sales: 0 };
    byProduct.set(name, { orders: prev.orders + orders, sales: prev.sales + sales });
  }
  return [...byProduct.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.sales - a.sales);
}

function parseTopUsers(rows: CustomResponse[] = []) {
  return rows.map((r) => {
    const i = r.message.lastIndexOf(",");
    const name = r.message.slice(0, i).trim() || "(user missing in user-service)";
    return { label: name, value: Number(r.message.slice(i + 1)) };
  });
}

const STATUS_ICON: Record<string, string> = { PENDING: "⏳", CONFIRMED: "✅", SHIPPED: "🛵", DELIVERED: "🎉", CANCELLED: "🚫" };

export default function AdminDashboard() {
  const [range, setRange] = useState({ from: "2024-01-01", to: isoDate(new Date()) });
  const [category, setCategory] = useState("Beverages");
  const [cf, setCf] = useState(false);

  const users = useQuery({ queryKey: ["admin-users"], queryFn: userApi.all });
  const orders = useQuery({ queryKey: ["admin-orders"], queryFn: orderApi.all });
  const products = useQuery({ queryKey: ["admin-products"], queryFn: productApi.all });
  const sales = useQuery({ queryKey: ["sales", range], queryFn: () => analyticsApi.totalCountSales(range.from, range.to) });
  const topUsers = useQuery({ queryKey: ["top-users"], queryFn: analyticsApi.topUsers });
  const topProduct = useQuery({ queryKey: ["top-product", category, cf], queryFn: () => analyticsApi.topProduct(category, cf) });

  const revenue = orders.data?.filter((o) => o.status !== "CANCELLED").reduce((n, o) => n + (o.totalAmount ?? 0), 0) ?? 0;
  const statusCounts = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => ({
    label: s,
    marker: STATUS_ICON[s],
    value: orders.data?.filter((o) => o.status === s).length ?? 0,
  }));
  const salesRows = parseSales(sales.data);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live numbers from user, order, product and analytics services" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Users" emoji="👥" value={users.data ? String(users.data.length) : "…"} sub="user-service" />
        <StatTile label="Orders" emoji="🧾" value={orders.data ? String(orders.data.length) : "…"} sub="order-service" delay={0.05} />
        <StatTile label="Revenue" emoji="💰" value={orders.data ? money(revenue) : "…"} sub="excluding cancelled" delay={0.1} />
        <StatTile label="Products" emoji="📦" value={products.data ? String(products.data.length) : "…"} sub={`${products.data?.filter((p) => p.stock < 50).length ?? 0} low on stock`} delay={0.15} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-royal-900">Sales by product</h2>
            <ServiceTag name="order-service · /api/analytics/total-count-sales" />
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            <input type="date" className="input w-auto py-1.5" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
            <input type="date" className="input w-auto py-1.5" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
          </div>
          {sales.isError ? (
            <ErrorState error={sales.error} />
          ) : (
            <HBarChart data={salesRows.slice(0, 8).map((r) => ({ label: r.label, value: r.sales, hint: `${r.orders} orders` }))} format={money} empty={sales.isLoading ? "Loading…" : "No sales in range"} />
          )}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-royal-900">Top customers by order value</h2>
            <ServiceTag name="analytics-service · /top-users" />
          </div>
          {topUsers.isError ? <ErrorState error={topUsers.error} /> : <HBarChart data={parseTopUsers(topUsers.data)} format={money} empty={topUsers.isLoading ? "Loading…" : "No data"} />}
        </section>

        <section className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-royal-900">Orders by status</h2>
            <ServiceTag name="order-service · /all-orders" />
          </div>
          <HBarChart data={statusCounts} empty={orders.isLoading ? "Loading…" : "No orders"} />
        </section>

        <section className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-royal-900">Top product in category</h2>
            <ServiceTag name={`analytics-service · /${cf ? "top-product-cf" : "top-product"}`} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="input w-auto py-1.5" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.name}>{c.name}</option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" className="accent-royal-500" checked={cf} onChange={(e) => setCf(e.target.checked)} /> CompletableFuture variant
            </label>
          </div>
          <div className="mt-5 rounded-2xl bg-gradient-to-br from-peach-50 to-royal-50 p-6 text-center">
            {topProduct.isLoading ? (
              <div className="skeleton mx-auto h-6 w-2/3" />
            ) : topProduct.isError ? (
              <p className="text-sm text-red-500">Couldn&apos;t load: {String((topProduct.error as Error).message)}</p>
            ) : (
              <>
                <p className="text-4xl">🏆</p>
                <p className="mt-2 font-bold text-royal-900">{topProduct.data?.message ?? "No orders in this category yet"}</p>
              </>
            )}
          </div>
        </section>
      </div>

      <section className="card mt-6 p-5">
        <h2 className="mb-3 font-bold text-royal-900">Sales table</h2>
        <DataTable head={["Product", "Orders", "Sales"]} rows={salesRows.map((r) => [r.label, r.orders, money(r.sales)])} />
      </section>
    </div>
  );
}
