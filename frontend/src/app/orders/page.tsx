"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { CalendarRange, ChevronRight, X } from "lucide-react";
import { useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { EmptyState, ErrorState, PageHeader, ServiceTag, StatusBadge } from "@/components/ui";
import { deliveryState } from "@/lib/delivery";
import { dateOnly, dateTime, isoDate, money } from "@/lib/format";
import { useMe, useNow } from "@/lib/hooks";
import { orderApi } from "@/lib/services";
import type { OrderResponse } from "@/lib/types";

function OrderRow({ o, i, now }: { o: OrderResponse; i: number; now: number }) {
  const d = deliveryState(o.status, o.createdAt, o.updatedAt, now);
  const label = d.cancelled ? "CANCELLED" : d.stage.key === "PLACED" ? "PENDING" : d.stage.key;
  const pct = d.cancelled ? 0 : ((d.stageIndex + d.stageProgress) / 5) * 100;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.4) }}>
      <Link href={`/orders/${o.orderId}`} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lg">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-royal-50 text-2xl">{d.cancelled ? "🚫" : d.stage.emoji}</div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-royal-900">Order #{o.orderId}</span>
            <StatusBadge status={label} />
          </div>
          <p className="mt-0.5 truncate text-sm text-slate-500">
            {o.orderItems?.map((it) => `${it.quantity}× ${it.productName}`).join(", ") || "—"}
          </p>
          <div className="mt-2 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-royal-50">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-royal-400 to-peach-400" initial={{ width: 0 }} animate={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="text-right">
          <p className="font-extrabold text-royal-800">{money(o.grandTotal)}</p>
          <p className="text-xs text-slate-400">{dateTime(o.createdAt)}</p>
        </div>
        <ChevronRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-royal-500" />
      </Link>
    </motion.div>
  );
}

function Orders() {
  const userId = useMe().data!.userId!;
  const now = useNow(2000);
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [draft, setDraft] = useState(() => ({ from: isoDate(new Date(Date.now() - 30 * 864e5)), to: isoDate(new Date()) }));

  const orders = useQuery({
    queryKey: ["orders", userId, range],
    queryFn: () => (range ? orderApi.filter(userId, range.from, range.to) : orderApi.allForUser(userId)),
    refetchInterval: (q) => (q.state.data?.some((o) => o.status === "PENDING") ? 3000 : false),
  });
  const history = useQuery({ queryKey: ["history", userId], queryFn: () => orderApi.history(userId) });

  const sorted = [...(orders.data ?? [])].sort((a, b) => b.orderId - a.orderId);
  const spent = history.data?.orders.filter((o) => o.status !== "CANCELLED").reduce((n, o) => n + (o.totalAmount ?? 0), 0) ?? 0;

  return (
    <div className="container-page py-10">
      <PageHeader title="My orders" subtitle="Live status for every order" action={<ServiceTag name="order-service" />} />

      {history.data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          {[
            ["Total orders", String(history.data.orders.length), "🧾"],
            ["Total spent", money(spent), "💰"],
            ["Last order", dateOnly(history.data.orders.at(-1)?.orderDate), "📅"],
          ].map(([k, v, e], i) => (
            <motion.div key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="card flex items-center gap-4 p-5">
              <span className="text-3xl">{e}</span>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase">{k}</p>
                <p className="text-xl font-extrabold text-royal-900">{v}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="card mb-6 flex flex-wrap items-end gap-3 p-4">
        <CalendarRange className="mb-2.5 h-5 w-5 text-royal-500" />
        <label>
          <span className="label">From</span>
          <input type="date" className="input" value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        </label>
        <label>
          <span className="label">To</span>
          <input type="date" className="input" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        </label>
        <button className="btn-primary" onClick={() => setRange(draft)}>
          Filter
        </button>
        {range && (
          <button className="btn-ghost" onClick={() => setRange(null)}>
            <X className="h-4 w-4" /> Clear
          </button>
        )}
        <span className="ml-auto self-center">
          <ServiceTag name={range ? "GET /api/orders/filter-orders" : "GET /api/orders/all/{userId}"} />
        </span>
      </div>

      {orders.isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24" />
          ))}
        </div>
      ) : orders.isError ? (
        <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
      ) : sorted.length === 0 ? (
        <EmptyState emoji="🍽️" title="No orders yet" text={range ? "No orders in this date range." : "Your first order is a few taps away."} action={<Link href="/menu" className="btn-primary">Order now</Link>} />
      ) : (
        <div className="space-y-3">
          {sorted.map((o, i) => (
            <OrderRow key={o.orderId} o={o} i={i} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <RequireAuth>
      <Orders />
    </RequireAuth>
  );
}
