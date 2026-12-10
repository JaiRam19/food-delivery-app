"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Activity, BookOpen, MessageSquarePlus, PanelRightClose, PanelRightOpen, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ChatMessages, Composer, ModeBadge, TraceRow } from "@/components/ai/chat-view";
import { RequireAuth } from "@/components/require-auth";
import { ErrorState, PageLoader } from "@/components/ui";
import { aiApi } from "@/lib/ai/client";
import type { Agent, ChatMessage } from "@/lib/ai/types";
import { useAgentChat } from "@/lib/ai/use-agent-chat";
import { cartCount, useCart } from "@/lib/cart-store";
import { cn } from "@/lib/format";
import { useMe } from "@/lib/hooks";

const SUGGESTIONS: Record<string, string[]> = {
  "food-concierge": ["Recommend some snacks", "What beverages do you have?", "Best Ready-to-Prepare items?"],
  "order-tracker": ["Where is my order?", "Show my recent orders", "Status of order #1"],
  "support-agent": ["What is the refund policy?", "How do I cancel an order?"],
  "nutrition-coach": ["Plan a healthy snack", "Low-sugar beverages?"],
};

function Assistant() {
  const me = useMe().data!;
  const qc = useQueryClient();
  const lines = useCart((s) => s.lines);
  const agents = useQuery({ queryKey: ["ai-agents"], queryFn: aiApi.agents });
  const mode = useQuery({ queryKey: ["ai-mode"], queryFn: aiApi.mode });
  const conversations = useQuery({ queryKey: ["ai-conversations"], queryFn: aiApi.conversations });
  const [agentId, setAgentId] = useState<string>();
  const [showTrace, setShowTrace] = useState(true);
  const agent: Agent | undefined = agents.data?.find((a) => a.id === agentId) ?? agents.data?.find((a) => a.enabled);

  const chat = useAgentChat({ agentId: agent?.id ?? "", context: () => ({ userId: me.userId, email: me.email, page: "/ai", cartItems: cartCount(lines) }) });

  // refresh the conversation list after each finished answer
  const lastStatus = chat.messages.at(-1)?.status;
  useEffect(() => {
    if (lastStatus === "done") qc.invalidateQueries({ queryKey: ["ai-conversations"] });
  }, [lastStatus, qc]);

  const openConversation = async (id: string) => {
    const c = await aiApi.conversation(id);
    setAgentId(c.agentId);
    chat.reset(
      c.messages.map((m, i): ChatMessage => ({ id: `${id}-${i}`, role: m.role, content: m.content, trace: [], citations: m.citations ?? [], status: "done" })),
      c.id,
    );
  };

  if (agents.isLoading) return <PageLoader text="Waking up the agents…" />;
  if (agents.isError)
    return (
      <div className="container-page py-10">
        <ErrorState error={agents.error} onRetry={() => agents.refetch()} />
      </div>
    );

  const lastAssistant = [...chat.messages].reverse().find((m) => m.role === "assistant");

  return (
    <div className="container-page py-6">
      <div className={cn("grid h-[calc(100vh-7.5rem)] gap-4", showTrace ? "lg:grid-cols-[260px_1fr_320px]" : "lg:grid-cols-[260px_1fr]")}>
        {/* Left: agents + conversations */}
        <aside className="card hidden flex-col overflow-hidden lg:flex">
          <div className="border-b border-royal-100 p-3">
            <p className="label px-1">Agents</p>
            <div className="space-y-1">
              {agents.data?.filter((a) => a.enabled).map((a) => (
                <button
                  key={a.id}
                  onClick={() => {
                    setAgentId(a.id);
                    chat.reset();
                  }}
                  className={cn("relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left", agent?.id === a.id ? "text-royal-900" : "text-slate-600 hover:bg-royal-50")}
                >
                  {agent?.id === a.id && <motion.span layoutId="agent-sel" className="absolute inset-0 rounded-xl bg-royal-50 ring-1 ring-royal-200" />}
                  <span className="relative text-xl">{a.icon}</span>
                  <span className="relative min-w-0">
                    <span className="block truncate text-sm font-semibold">{a.name}</span>
                    <span className="block truncate text-[10px] text-slate-400">{a.framework}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between px-4 pt-3">
            <p className="label mb-0">History</p>
            <button className="rounded-lg p-1 text-royal-600 hover:bg-royal-50" title="New chat" onClick={() => chat.reset()}>
              <MessageSquarePlus className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {conversations.data?.length === 0 && <p className="px-2 py-4 text-center text-xs text-slate-400">No conversations yet</p>}
            {conversations.data?.map((c) => (
              <div key={c.id} className={cn("group flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs", chat.conversationId === c.id ? "bg-peach-50 text-royal-900" : "text-slate-600 hover:bg-royal-50")}>
                <button className="flex-1 truncate text-left" onClick={() => openConversation(c.id)}>
                  {agents.data?.find((a) => a.id === c.agentId)?.icon} {c.title}
                </button>
                <button
                  className="opacity-0 group-hover:opacity-100"
                  onClick={async () => {
                    await aiApi.deleteConversation(c.id);
                    if (chat.conversationId === c.id) chat.reset();
                    qc.invalidateQueries({ queryKey: ["ai-conversations"] });
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-slate-400 hover:text-red-500" />
                </button>
              </div>
            ))}
          </div>
          <Link href="/ai/knowledge" className="m-3 btn-outline text-xs">
            <BookOpen className="h-4 w-4" /> Knowledge base (RAG)
          </Link>
        </aside>

        {/* Center: chat */}
        <section className="card flex min-w-0 flex-col overflow-hidden">
          <header className="flex items-center gap-3 border-b border-royal-100 px-5 py-3">
            <span className="text-2xl">{agent?.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-royal-900">{agent?.name}</p>
              <p className="truncate text-xs text-slate-400">
                {agent?.framework} · {agent?.model} · tools: {agent?.tools.join(", ")}
              </p>
            </div>
            <ModeBadge mode={mode.data} />
            <select className="input w-auto py-1.5 lg:hidden" value={agent?.id} onChange={(e) => { setAgentId(e.target.value); chat.reset(); }}>
              {agents.data?.map((a) => (
                <option key={a.id} value={a.id}>{a.icon} {a.name}</option>
              ))}
            </select>
            <button className="btn-ghost hidden px-2 lg:inline-flex" onClick={() => setShowTrace((s) => !s)} title="Toggle trace panel">
              {showTrace ? <PanelRightClose className="h-5 w-5" /> : <PanelRightOpen className="h-5 w-5" />}
            </button>
          </header>
          <div className="flex-1 overflow-y-auto bg-royal-50/30 p-5">
            <ChatMessages
              messages={chat.messages}
              agentIcon={agent?.icon}
              showTrace={!showTrace}
              empty={
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="animate-float text-6xl">
                    {agent?.icon}
                  </motion.span>
                  <h2 className="mt-4 text-xl font-extrabold text-royal-900">Chat with {agent?.name}</h2>
                  <p className="mt-1 max-w-md text-sm text-slate-500">{agent?.description}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {(SUGGESTIONS[agent?.id ?? ""] ?? ["Hello!", "What can you do?"]).map((s) => (
                      <button key={s} className="chip bg-white py-1.5 text-royal-700 ring-1 ring-royal-100 hover:ring-royal-300" onClick={() => chat.send(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              }
            />
          </div>
          <div className="border-t border-royal-100 p-4">
            <Composer busy={chat.busy} onSend={chat.send} onStop={chat.stop} placeholder={`Message ${agent?.name ?? "agent"}…`} />
          </div>
        </section>

        {/* Right: live trace */}
        {showTrace && (
          <aside className="card hidden flex-col overflow-hidden lg:flex">
            <div className="flex items-center gap-2 border-b border-royal-100 px-4 py-3">
              <Activity className="h-4 w-4 text-peach-500" />
              <p className="font-bold text-royal-900">Agent trace</p>
              {lastAssistant?.status === "streaming" && <span className="ml-auto h-2 w-2 animate-ping rounded-full bg-peach-400" />}
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-3">
              {!lastAssistant ? (
                <p className="p-4 text-center text-xs text-slate-400">Steps, tool calls (with inputs/outputs), retrieval and token usage show up here live.</p>
              ) : (
                <>
                  <ul className="space-y-1.5">
                    {lastAssistant.trace.map((t) => (
                      <TraceRow key={t.id} t={t} />
                    ))}
                  </ul>
                  {lastAssistant.citations.length > 0 && (
                    <div>
                      <p className="label">Sources</p>
                      {lastAssistant.citations.map((c, i) => (
                        <div key={c.id + i} className="mb-1.5 rounded-xl bg-royal-50 p-2 text-xs">
                          <p className="font-semibold text-royal-800">[{i + 1}] {c.title}</p>
                          <p className="text-slate-500">{c.snippet}</p>
                        </div>
                      ))}
                    </div>
                  )}
                  {lastAssistant.usage && (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {[
                        ["Prompt", lastAssistant.usage.promptTokens],
                        ["Completion", lastAssistant.usage.completionTokens],
                        ["Cost", `$${lastAssistant.usage.costUsd ?? 0}`],
                        ["Latency", `${((lastAssistant.usage.latencyMs ?? 0) / 1000).toFixed(2)}s`],
                      ].map(([k, v]) => (
                        <div key={k} className="rounded-xl bg-peach-50 p-2">
                          <p className="text-slate-500">{k}</p>
                          <p className="font-mono font-bold text-royal-900">{v}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

export default function AiPage() {
  return (
    <RequireAuth>
      <Assistant />
    </RequireAuth>
  );
}
