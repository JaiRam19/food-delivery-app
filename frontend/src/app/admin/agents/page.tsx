"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { HBarChart, StatTile } from "@/components/admin/charts";
import { ModeBadge } from "@/components/ai/chat-view";
import { ErrorState, Field, Modal, PageHeader } from "@/components/ui";
import { toast } from "@/components/ui/toast";
import { aiApi } from "@/lib/ai/client";
import type { Agent } from "@/lib/ai/types";
import { cn } from "@/lib/format";

const BLANK: Omit<Agent, "id"> = {
  name: "", description: "", icon: "🤖", framework: "spring-ai", model: "claude-sonnet-5-5", temperature: 0.5,
  systemPrompt: "You are a helpful assistant for CodeWave Eats.", tools: [], ragCollections: [], enabled: true,
};
const MODELS = ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "gpt-4o", "llama3.1 (ollama)"];

function AgentForm({ initial, onDone }: { initial?: Agent; onDone: () => void }) {
  const qc = useQueryClient();
  const tools = useQuery({ queryKey: ["ai-tools"], queryFn: aiApi.tools });
  const [a, setA] = useState<Omit<Agent, "id"> & { id?: string }>(initial ?? BLANK);
  const save = useMutation({
    mutationFn: () => (initial ? aiApi.updateAgent(a as Agent) : aiApi.createAgent(a)),
    onSuccess: () => {
      toast.success("Agent saved");
      qc.invalidateQueries({ queryKey: ["ai-agents"] });
      onDone();
    },
    onError: (e) => toast.error(String(e)),
  });
  const toggleTool = (t: string) => setA({ ...a, tools: a.tools.includes(t) ? a.tools.filter((x) => x !== t) : [...a.tools, t] });

  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid gap-4 sm:grid-cols-[80px_1fr]">
        <Field label="Icon"><input className="input text-center text-xl" value={a.icon} onChange={(e) => setA({ ...a, icon: e.target.value })} /></Field>
        <Field label="Name"><input required className="input" value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} /></Field>
      </div>
      <Field label="Description"><input className="input" value={a.description} onChange={(e) => setA({ ...a, description: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Framework">
          <select className="input" value={a.framework} onChange={(e) => setA({ ...a, framework: e.target.value as Agent["framework"] })}>
            <option value="spring-ai">Spring AI</option>
            <option value="langchain4j">LangChain4j</option>
          </select>
        </Field>
        <Field label="Model">
          <input list="models" className="input" value={a.model} onChange={(e) => setA({ ...a, model: e.target.value })} />
          <datalist id="models">{MODELS.map((m) => <option key={m} value={m} />)}</datalist>
        </Field>
        <Field label={`Temperature · ${a.temperature}`}>
          <input type="range" min="0" max="1" step="0.1" className="w-full accent-royal-500" value={a.temperature} onChange={(e) => setA({ ...a, temperature: Number(e.target.value) })} />
        </Field>
      </div>
      <Field label="System prompt"><textarea rows={4} className="input font-mono text-xs" value={a.systemPrompt} onChange={(e) => setA({ ...a, systemPrompt: e.target.value })} /></Field>
      <div>
        <span className="label">Tools (function calling)</span>
        <div className="flex flex-wrap gap-2">
          {tools.data?.map((t) => (
            <button type="button" key={t.name} title={`${t.description} · ${t.service}`} onClick={() => toggleTool(t.name)}
              className={cn("chip py-1.5 font-mono", a.tools.includes(t.name) ? "bg-royal-500 text-white" : "bg-white text-slate-600 ring-1 ring-royal-100")}>
              {t.name}
            </button>
          ))}
        </div>
      </div>
      <Field label="RAG collections (comma separated)">
        <input className="input" value={a.ragCollections.join(", ")} onChange={(e) => setA({ ...a, ragCollections: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} />
      </Field>
      <label className="flex items-center gap-2 text-sm font-medium text-slate-600">
        <input type="checkbox" className="accent-royal-500" checked={a.enabled} onChange={(e) => setA({ ...a, enabled: e.target.checked })} /> Enabled (visible to customers)
      </label>
      <div className="flex justify-end"><button className="btn-primary" disabled={save.isPending}>Save agent</button></div>
    </form>
  );
}

export default function AdminAgents() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<Agent | "new" | null>(null);
  const agents = useQuery({ queryKey: ["ai-agents"], queryFn: aiApi.agents });
  const usage = useQuery({ queryKey: ["ai-usage"], queryFn: aiApi.usage, refetchInterval: 10_000 });
  const mode = useQuery({ queryKey: ["ai-mode"], queryFn: aiApi.mode });
  const del = useMutation({
    mutationFn: aiApi.deleteAgent,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ai-agents"] }),
  });
  const name = (id: string) => agents.data?.find((a) => a.id === id);

  return (
    <div className="space-y-6">
      <PageHeader title="AI agents" subtitle="Configure Spring AI / LangChain4j agents served by ai-service"
        action={<div className="flex items-center gap-2"><ModeBadge mode={mode.data} /><button className="btn-primary" onClick={() => setEdit("new")}><Plus className="h-4 w-4" /> New agent</button></div>} />

      {usage.data && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Requests" emoji="💬" value={String(usage.data.totals.requests)} />
          <StatTile label="Tokens" emoji="🔤" value={usage.data.totals.totalTokens.toLocaleString()} delay={0.05} />
          <StatTile label="Cost" emoji="💵" value={`$${usage.data.totals.costUsd}`} delay={0.1} />
          <StatTile label="Avg latency" emoji="⏱" value={`${(usage.data.totals.avgLatencyMs / 1000).toFixed(2)}s`} delay={0.15} />
        </div>
      )}

      {agents.isError ? (
        <ErrorState error={agents.error} onRetry={() => agents.refetch()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {agents.data?.map((a, i) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={cn("card p-5", !a.enabled && "opacity-60")}>
              <div className="flex items-start gap-3">
                <span className="text-3xl">{a.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-royal-900">{a.name} {!a.enabled && <span className="chip bg-slate-100 text-slate-500">disabled</span>}</p>
                  <p className="text-sm text-slate-500">{a.description}</p>
                </div>
                <button className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600" onClick={() => setEdit(a)}><Pencil className="h-4 w-4" /></button>
                <button className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500" onClick={() => confirm(`Delete ${a.name}?`) && del.mutate(a.id)}><Trash2 className="h-4 w-4" /></button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <span className="chip bg-peach-50 text-peach-600">{a.framework}</span>
                <span className="chip bg-royal-50 font-mono text-royal-700">{a.model}</span>
                <span className="chip bg-royal-50 text-royal-700">temp {a.temperature}</span>
                {a.tools.map((t) => <span key={t} className="chip bg-white font-mono text-[10px] text-slate-500 ring-1 ring-royal-100">{t}</span>)}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {usage.data && (
        <section className="card p-5">
          <h2 className="mb-4 font-bold text-royal-900">Tokens by agent</h2>
          <HBarChart
            data={usage.data.byAgent.map((u) => ({ label: name(u.agentId)?.name ?? u.agentId, marker: name(u.agentId)?.icon, value: u.totalTokens, hint: `${u.requests} req · $${u.costUsd}` }))}
            format={(v) => v.toLocaleString()}
          />
        </section>
      )}

      <Modal open={edit !== null} onClose={() => setEdit(null)} title={edit === "new" ? "New agent" : "Edit agent"} wide>
        {edit !== null && <AgentForm initial={edit === "new" ? undefined : edit} onDone={() => setEdit(null)} />}
      </Modal>
    </div>
  );
}
