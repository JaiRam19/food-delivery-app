/**
 * Contract between this frontend and the future ai-service (Spring AI / LangChain4j).
 * Full description: frontend/docs/AI_SERVICE_CONTRACT.md
 */

export type AgentFramework = "spring-ai" | "langchain4j";

export interface Agent {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji
  framework: AgentFramework;
  model: string;
  temperature: number;
  systemPrompt: string;
  tools: string[]; // tool names
  ragCollections: string[];
  enabled: boolean;
}

export interface ToolInfo {
  name: string;
  description: string;
  service?: string; // which microservice the tool calls
}

export interface Citation {
  id: string;
  title: string;
  source: string;
  snippet: string;
  score?: number;
}

export interface Usage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  costUsd?: number;
  latencyMs?: number;
  model?: string;
}

/** Events streamed by POST /api/ai/chat/stream (Server-Sent Events). */
export type StreamEvent =
  | { event: "meta"; data: { conversationId: string; agentId: string; model?: string } }
  | { event: "token"; data: { text: string } }
  | { event: "step"; data: { id: string; title: string; detail?: string; kind?: "thought" | "plan" | "retrieval" | "handoff" } }
  | { event: "tool_call"; data: { id: string; name: string; input: unknown } }
  | { event: "tool_result"; data: { id: string; name: string; output: unknown; durationMs?: number; error?: string } }
  | { event: "citation"; data: Citation }
  | { event: "usage"; data: Usage }
  | { event: "error"; data: { message: string } }
  | { event: "done"; data: Record<string, never> };

export interface TraceItem {
  id: string;
  type: "step" | "tool";
  title: string;
  detail?: string;
  kind?: string;
  input?: unknown;
  output?: unknown;
  error?: string;
  durationMs?: number;
  startedAt: number;
  status: "running" | "done" | "error";
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  trace: TraceItem[];
  citations: Citation[];
  usage?: Usage;
  status: "streaming" | "done" | "error" | "stopped";
  error?: string;
  agentId?: string;
}

export interface ChatRequest {
  agentId: string;
  conversationId?: string;
  message: string;
  /** context the agent can use for tools (userId, current page, cart, ...) */
  context?: Record<string, unknown>;
}

export interface ConversationSummary {
  id: string;
  title: string;
  agentId: string;
  updatedAt: string;
}

export interface Conversation extends ConversationSummary {
  messages: { role: "user" | "assistant"; content: string; citations?: Citation[] }[];
}

export type DocumentStatus = "UPLOADED" | "PROCESSING" | "INDEXED" | "FAILED";
export interface KnowledgeDocument {
  id: string;
  name: string;
  size: number;
  contentType: string;
  collection: string;
  status: DocumentStatus;
  chunks: number;
  error?: string;
  createdAt: string;
}

export interface UsageReport {
  totals: { requests: number; totalTokens: number; costUsd: number; avgLatencyMs: number };
  byAgent: { agentId: string; requests: number; totalTokens: number; costUsd: number; avgLatencyMs: number }[];
}
