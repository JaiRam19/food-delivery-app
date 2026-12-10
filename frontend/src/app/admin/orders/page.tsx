"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ErrorState, PageHeader, ServiceTag, StatusBadge } from "@/components/ui";
import { dateTime, money } from "@/lib/format";
import { orderApi } from "@/lib/services";
import { cn } from "@/lib/format";

const STATUSES = ["ALL", "PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"];

export default function AdminOrders() {
  const [status, setStatus] = useState("ALL");
  const orders = useQuery({ queryKey: ["admin-orders"], queryFn: orderApi.all, refetchInterval: 10_000 });
  const list = [...(orders.data ?? [])].filter((o) => status === "ALL" || o.status === status).sort((a, b) => b.id - a.id);

  return (
    <div>
      <PageHeader title="All orders" subtitle="Auto-refreshes every 10s" action={<ServiceTag name="order-service · /all-orders" />} />
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => setStatus(s)} className={cn("chip py-1.5", status === s ? "bg-royal-500 text-white" : "bg-white text-slate-600 ring-1 ring-royal-100")}>
            {s} {s !== "ALL" && <span className="opacity-70">{orders.data?.filter((o) => o.status === s).length ?? 0}</span>}
          </button>
        ))}
      </div>
      {orders.isError ? (
        <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-royal-100 text-xs text-slate-500 uppercase">
                {["Order", "User", "Address", "Total", "Status", "Created", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {orders.isLoading && <tr><td colSpan={7} className="p-4"><div className="skeleton h-8" /></td></tr>}
              {list.map((o) => (
                <tr key={o.id} className="border-b border-royal-50 last:border-0 hover:bg-royal-50/50">
                  <td className="px-4 py-2.5 font-bold text-royal-900">#{o.id}</td>
                  <td className="px-4 py-2.5 text-slate-600">{o.userId}</td>
                  <td className="px-4 py-2.5 text-slate-600">{o.addressId}</td>
                  <td className="px-4 py-2.5 tabular-nums">{money(o.totalAmount)}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={o.status} /></td>
                  <td className="px-4 py-2.5 text-slate-500">{dateTime(o.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right"><Link className="text-xs font-semibold text-royal-600 hover:underline" href={`/orders/${o.id}`}>Track →</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
