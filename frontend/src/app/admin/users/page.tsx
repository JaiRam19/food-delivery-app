"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Download, FileUp, RefreshCw, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { ErrorState, Modal, PageHeader, ServiceTag, Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { orderApi, userApi } from "@/lib/services";
import type { BulkRegistrationStatus, UserDto } from "@/lib/types";

const CSV_TEMPLATE = "firstName,lastName,email,phoneNumber\nRavi,Kumar,ravi@example.com,9000000001\n";

function BulkRegister() {
  const input = useRef<HTMLInputElement>(null);
  const [req, setReq] = useState<string>("");
  const upload = useMutation({
    mutationFn: (f: File) => userApi.bulkRegister(f),
    onSuccess: (s) => {
      setReq(s.requestId);
      toast.success(`Accepted · request ${s.requestId}`);
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  const status = useQuery({
    queryKey: ["bulk", req],
    queryFn: () => userApi.bulkStatus(req),
    enabled: !!req,
    refetchInterval: (q) => (q.state.data && ["COMPLETED", "FAILED"].includes(q.state.data.status) ? false : 3000),
  });
  const s: BulkRegistrationStatus | undefined = status.data;
  const pct = s && s.totalCount ? (s.processedCount / s.totalCount) * 100 : 0;

  return (
    <section className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold text-royal-900">Bulk registration (CSV)</h2>
        <ServiceTag name="POST /bulk-register · GET /bulk-status/{id}" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn-primary" onClick={() => input.current?.click()} disabled={upload.isPending}>
          {upload.isPending ? <Spinner className="h-4 w-4 text-white" /> : <FileUp className="h-4 w-4" />} Upload CSV
        </button>
        <a className="btn-ghost" href={`data:text/csv;charset=utf-8,${encodeURIComponent(CSV_TEMPLATE)}`} download="users-template.csv">
          <Download className="h-4 w-4" /> Template
        </a>
        <input ref={input} type="file" accept=".csv" hidden onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
        <div className="ml-auto flex items-center gap-2">
          <input className="input w-44 py-1.5" placeholder="Request id" value={req} onChange={(e) => setReq(e.target.value)} />
          <button className="btn-outline px-3" onClick={() => status.refetch()} disabled={!req}><RefreshCw className="h-4 w-4" /></button>
        </div>
      </div>
      {status.isError && <p className="mt-3 text-sm text-red-500">{friendlyError(status.error)}</p>}
      {s && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-xl bg-royal-50 p-4 text-sm">
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-semibold text-royal-900">{s.requestId} · {s.status}</span>
            <span className="text-slate-500">updated {dateTime(s.updatedAt)}</span>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">
            <motion.div className="h-full rounded-full bg-royal-500" animate={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">
            processed {s.processedCount}/{s.totalCount} · ✅ {s.successCount} · ❌ {s.failureCount} · failures file: {s.failureFilePath}
          </p>
        </motion.div>
      )}
      <p className="mt-3 text-xs text-slate-400">Note: user-service&apos;s processFile() isn&apos;t implemented yet, so the status stays ACCEPTED.</p>
    </section>
  );
}

function UserOrders({ user }: { user: UserDto }) {
  const h = useQuery({ queryKey: ["history", user.userId], queryFn: () => orderApi.history(user.userId!) });
  if (h.isLoading) return <div className="skeleton h-20" />;
  if (h.isError) return <ErrorState error={h.error} />;
  return (
    <div className="space-y-2 text-sm">
      <p className="text-slate-500">{h.data?.email} · {h.data?.phone}</p>
      {h.data?.orders.length === 0 && <p className="text-slate-400">No orders.</p>}
      {h.data?.orders.map((o) => (
        <div key={o.orderId} className="flex justify-between rounded-lg bg-royal-50 px-3 py-2">
          <span>#{o.orderId} · {o.orderDate}</span>
          <span className="font-semibold">{o.status} · ₹{o.totalAmount}</span>
        </div>
      ))}
    </div>
  );
}

export default function AdminUsers() {
  const qc = useQueryClient();
  const [view, setView] = useState<UserDto | null>(null);
  const [q, setQ] = useState("");
  const users = useQuery({ queryKey: ["admin-users"], queryFn: userApi.all });
  const del = useMutation({
    mutationFn: (id: number) => userApi.remove(id),
    onSuccess: () => {
      toast.success("User deleted");
      qc.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  const list = (users.data ?? []).filter((u) => `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-6">
      <PageHeader title="Users" subtitle="user-service profiles" action={<ServiceTag name="GET /api/users/all-users" />} />
      <BulkRegister />
      <input className="input max-w-sm" placeholder="Search users…" value={q} onChange={(e) => setQ(e.target.value)} />
      {users.isError ? (
        <ErrorState error={users.error} onRetry={() => users.refetch()} />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-royal-100 text-xs text-slate-500 uppercase">
                {["ID", "Name", "Email", "Phone", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {users.isLoading && <tr><td colSpan={5} className="p-4"><div className="skeleton h-8" /></td></tr>}
              {list.map((u) => (
                <tr key={u.userId} className="border-b border-royal-50 last:border-0 hover:bg-royal-50/50">
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-400">{u.userId}</td>
                  <td className="px-4 py-2.5 font-semibold text-royal-900">{u.firstName} {u.lastName}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.phoneNumber}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button className="mr-2 text-xs font-semibold text-royal-600 hover:underline" onClick={() => setView(u)}>Orders</button>
                    <button className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => confirm(`Delete ${u.email}?`) && del.mutate(u.userId!)}><Trash2 className="h-4 w-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title={view ? `${view.firstName} ${view.lastName}` : ""}>
        {view && <UserOrders user={view} />}
      </Modal>
    </div>
  );
}
