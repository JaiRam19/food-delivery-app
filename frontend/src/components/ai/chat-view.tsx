"use client";

import ReactMarkdown from "react-markdown";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, BookOpen, Brain, CheckCircle2, ChevronDown, Loader2, Send, Square, Wrench, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/format";
import type { ChatMessage, TraceItem } from "@/lib/ai/types";

export function TypingDots() {
  return (
    <span className="inline-flex gap-1">
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-royal-400" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.12 }} />
      ))}
    </span>
  );
}

function pretty(v: unknown) {
  if (v === undefined) return "";
  const s = typeof v === "string" ? v : JSON.stringify(v, null, 2);
  return s.length > 1200 ? s.slice(0, 1200) + "\n…" : s;
}

export function TraceRow({ t }: { t: TraceItem }) {
  const [open, setOpen] = useState(false);
  const Icon = t.type === "tool" ? Wrench : t.kind === "retrieval" ? BookOpen : Brain;
  return (
    <motion.li layout initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="rounded-xl border border-royal-100 bg-white">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs">
        <Icon className={cn("h-3.5 w-3.5 shrink-0", t.type === "tool" ? "text-peach-500" : "text-royal-500")} />
        <span className="flex-1 truncate font-semibold text-royal-900">
          {t.type === "tool" ? <code className="font-mono">{t.title}()</code> : t.title}
        </span>
        {t.durationMs !== undefined && <span className="font-mono text-[10px] text-slate-400">{t.durationMs}ms</span>}
        {t.status === "running" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-royal-400" />
        ) : t.status === "error" ? (
          <XCircle className="h-3.5 w-3.5 text-red-500" />
        ) : (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
        )}
        {(t.input !== undefined || t.output !== undefined || t.detail) && <ChevronDown className={cn("h-3.5 w-3.5 text-slate-400 transition", open && "rotate-180")} />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="space-y-2 border-t border-royal-50 px-3 py-2 text-[11px]">
              {t.detail && <p className="text-slate-500">{t.detail}</p>}
              {t.input !== undefined && (
                <div>
                  <p className="font-semibold text-slate-400 uppercase">input</p>
                  <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-royal-50 p-2 font-mono text-royal-900">{pretty(t.input)}</pre>
                </div>
              )}
              {(t.output !== undefined || t.error) && (
                <div>
                  <p className="font-semibold text-slate-400 uppercase">{t.error ? "error" : "output"}</p>
                  <pre className={cn("mt-1 max-h-48 overflow-auto rounded-lg p-2 font-mono", t.error ? "bg-red-50 text-red-700" : "bg-peach-50 text-slate-800")}>{t.error ?? pretty(t.output)}</pre>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

function Bubble({ m, showTrace, agentIcon }: { m: ChatMessage; showTrace: boolean; agentIcon?: string }) {
  if (m.role === "user")
    return (
      <motion.div initial={{ opacity: 0, y: 8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-royal-500 px-4 py-2.5 text-sm text-white shadow-md shadow-royal-500/20">{m.content}</div>
      </motion.div>
    );
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-peach-100 text-base">{agentIcon ?? "🤖"}</div>
      <div className="min-w-0 max-w-[85%] flex-1 space-y-2">
        {showTrace && m.trace.length > 0 && (
          <ul className="space-y-1.5">
            {m.trace.map((t) => (
              <TraceRow key={t.id} t={t} />
            ))}
          </ul>
        )}
        <div className="rounded-2xl rounded-tl-md bg-white px-4 py-3 text-sm text-slate-700 ring-1 ring-royal-100">
          {m.content ? (
            <div className="prose-chat">
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
          ) : m.status === "streaming" ? (
            <TypingDots />
          ) : null}
          {m.status === "streaming" && m.content && <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-royal-400 align-middle" />}
          {m.status === "stopped" && <p className="mt-1 text-xs text-slate-400">⏹ stopped</p>}
          {m.status === "error" && (
            <p className="mt-1 flex items-center gap-1 text-xs text-red-600">
              <AlertCircle className="h-3.5 w-3.5" /> {m.error}
            </p>
          )}
        </div>
        {m.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {m.citations.map((c, i) => (
              <span key={c.id + i} title={c.snippet} className="chip cursor-help bg-royal-50 text-royal-700 ring-1 ring-royal-100">
                <BookOpen className="h-3 w-3" /> [{i + 1}] {c.title}
                {c.score !== undefined && <span className="text-royal-400">{c.score.toFixed(2)}</span>}
              </span>
            ))}
          </div>
        )}
        {m.usage && (
          <p className="font-mono text-[10px] text-slate-400">
            {m.usage.model} · {m.usage.totalTokens} tokens{m.usage.costUsd !== undefined && ` · $${m.usage.costUsd}`}
            {m.usage.latencyMs !== undefined && ` · ${(m.usage.latencyMs / 1000).toFixed(1)}s`}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export function ChatMessages({ messages, showTrace = true, agentIcon, empty }: { messages: ChatMessage[]; showTrace?: boolean; agentIcon?: string; empty?: React.ReactNode }) {
  const end = useRef<HTMLDivElement>(null);
  const last = messages.at(-1);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, last?.content, last?.trace.length]);
  if (!messages.length) return <>{empty}</>;
  return (
    <div className="space-y-4">
      {messages.map((m) => (
        <Bubble key={m.id} m={m} showTrace={showTrace} agentIcon={agentIcon} />
      ))}
      <div ref={end} />
    </div>
  );
}

export function Composer({ onSend, onStop, busy, placeholder = "Ask anything…", compact }: { onSend: (t: string) => void; onStop: () => void; busy: boolean; placeholder?: string; compact?: boolean }) {
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };
  return (
    <div className={cn("flex items-end gap-2 rounded-2xl bg-white p-2 ring-1 ring-royal-100 focus-within:ring-2 focus-within:ring-royal-300", compact && "rounded-xl")}>
      <textarea
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
        placeholder={placeholder}
        className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none"
      />
      {busy ? (
        <button onClick={onStop} className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-50 text-royal-700 hover:bg-royal-100" aria-label="Stop">
          <Square className="h-4 w-4 fill-current" />
        </button>
      ) : (
        <motion.button whileTap={{ scale: 0.9 }} onClick={submit} disabled={!text.trim()} className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-500 text-white shadow-md shadow-royal-500/30 disabled:opacity-40" aria-label="Send">
          <Send className="h-4 w-4" />
        </motion.button>
      )}
    </div>
  );
}

export function ModeBadge({ mode }: { mode?: "live" | "mock" }) {
  if (!mode) return null;
  return mode === "live" ? (
    <span className="chip bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">● ai-service live</span>
  ) : (
    <span className="chip bg-peach-50 text-peach-600 ring-1 ring-peach-200" title="AI-SERVICE isn't registered in Eureka yet, so the built-in mock answers. Its tools still call your real microservices.">
      ◐ mock ai-service
    </span>
  );
}
