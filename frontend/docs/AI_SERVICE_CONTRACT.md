# ai-service contract

The frontend already talks to an **ai-service** that you'll build with Spring AI and/or LangChain4j.
Implement these endpoints, register the service in Eureka as **`AI-SERVICE`**, and the UI switches from the
built-in mock to your service automatically (the gateway route `/api/ai/**` → `lb://AI-SERVICE` already exists).

```
Browser ──► Next.js /api/ai/* ──► API Gateway :8080 /api/ai/* ──► AI-SERVICE (Eureka)
                       └── falls back to the built-in mock while AI-SERVICE isn't registered (AI_MODE=auto)
```

- Every request carries `Authorization: Bearer <Keycloak access token>`; validate it like the other services
  (`issuer-uri: http://localhost:9090/realms/jairam1`). Use the token's `sub` / `email` as the conversation owner.
- Forward the same token when your agent's tools call other microservices (e.g. a Feign interceptor), so
  role checks still apply.
- The UI shows **● ai-service live** when your service answers and **◐ mock ai-service** otherwise.

## 1. Streaming chat (the main one)

`POST /api/ai/chat/stream` · `Accept: text/event-stream`

```json
{
  "agentId": "order-tracker",
  "conversationId": "optional, omit for a new conversation",
  "message": "Where is my order?",
  "context": { "userId": 7, "email": "jayram@foodapp.local", "page": "/orders", "cartItems": 2 }
}
```

Respond with **Server-Sent Events**. Each event is `event: <name>\ndata: <json>\n\n`:

| event | data | when |
|---|---|---|
| `meta` | `{ "conversationId", "agentId", "model" }` | first, once |
| `step` | `{ "id", "title", "detail?", "kind?": "thought" \| "plan" \| "retrieval" \| "handoff" }` | reasoning / plan / RAG retrieval / multi-agent handoff |
| `tool_call` | `{ "id", "name", "input": {…} }` | before a tool (function) runs |
| `tool_result` | `{ "id", "name", "output": {…}, "durationMs?", "error?" }` | after it ran (same `id`) |
| `citation` | `{ "id", "title", "source", "snippet", "score?" }` | for each RAG source used |
| `token` | `{ "text": "partial answer" }` | streamed answer chunks |
| `usage` | `{ "promptTokens", "completionTokens", "totalTokens", "costUsd?", "latencyMs?", "model?" }` | near the end |
| `error` | `{ "message" }` | on failure |
| `done` | `{}` | last |

Plain-text `data:` lines with no event name (e.g. a raw Spring AI `Flux<String>`) are also accepted as tokens,
so the simplest first version can just stream text.

**Spring AI sketch**

```java
@PostMapping(value = "/api/ai/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
public Flux<ServerSentEvent<Object>> stream(@RequestBody ChatRequest req, @AuthenticationPrincipal Jwt jwt) {
    String convId = Optional.ofNullable(req.conversationId()).orElse(UUID.randomUUID().toString());
    Flux<ServerSentEvent<Object>> meta = Flux.just(sse("meta", Map.of("conversationId", convId, "agentId", req.agentId())));
    Flux<ServerSentEvent<Object>> tokens = chatClient.prompt()
            .system(agent(req.agentId()).systemPrompt())
            .user(req.message())
            .advisors(a -> a.param(ChatMemory.CONVERSATION_ID, convId))
            .tools(orderTools, productTools)          // emit tool_call / tool_result from inside your tools
            .stream().content()
            .map(t -> sse("token", Map.of("text", t)));
    return Flux.concat(meta, tokens, Flux.just(sse("done", Map.of())));
}
private static ServerSentEvent<Object> sse(String event, Object data) {
    return ServerSentEvent.builder(data).event(event).build();
}
```

With LangChain4j use a `TokenStream` (`onPartialResponse` → `token`, `onToolExecuted` → `tool_result`,
`onCompleteResponse` → `usage` + `done`) and write events to an `SseEmitter`.

## 2. Agents (admin page "AI Agents")

| Method | Path | Body / response |
|---|---|---|
| GET | `/api/ai/agents` | `Agent[]` |
| POST | `/api/ai/agents` | `Agent` without `id` → `Agent` |
| PUT | `/api/ai/agents/{id}` | `Agent` → `Agent` |
| DELETE | `/api/ai/agents/{id}` | — |
| GET | `/api/ai/tools` | `[{ "name", "description", "service" }]` (tools the admin can attach) |

```json
{
  "id": "order-tracker", "name": "Order Tracker", "icon": "🛵", "description": "…",
  "framework": "spring-ai | langchain4j", "model": "claude-sonnet-5-5", "temperature": 0.2,
  "systemPrompt": "…", "tools": ["getMyOrders", "getOrderStatus"], "ragCollections": ["policies"], "enabled": true
}
```

## 3. Conversations (chat memory)

| Method | Path | Response |
|---|---|---|
| GET | `/api/ai/conversations` | `[{ "id", "title", "agentId", "updatedAt" }]` for the current user |
| GET | `/api/ai/conversations/{id}` | `{ …summary, "messages": [{ "role": "user\|assistant", "content", "citations?" }] }` |
| DELETE | `/api/ai/conversations/{id}` | — |

## 4. Knowledge base / RAG (page "Knowledge base")

| Method | Path | Body / response |
|---|---|---|
| POST | `/api/ai/documents` | `multipart/form-data`: `file`, `collection` → `KnowledgeDocument` |
| GET | `/api/ai/documents` | `KnowledgeDocument[]` (the UI polls while any is `UPLOADED`/`PROCESSING`) |
| DELETE | `/api/ai/documents/{id}` | — |

```json
{ "id": "…", "name": "refund-policy.pdf", "size": 48213, "contentType": "application/pdf", "collection": "policies",
  "status": "UPLOADED | PROCESSING | INDEXED | FAILED", "chunks": 42, "error": null, "createdAt": "2026-12-09T10:00:00Z" }
```

Suggested pipeline: store file → publish `document-uploaded` on Kafka → ingestion worker
(Spring AI `TikaDocumentReader` → `TokenTextSplitter` → `VectorStore` on pgvector) → set status `INDEXED`.

## 5. Usage (admin stats)

`GET /api/ai/usage`

```json
{ "totals": { "requests": 12, "totalTokens": 9400, "costUsd": 0.041, "avgLatencyMs": 1830 },
  "byAgent": [{ "agentId": "order-tracker", "requests": 5, "totalTokens": 3100, "costUsd": 0.012, "avgLatencyMs": 1200 }] }
```

## Tools the mock already demonstrates

The mock's tools call your real services through the gateway, so you can copy the idea:

| Tool | Calls |
|---|---|
| `searchProducts(category)` | `GET /api/products/all-products/category/{category}` |
| `getProduct(id)` | `GET /api/products/{id}` |
| `getMyOrders(userId)` | `GET /api/orders/all/{userId}` |
| `getOrderStatus(orderId)` | `GET /api/orders/get/{orderId}` |
| `getMyAddresses(userId)` | `GET /api/address/get/all/{userId}` |
| `topProducts(category)` | `GET /api/analytics/top-product/{category}` |
| `searchKnowledgeBase(query)` | your vector store |
