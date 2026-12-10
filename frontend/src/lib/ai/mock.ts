/**
 * Built-in mock of the ai-service contract (server-side only).
 * Used while the real Spring AI / LangChain4j ai-service doesn't exist (AI_MODE=auto|mock).
 * Its "tools" call the REAL microservices through the gateway with the user's token.
 */
import { CATEGORIES } from "../categories";
import type { Agent, Conversation, KnowledgeDocument, StreamEvent, ToolInfo, UsageReport } from "./types";

type Store = {
  agents: Agent[];
  conversations: Map<string, Conversation & { owner: string }>;
  documents: (KnowledgeDocument & { readyAt: number })[];
  usage: { agentId: string; tokens: number; cost: number; latency: number }[];
};

const g = globalThis as unknown as { __aiMock?: Store };
const id = () => Math.random().toString(36).slice(2, 10);

export const TOOLS: ToolInfo[] = [
  { name: "searchProducts", description: "Find products in a category", service: "product-service" },
  { name: "getProduct", description: "Get product details by id", service: "product-service" },
  { name: "getMyOrders", description: "List the current user's orders", service: "order-service" },
  { name: "getOrderStatus", description: "Get status of one order", service: "order-service" },
  { name: "getMyAddresses", description: "List saved delivery addresses", service: "address-service" },
  { name: "searchKnowledgeBase", description: "Vector search over uploaded documents (RAG)", service: "ai-service / pgvector" },
  { name: "topProducts", description: "Best-selling product in a category", service: "analytics-service" },
];

function store(): Store {
  if (!g.__aiMock) {
    g.__aiMock = {
      agents: [
        { id: "food-concierge", name: "Food Concierge", icon: "🍱", framework: "spring-ai", model: "claude-sonnet-5-5", temperature: 0.7, enabled: true,
          description: "Recommends products and builds a cart for you.", systemPrompt: "You are a friendly food concierge for CodeWave Eats. Recommend products using the searchProducts tool.",
          tools: ["searchProducts", "getProduct", "topProducts"], ragCollections: [] },
        { id: "order-tracker", name: "Order Tracker", icon: "🛵", framework: "langchain4j", model: "claude-haiku-5-5", temperature: 0.2, enabled: true,
          description: "Answers 'where is my order?' using order-service.", systemPrompt: "You track orders. Always call getMyOrders or getOrderStatus before answering.",
          tools: ["getMyOrders", "getOrderStatus", "getMyAddresses"], ragCollections: [] },
        { id: "support-agent", name: "Support Agent", icon: "🎧", framework: "langchain4j", model: "claude-sonnet-5-5", temperature: 0.3, enabled: true,
          description: "Policies, refunds and FAQs from the knowledge base (RAG).", systemPrompt: "Answer only from the knowledge base and cite sources.",
          tools: ["searchKnowledgeBase", "getMyOrders"], ragCollections: ["policies"] },
        { id: "nutrition-coach", name: "Nutrition Coach", icon: "🥗", framework: "spring-ai", model: "claude-opus-5-5", temperature: 0.5, enabled: true,
          description: "Plans healthy meals from the menu.", systemPrompt: "You are a nutrition coach. Use searchProducts and searchKnowledgeBase.",
          tools: ["searchProducts", "searchKnowledgeBase"], ragCollections: ["nutrition"] },
      ],
      conversations: new Map(),
      documents: [],
      usage: [],
    };
  }
  return g.__aiMock;
}

