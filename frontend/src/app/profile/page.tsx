"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { signOut, useSession } from "next-auth/react";
import { motion } from "motion/react";
import { MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { AddressForm } from "@/components/address-form";
import { RequireAuth } from "@/components/require-auth";
import { EmptyState, ErrorState, Field, Modal, PageHeader, ServiceTag, Spinner } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { friendlyError } from "@/lib/api";
import { cn } from "@/lib/format";
import { useMe } from "@/lib/hooks";
import { addressApi, userApi } from "@/lib/services";
import type { AddressDto, UserDto } from "@/lib/types";

const TABS = ["Details", "Addresses", "Account"] as const;

function Details({ me }: { me: UserDto }) {
  const qc = useQueryClient();
  const [form, setForm] = useState(me);
  const save = useMutation({
    mutationFn: () => userApi.update(me.userId!, form),
    onSuccess: () => {
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <form
      className="card space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name">
          <input className="input" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Last name">
          <input className="input" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Email" hint="Linked to your Keycloak account">
          <input className="input bg-royal-50" value={form.email} disabled />
        </Field>
        <Field label="Phone">
          <input className="input" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} />
        </Field>
      </div>
      <div className="flex items-center justify-between">
        <ServiceTag name={`user-service · PUT /api/users/update/${me.userId}`} />
        <button className="btn-primary" disabled={save.isPending}>
          {save.isPending && <Spinner className="h-4 w-4 text-white" />} Save changes
        </button>
      </div>
    </form>
  );
}

function Addresses({ userId }: { userId: number }) {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<AddressDto | "new" | null>(null);
  const list = useQuery({ queryKey: ["addresses", userId], queryFn: () => addressApi.allForUser(userId) });
  const del = useMutation({
    mutationFn: (id: number) => addressApi.remove(id),
    onSuccess: () => {
      toast.success("Address deleted");
      qc.invalidateQueries({ queryKey: ["addresses", userId] });
    },
    onError: (e) => toast.error(friendlyError(e)),
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <ServiceTag name="address-service" />
        <button className="btn-primary" onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> Add address
        </button>
      </div>
      {list.isLoading ? (
        <div className="skeleton h-28" />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.data?.length === 0 ? (
        <EmptyState emoji="🏠" title="No addresses yet" text="Add one to start ordering." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.data?.map((a, i) => (
            <motion.div key={a.addressKey.addressId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-peach-500" />
                <div className="flex-1">
                  <p className="font-semibold text-royal-900">{a.fullAddress}</p>
                  <p className="text-sm text-slate-500">
                    {a.city}, {a.state} {a.zipCode} · {a.country}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-400">addressId {a.addressKey.addressId}</p>
                </div>
                <button className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600" onClick={() => setEditing(a)}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => confirm("Delete this address?") && del.mutate(a.addressKey.addressId!)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "New address" : "Edit address"}>
        {editing !== null && <AddressForm userId={userId} initial={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function Account({ me }: { me: UserDto }) {
  const del = useMutation({
    mutationFn: () => userApi.remove(me.userId!),
    onSuccess: () => {
      toast.success("Profile deleted");
      fetch("/api/logout", { method: "POST" }).finally(() => signOut({ callbackUrl: "/" }));
    },
    onError: (e) => toast.error(friendlyError(e)),
  });
  return (
    <div className="card p-6">
      <h3 className="font-bold text-red-600">Danger zone</h3>
      <p className="mt-1 text-sm text-slate-500">
        Deletes your user-service profile (userId {me.userId}). Your Keycloak login stays; you&apos;ll be asked to create a new profile next time.
      </p>
      <button className="btn-danger mt-4" disabled={del.isPending} onClick={() => confirm("Delete your profile permanently?") && del.mutate()}>
        <Trash2 className="h-4 w-4" /> Delete my profile
      </button>
    </div>
  );
}

function Profile() {
  const me = useMe().data!;
  const { data } = useSession();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Details");
  return (
    <div className="container-page max-w-4xl py-10">
      <PageHeader title={`Hi, ${me.firstName} 👋`} subtitle={`${data?.user?.email} · userId ${me.userId} · roles: ${(data?.roles ?? []).filter((r) => r.startsWith("ROLE_")).join(", ")}`} />
      <div className="mb-6 inline-flex rounded-xl bg-royal-50 p-1">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("relative rounded-lg px-4 py-2 text-sm font-semibold", tab === t ? "text-royal-800" : "text-slate-500")}>
            {tab === t && <motion.span layoutId="profile-tab" className="absolute inset-0 rounded-lg bg-white shadow-sm" />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>
      {tab === "Details" && <Details me={me} />}
      {tab === "Addresses" && <Addresses userId={me.userId!} />}
      {tab === "Account" && <Account me={me} />}
    </div>
  );
}

export default function ProfilePage() {
  return (
    <RequireAuth>
      <Profile />
    </RequireAuth>
  );
}
