"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { ErrorState, PageHeader } from "@/components/ui";
import { request } from "@/lib/api";
import { cn } from "@/lib/format";

interface Health {
  checkedAt: string;
  results: { name: string; group: "service" | "infra"; status: "UP" | "DOWN"; httpStatus: number; latencyMs: number; link: string }[];
  registry: { name: string; instances: { id: string; ip: string; port: number; status: string }[] }[];
}

function Grid({ items }: { items: Health["results"] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((r, i) => (
        <motion.a key={r.name} href={r.link} target="_blank" rel="noreferrer" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
          className="card group flex items-center gap-3 p-4 hover:shadow-lg">
          <span className="relative flex h-3 w-3">
            {r.status === "UP" && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
            <span className={cn("relative inline-flex h-3 w-3 rounded-full", r.status === "UP" ? "bg-emerald-500" : "bg-red-500")} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-royal-900">{r.name}</p>
            <p className="text-xs text-slate-400">{r.status === "UP" ? "✓ UP" : "✗ DOWN"} · HTTP {r.httpStatus || "—"} · {r.latencyMs}ms</p>
          </div>
          <ExternalLink className="h-4 w-4 text-slate-300 group-hover:text-royal-500" />
        </motion.a>
      ))}
    </div>
  );
}

export default function SystemPage() {
  const health = useQuery({ queryKey: ["system-health"], queryFn: () => request<Health>("/api/system", "/health"), refetchInterval: 15_000 });
  return (
    <div className="space-y-6">
      <PageHeader title="System health" subtitle={health.data ? `Checked ${new Date(health.data.checkedAt).toLocaleTimeString()} · every 15s` : "Probing services…"}
        action={<button className="btn-outline" onClick={() => health.refetch()}><RefreshCw className={cn("h-4 w-4", health.isFetching && "animate-spin")} /> Refresh</button>} />
      {health.isError ? (
        <ErrorState error={health.error} onRetry={() => health.refetch()} />
      ) : !health.data ? (
        <div className="skeleton h-40" />
      ) : (
        <>
          <section><h2 className="mb-3 font-bold text-royal-900">Microservices</h2><Grid items={health.data.results.filter((r) => r.group === "service")} /></section>
          <section><h2 className="mb-3 font-bold text-royal-900">Infrastructure (docker compose)</h2><Grid items={health.data.results.filter((r) => r.group === "infra")} /></section>
          <section className="card p-5">
            <h2 className="mb-3 font-bold text-royal-900">Eureka registry</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {health.data.registry.map((a) => (
                <div key={a.name} className="rounded-xl bg-royal-50 p-3 text-sm">
                  <p className="font-bold text-royal-900">{a.name}</p>
                  {a.instances.map((i) => <p key={i.id} className="font-mono text-xs text-slate-500">{i.ip}:{i.port} · {i.status}</p>)}
                </div>
              ))}
              {!health.data.registry.some((a) => a.name === "AI-SERVICE") && (
                <div className="rounded-xl border border-dashed border-peach-300 bg-peach-50 p-3 text-sm">
                  <p className="font-bold text-peach-600">AI-SERVICE</p>
                  <p className="text-xs text-slate-500">Not registered yet: the frontend uses the built-in mock.</p>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
