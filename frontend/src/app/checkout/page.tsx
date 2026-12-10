"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Check, MapPin, Plus } from "lucide-react";
import { useState } from "react";
import { AddressForm } from "@/components/address-form";
import { RequireAuth } from "@/components/require-auth";
import { EmptyState, ErrorState, Modal, PageHeader, ServiceTag, Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { cartSubtotal, toOrderItems, useCart } from "@/lib/cart-store";
import { cn, money } from "@/lib/format";
import { useMe, useMounted } from "@/lib/hooks";
import { addressApi, orderApi, productApi } from "@/lib/services";
import type { OrderResponse, OrderVersion } from "@/lib/types";

const FLOWS: { v: OrderVersion; title: string; desc: string; badge: string }[] = [
  { v: "v3", title: "Event-driven (Kafka saga)", desc: "Saved as PENDING, then order-events → product-service → product-events confirms it.", badge: "Recommended" },
  { v: "v1", title: "Synchronous REST", desc: "order-service calls user, address and product services over Feign and confirms right away.", badge: "Classic" },
  { v: "v2", title: "Async create", desc: "Validates over REST and saves as PENDING; returns a message (no order id).", badge: "Learning" },
];

function PlacingOverlay({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-white/90 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="text-7xl" animate={{ y: [0, -20, 0], rotate: [0, -10, 10, 0] }} transition={{ duration: 1, repeat: Infinity }}>
            🧾
          </motion.div>
          <p className="mt-6 text-lg font-bold text-royal-900">Placing your order…</p>
          <div className="mt-4 flex gap-2">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="h-2.5 w-2.5 rounded-full bg-peach-400" animate={{ scale: [1, 1.6, 1] }} transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }} />
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Checkout() {
  const me = useMe().data!;
  const userId = me.userId!;
  const { lines, clear } = useCart();
  const mounted = useMounted();
  const router = useRouter();
  const [chosenAddressId, setAddressId] = useState<number | null>(null);
  const [version, setVersion] = useState<OrderVersion>("v3");
  const [adding, setAdding] = useState(false);

  const addresses = useQuery({ queryKey: ["addresses", userId], queryFn: () => addressApi.allForUser(userId) });
  const items = toOrderItems(lines);
  const subtotal = cartSubtotal(lines);
  const total = useQuery({
    queryKey: ["calc-total", items],
    queryFn: () => productApi.calculateTotal(items),
    enabled: items.length > 0,
  });

  // default to the first saved address until the user picks one
  const addressId = chosenAddressId ?? addresses.data?.[0]?.addressKey.addressId ?? null;

  const place = useMutation({
    mutationFn: () => orderApi.place(version, { userId, addressId: addressId!, items }),
    onSuccess: (res) => {
      clear();
      if (typeof res === "object" && res && "orderId" in res) {
        toast.success(`Order #${(res as OrderResponse).orderId} placed!`);
        router.push(`/orders/${(res as OrderResponse).orderId}?new=1`);
      } else {
        const id = String(res).match(/order Id:\s*(\d+)/i)?.[1];
        toast.success(String(res));
        router.push(id ? `/orders/${id}?new=1` : "/orders");
      }
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  if (!mounted) return null;
  if (lines.length === 0 && !place.isSuccess)
    return (
      <div className="container-page py-16">
        <EmptyState emoji="🛒" title="Nothing to check out" action={<Link href="/menu" className="btn-primary">Browse menu</Link>} />
      </div>
    );

  return (
    <div className="container-page py-10">
      <PlacingOverlay show={place.isPending} />
      <PageHeader title="Checkout" subtitle="Pick an address and how the order should flow through the services" />
      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* Address */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-royal-900">1 · Delivery address</h2>
              <ServiceTag name="address-service" />
            </div>
            {addresses.isLoading ? (
              <div className="skeleton h-24" />
            ) : addresses.isError ? (
              <ErrorState error={addresses.error} onRetry={() => addresses.refetch()} />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.data?.map((a) => {
                  const id = a.addressKey.addressId!;
                  const sel = id === addressId;
                  return (
                    <motion.button
                      key={id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setAddressId(id)}
                      className={cn("card relative p-4 text-left transition", sel ? "ring-2 ring-royal-500" : "hover:ring-1 hover:ring-royal-200")}
                    >
                      {sel && (
                        <motion.span layoutId="addr-check" className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full bg-royal-500 text-white">
                          <Check className="h-4 w-4" />
                        </motion.span>
                      )}
                      <MapPin className="h-5 w-5 text-peach-500" />
                      <p className="mt-2 pr-6 text-sm font-semibold text-royal-900">{a.fullAddress}</p>
                      <p className="text-xs text-slate-500">
                        {a.city}, {a.state} {a.zipCode}
                      </p>
                    </motion.button>
                  );
                })}
                <button onClick={() => setAdding(true)} className="card flex min-h-28 flex-col items-center justify-center gap-1 border-dashed text-sm font-semibold text-royal-600 hover:bg-royal-50">
                  <Plus className="h-5 w-5" /> Add new address
                </button>
              </div>
            )}
          </section>

          {/* Flow */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-royal-900">2 · Order flow</h2>
              <ServiceTag name="order-service · POST /api/orders/{version}/place" />
            </div>
            <div className="grid gap-3">
              {FLOWS.map((f) => (
                <button key={f.v} onClick={() => setVersion(f.v)} className={cn("card flex items-start gap-4 p-4 text-left transition", version === f.v ? "ring-2 ring-royal-500" : "hover:ring-1 hover:ring-royal-200")}>
                  <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", version === f.v ? "border-royal-500" : "border-slate-300")}>
                    {version === f.v && <motion.span layoutId="flow-dot" className="h-2.5 w-2.5 rounded-full bg-royal-500" />}
                  </span>
                  <span className="flex-1">
                    <span className="flex items-center gap-2 font-bold text-royal-900">
                      {f.title} <span className="font-mono text-xs text-slate-400">{f.v}</span>
                      <span className="chip bg-peach-100 py-0.5 text-[10px] text-peach-600">{f.badge}</span>
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-500">{f.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-24">
          <h2 className="font-bold text-royal-900">Order summary</h2>
          <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto text-sm">
            {lines.map((l) => (
              <li key={l.productId} className="flex justify-between gap-2">
                <span className="text-slate-600">
                  {l.quantity} × {l.productName}
                </span>
                <span className="font-semibold">{money(l.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-royal-100 pt-4">
            <span className="font-bold text-royal-900">Total</span>
            <span className="text-xl font-extrabold text-royal-900">
              {total.isLoading ? <Spinner /> : money(total.data ?? subtotal)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {total.isError ? "Couldn't reach product-service; showing the cart total" : "Calculated by product-service · /calculate-total"}
          </p>
          <button className="btn-accent mt-6 w-full py-3 text-base" disabled={!addressId || place.isPending || total.isLoading} onClick={() => place.mutate()}>
            Place order · {money(total.data ?? subtotal)}
          </button>
          {!addressId && <p className="mt-2 text-center text-xs text-peach-600">Add a delivery address first</p>}
        </aside>
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="New address">
        <AddressForm
          userId={userId}
          onDone={(a) => {
            setAdding(false);
            if (a.addressKey?.addressId) setAddressId(a.addressKey.addressId);
          }}
        />
      </Modal>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <Checkout />
    </RequireAuth>
  );
}