// ---------------- CRUD ----------------
export const mock = {
  agents: () => store().agents,
  createAgent: (a: Omit<Agent, "id">) => {
    const agent = { ...a, id: a.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + id().slice(0, 4) };
    store().agents.push(agent);
    return agent;
  },
  updateAgent: (agentId: string, a: Agent) => {
    const s = store();
    s.agents = s.agents.map((x) => (x.id === agentId ? { ...a, id: agentId } : x));
    return s.agents.find((x) => x.id === agentId);
  },
  deleteAgent: (agentId: string) => {
    const s = store();
    s.agents = s.agents.filter((x) => x.id !== agentId);
  },
  tools: () => TOOLS,
  conversations: (owner: string) =>
    [...store().conversations.values()]
      .filter((c) => c.owner === owner)
      .map(({ id, title, agentId, updatedAt }) => ({ id, title, agentId, updatedAt }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  conversation: (owner: string, convId: string) => {
    const c = store().conversations.get(convId);
    return c && c.owner === owner ? c : undefined;
  },
  deleteConversation: (owner: string, convId: string) => {
    const c = store().conversations.get(convId);
    if (c?.owner === owner) store().conversations.delete(convId);
  },
  documents: () =>
    store().documents.map((d) => {
      // simulate the ingestion pipeline: UPLOADED -> PROCESSING -> INDEXED
      const left = d.readyAt - Date.now();
      const status = d.status === "FAILED" ? "FAILED" : left <= 0 ? "INDEXED" : left < 4000 ? "PROCESSING" : "UPLOADED";
      const { readyAt: _readyAt, ...rest } = d;
      return { ...rest, status, chunks: status === "INDEXED" ? Math.max(1, Math.round(d.size / 800)) : 0 } as KnowledgeDocument;
    }),
  addDocument: (file: File, collection: string) => {
    const ok = /\.(pdf|txt|md|docx|csv|json|html)$/i.test(file.name);
    const doc = {
      id: id(), name: file.name, size: file.size, contentType: file.type || "application/octet-stream", collection: collection || "default",
      status: (ok ? "UPLOADED" : "FAILED") as KnowledgeDocument["status"], chunks: 0, error: ok ? undefined : "Unsupported file type",
      createdAt: new Date().toISOString(), readyAt: Date.now() + 6000 + Math.min(file.size / 50, 8000),
    };
    store().documents.unshift(doc);
    return doc;
  },
  deleteDocument: (docId: string) => {
    const s = store();
    s.documents = s.documents.filter((d) => d.id !== docId);
  },
  usage: (): UsageReport => {
    const u = store().usage;
    const byAgent = store().agents.map((a) => {
      const rows = u.filter((x) => x.agentId === a.id);
      return {
        agentId: a.id, requests: rows.length, totalTokens: rows.reduce((n, r) => n + r.tokens, 0),
        costUsd: +rows.reduce((n, r) => n + r.cost, 0).toFixed(4), avgLatencyMs: rows.length ? Math.round(rows.reduce((n, r) => n + r.latency, 0) / rows.length) : 0,
      };
    });
    return {
      totals: {
        requests: u.length, totalTokens: u.reduce((n, r) => n + r.tokens, 0), costUsd: +u.reduce((n, r) => n + r.cost, 0).toFixed(4),
        avgLatencyMs: u.length ? Math.round(u.reduce((n, r) => n + r.latency, 0) / u.length) : 0,
      },
      byAgent,
    };
  },
};

// ---------------- streaming chat ----------------
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callGateway(path: string, token?: string) {
  const res = await fetch(`${process.env.GATEWAY_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {}, cache: "no-store" });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} from ${path}`);
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

type Emit = (e: StreamEvent) => void;

async function streamText(emit: Emit, text: string) {
  for (const word of text.split(/(\s+)/)) {
    emit({ event: "token", data: { text: word } });
    await sleep(18 + Math.random() * 30);
  }
}

async function runTool(emit: Emit, name: string, input: unknown, fn: () => Promise<unknown>) {
  const callId = id();
  emit({ event: "tool_call", data: { id: callId, name, input } });
  const t0 = Date.now();
  try {
    const output = await fn();
    emit({ event: "tool_result", data: { id: callId, name, output, durationMs: Date.now() - t0 } });
    return output;
  } catch (e) {
    emit({ event: "tool_result", data: { id: callId, name, output: null, error: String(e), durationMs: Date.now() - t0 } });
    return null;
  }
}

export function mockChatStream(opts: { owner: string; token?: string; agentId: string; conversationId?: string; message: string; context?: Record<string, unknown> }) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    async start(controller) {
      const emit: Emit = (e) => controller.enqueue(encoder.encode(`event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`));
      const started = Date.now();
      const s = store();
      const agent = s.agents.find((a) => a.id === opts.agentId) ?? s.agents[0];
      const convId = opts.conversationId ?? id();
      const msg = opts.message.toLowerCase();
      const userId = opts.context?.userId as number | undefined;
      let answer = "";

      emit({ event: "meta", data: { conversationId: convId, agentId: agent.id, model: agent.model } });
      emit({ event: "step", data: { id: id(), kind: "thought", title: "Understanding the request", detail: `Agent "${agent.name}" (${agent.framework}) with tools: ${agent.tools.join(", ")}` } });
      await sleep(500);

      const category = CATEGORIES.find((c) => msg.includes(c.name.toLowerCase()) || msg.includes(c.name.toLowerCase().replace(/s$/, "")));
      const orderId = msg.match(/#?(\d{1,7})/)?.[1];

      if (agent.tools.includes("getOrderStatus") && orderId && /order|status|where/.test(msg)) {
        emit({ event: "step", data: { id: id(), kind: "plan", title: `Look up order #${orderId}` } });
        const o = (await runTool(emit, "getOrderStatus", { orderId: Number(orderId) }, () => callGateway(`/api/orders/get/${orderId}`, opts.token))) as { status?: string; grandTotal?: number } | null;
        answer = o ? `Order **#${orderId}** is **${o.status}** (total ₹${o.grandTotal}). Open *My Orders* to watch the rider live. 🛵` : `I couldn't find order #${orderId}.`;
      } else if (agent.tools.includes("getMyOrders") && /order|deliver|track|where/.test(msg)) {
        emit({ event: "step", data: { id: id(), kind: "plan", title: "Fetch the user's recent orders" } });
        const orders = (await runTool(emit, "getMyOrders", { userId }, () => (userId ? callGateway(`/api/orders/all/${userId}`, opts.token) : Promise.reject("no userId in context")))) as { orderId: number; status: string; grandTotal: number }[] | null;
        if (orders?.length) {
          const recent = [...orders].sort((a, b) => b.orderId - a.orderId).slice(0, 3);
          answer = `Here are your latest orders:\n\n${recent.map((o) => `- **#${o.orderId}**: ${o.status} · ₹${o.grandTotal}`).join("\n")}\n\nAsk me about a specific one, e.g. *"status of order #${recent[0].orderId}"*.`;
        } else answer = "You don't have any orders yet. Want a recommendation? 🍿";
      } else if (agent.tools.includes("searchProducts") && (category || /recommend|suggest|hungry|snack|drink|buy/.test(msg))) {
        const cat = category?.name ?? (/drink|thirst|coffee|juice/.test(msg) ? "Beverages" : "Snacks");
        emit({ event: "step", data: { id: id(), kind: "plan", title: `Search the ${cat} category` } });
        const products = (await runTool(emit, "searchProducts", { category: cat }, () => callGateway(`/api/products/all-products/category/${encodeURIComponent(cat)}`, opts.token))) as { productName: string; price: number; stock: number }[] | null;
        if (agent.tools.includes("topProducts")) await runTool(emit, "topProducts", { category: cat }, () => callGateway(`/api/analytics/top-product/${encodeURIComponent(cat)}`, opts.token));
        const picks = (products ?? []).filter((p) => p.stock > 0).slice(0, 4);
        answer = picks.length
          ? `Here are my **${cat}** picks for you:\n\n${picks.map((p) => `- **${p.productName}**: ₹${p.price}`).join("\n")}\n\nAdd them from the *Menu* page. Want something healthier or cheaper?`
          : `I couldn't find anything in ${cat} right now.`;
      } else if (agent.tools.includes("searchKnowledgeBase")) {
        emit({ event: "step", data: { id: id(), kind: "retrieval", title: "Retrieve relevant chunks (RAG)", detail: `collections: ${agent.ragCollections.join(", ") || "default"}` } });
        const docs = mock.documents().filter((d) => d.status === "INDEXED");
        await runTool(emit, "searchKnowledgeBase", { query: opts.message, topK: 3 }, async () => {
          await sleep(400);
          return { matches: docs.slice(0, 3).map((d) => ({ doc: d.name, score: 0.82 })) };
        });
        if (docs.length) {
          docs.slice(0, 2).forEach((d, i) =>
            emit({ event: "citation", data: { id: d.id, title: d.name, source: `${d.collection}/${d.name}`, snippet: "…relevant passage from the uploaded document (the mock doesn't read file contents)…", score: 0.82 - i * 0.07 } }),
          );
          answer = `Based on your knowledge base I found **${docs.length}** relevant document(s). The real ai-service would answer from those chunks with an LLM; this mock only shows the citation flow. [1]`;
        } else answer = "Your knowledge base is empty. Upload policies or menus on the **Knowledge** page and I'll answer from them with citations. 📚";
      } else {
        answer = `Hi! I'm **${agent.name}** ${agent.icon}. ${agent.description}\n\nTry asking:\n- *"Recommend some snacks"*\n- *"Where is my order?"*\n- *"What's the refund policy?"*`;
      }

      emit({ event: "step", data: { id: id(), kind: "thought", title: "Writing the answer" } });
      await streamText(emit, answer);

      const promptTokens = 180 + opts.message.length / 3;
      const completionTokens = answer.length / 4;
      const usage = {
        promptTokens: Math.round(promptTokens), completionTokens: Math.round(completionTokens), totalTokens: Math.round(promptTokens + completionTokens),
        costUsd: +((promptTokens * 3 + completionTokens * 15) / 1e6).toFixed(5), latencyMs: Date.now() - started, model: agent.model,
      };
      emit({ event: "usage", data: usage });
      s.usage.push({ agentId: agent.id, tokens: usage.totalTokens, cost: usage.costUsd, latency: usage.latencyMs });

      const now = new Date().toISOString();
      const conv = s.conversations.get(convId) ?? { id: convId, owner: opts.owner, agentId: agent.id, title: opts.message.slice(0, 48), updatedAt: now, messages: [] };
      conv.messages.push({ role: "user", content: opts.message }, { role: "assistant", content: answer });
      conv.updatedAt = now;
      s.conversations.set(convId, conv);

      emit({ event: "done", data: {} });
      controller.close();
    },
  });
}
