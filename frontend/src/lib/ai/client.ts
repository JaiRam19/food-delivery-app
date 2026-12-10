"use client";

import { request } from "../api";
import type { Agent, ChatRequest, Conversation, ConversationSummary, KnowledgeDocument, StreamEvent, ToolInfo, UsageReport } from "./types";

/** All AI calls go to /api/ai/* (Next route) -> gateway /api/ai/* (AI-SERVICE) or the built-in mock. */
const ai = <T>(path: string, opts?: Parameters<typeof request>[2]) => request<T>("/api/ai", path, opts);

export const aiApi = {
  agents: () => ai<Agent[]>("/agents"),
  createAgent: (a: Omit<Agent, "id">) => ai<Agent>("/agents", { method: "POST", json: a }),
  updateAgent: (a: Agent) => ai<Agent>(`/agents/${a.id}`, { method: "PUT", json: a }),
  deleteAgent: (id: string) => ai<void>(`/agents/${id}`, { method: "DELETE" }),
  tools: () => ai<ToolInfo[]>("/tools"),
  conversations: () => ai<ConversationSummary[]>("/conversations"),
  conversation: (id: string) => ai<Conversation>(`/conversations/${id}`),
  deleteConversation: (id: string) => ai<void>(`/conversations/${id}`, { method: "DELETE" }),
  documents: () => ai<KnowledgeDocument[]>("/documents"),
  uploadDocument: (file: File, collection: string) => {
    const form = new FormData();
    form.append("file", file);
    form.append("collection", collection);
    return ai<KnowledgeDocument>("/documents", { method: "POST", body: form });
  },
  deleteDocument: (id: string) => ai<void>(`/documents/${id}`, { method: "DELETE" }),
  usage: () => ai<UsageReport>("/usage"),
  /** Tells whether the real ai-service answered ("live") or the built-in mock did. */
  mode: async () => {
    const res = await fetch("/api/ai/agents", { method: "HEAD" }).catch(() => null);
    return (res?.headers.get("x-ai-mode") as "live" | "mock" | null) ?? "mock";
  },
};

/**
 * POST /api/ai/chat/stream and parse the SSE stream ("event: x\ndata: {json}\n\n").
 * EventSource can't POST, so we read the fetch body stream ourselves.
 */
export async function streamChat(req: ChatRequest, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const res = await fetch("/api/ai/chat/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(req),
    signal,
  });
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => "");
    let message = text || `AI service error (${res.status})`;
    try {
      message = JSON.parse(text).message ?? message;
    } catch {}
    throw new Error(message);
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let sep: number;
    // events are separated by a blank line
    while ((sep = buffer.search(/\r?\n\r?\n/)) !== -1) {
      const raw = buffer.slice(0, sep);
      buffer = buffer.slice(buffer[sep] === "\r" ? sep + 4 : sep + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of raw.split(/\r?\n/)) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      }
      if (!data.length) continue;
      const payload = data.join("\n");
      let parsed: unknown;
      try {
        parsed = JSON.parse(payload);
      } catch {
        // plain-text data (e.g. Spring AI Flux<String> streaming) -> treat as a token
        parsed = { text: payload };
        if (event === "message") event = "token";
      }
      if (event === "message") event = "token";
      onEvent({ event, data: parsed } as StreamEvent);
    }
  }
}
