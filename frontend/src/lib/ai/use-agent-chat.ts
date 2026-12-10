"use client";

import { useCallback, useRef, useState } from "react";
import { streamChat } from "./client";
import type { ChatMessage, StreamEvent, TraceItem } from "./types";

const uid = () => Math.random().toString(36).slice(2, 10);

/** Chat state machine for one conversation with one agent, fed by the SSE stream. */
export function useAgentChat(opts: { agentId: string; context?: () => Record<string, unknown> }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const patch = (id: string, fn: (m: ChatMessage) => ChatMessage) => setMessages((ms) => ms.map((m) => (m.id === id ? fn(m) : m)));

  const apply = (id: string, e: StreamEvent) => {
    switch (e.event) {
      case "meta":
        setConversationId(e.data.conversationId);
        break;
      case "token":
        patch(id, (m) => ({ ...m, content: m.content + e.data.text }));
        break;
      case "step":
        patch(id, (m) => ({
          ...m,
          trace: [
            ...m.trace.map((t) => (t.type === "step" && t.status === "running" ? { ...t, status: "done" as const } : t)),
            { id: e.data.id, type: "step", title: e.data.title, detail: e.data.detail, kind: e.data.kind, startedAt: Date.now(), status: "running" } satisfies TraceItem,
          ],
        }));
        break;
      case "tool_call":
        patch(id, (m) => ({
          ...m,
          trace: [...m.trace, { id: e.data.id, type: "tool", title: e.data.name, input: e.data.input, startedAt: Date.now(), status: "running" }],
        }));
        break;
      case "tool_result":
        patch(id, (m) => ({
          ...m,
          trace: m.trace.map((t) =>
            t.id === e.data.id
              ? { ...t, output: e.data.output, error: e.data.error, durationMs: e.data.durationMs ?? Date.now() - t.startedAt, status: e.data.error ? "error" : "done" }
              : t,
          ),
        }));
        break;
      case "citation":
        patch(id, (m) => ({ ...m, citations: [...m.citations, e.data] }));
        break;
      case "usage":
        patch(id, (m) => ({ ...m, usage: e.data }));
        break;
      case "error":
        patch(id, (m) => ({ ...m, status: "error", error: e.data.message }));
        break;
      case "done":
        patch(id, (m) => ({ ...m, status: m.status === "streaming" ? "done" : m.status, trace: m.trace.map((t) => (t.status === "running" ? { ...t, status: "done" } : t)) }));
        break;
    }
  };

  const send = useCallback(
    async (text: string) => {
      if (!text.trim() || busy) return;
      const assistantId = uid();
      setMessages((ms) => [
        ...ms,
        { id: uid(), role: "user", content: text, trace: [], citations: [], status: "done" },
        { id: assistantId, role: "assistant", content: "", trace: [], citations: [], status: "streaming", agentId: opts.agentId },
      ]);
      setBusy(true);
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        await streamChat({ agentId: opts.agentId, conversationId, message: text, context: opts.context?.() }, (e) => apply(assistantId, e), ctrl.signal);
        patch(assistantId, (m) => (m.status === "streaming" ? { ...m, status: "done" } : m));
      } catch (err) {
        if (ctrl.signal.aborted) patch(assistantId, (m) => ({ ...m, status: "stopped" }));
        else patch(assistantId, (m) => ({ ...m, status: "error", error: err instanceof Error ? err.message : String(err) }));
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busy, conversationId, opts.agentId],
  );

  const stop = () => abortRef.current?.abort();
  const reset = (msgs: ChatMessage[] = [], convId?: string) => {
    stop();
    setMessages(msgs);
    setConversationId(convId);
  };

  return { messages, send, stop, busy, conversationId, reset };
}
