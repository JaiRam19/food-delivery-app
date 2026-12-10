"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowLeft, MapPin, XCircle } from "lucide-react";
import { DeliveryTracker } from "@/components/delivery-tracker";
import { RequireAuth } from "@/components/require-auth";
import { ErrorState, PageLoader, ServiceTag, StatusBadge } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { deliveryState } from "@/lib/delivery";
import { dateTime, money } from "@/lib/format";
import { orderApi } from "@/lib/services";

function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const order = useQuery({
    queryKey: ["order", id],
    queryFn: () => orderApi.get(Number(id)),
    // poll while the Kafka saga is still deciding (PENDING -> CONFIRMED / CANCELLED)
    refetchInterval: (q) => (q.state.data?.status === "PENDING" ? 2000 : false),
  });
  const cancel = useMutation({
    mutationFn: () => orderApi.cancel(Number(id)),
    onSuccess: (msg) => {
      toast.success(typeof msg === "string" ? msg : "Order cancelled");
      qc.invalidateQueries({ queryKey: ["order", id] });
      qc.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  if (order.isLoading) return <PageLoader text="Finding your order…" />;
  if (order.isError)
    return (
      <div className="container-page py-10">
        <ErrorState error={order.error} onRetry={() => order.refetch()} />
      </div>
    );

  const o = order.data!;
  const d = deliveryState(o.status, o.createdAt, o.updatedAt);
  const canCancel = !d.cancelled && d.stageIndex < 3; // before "picked up"

  return (
    <div className="container-page py-10">
      <Link href="/orders" className="btn-ghost mb-4 -ml-3">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Order #{o.orderId}</h1>
          <p className="text-sm text-slate-500">Placed {dateTime(o.createdAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">backend status</span>
          <StatusBadge status={o.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <DeliveryTracker status={o.status} createdAt={o.createdAt} updatedAt={o.updatedAt} />

        <motion.aside initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
          <div className="card p-5">
            <h3 className="font-bold text-royal-900">Items</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {o.orderItems?.map((it) => (
                <li key={it.productId} className="flex justify-between gap-2">
                  <span className="text-slate-600">
                    {it.quantity} × {it.productName}
                  </span>
                  <span className="font-semibold">{money(it.totalPrice ?? it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between border-t border-royal-100 pt-3 font-extrabold text-royal-900">
              <span>Total</span>
              <span>{money(o.grandTotal)}</span>
            </div>
          </div>
          {o.addressDto && (
            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-bold text-royal-900">
                <MapPin className="h-4 w-4 text-peach-500" /> Delivering to
              </h3>
              <p className="mt-2 text-sm text-slate-600">{o.addressDto.fullAddress}</p>
              <p className="text-sm text-slate-500">
                {o.addressDto.city}, {o.addressDto.state} {o.addressDto.zipCode}
              </p>
            </div>
          )}
          {canCancel && (
            <button className="btn-danger w-full" disabled={cancel.isPending} onClick={() => confirm("Cancel this order?") && cancel.mutate()}>
              <XCircle className="h-4 w-4" /> Cancel order
            </button>
          )}
          <ServiceTag name="order-service · GET /api/orders/get/{id}" />
        </motion.aside>
      </div>
    </div>
  );
}

export default function OrderPage() {
  return (
    <RequireAuth>
      <OrderDetail />
    </RequireAuth>
  );
}
