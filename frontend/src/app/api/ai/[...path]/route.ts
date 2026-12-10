import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { accessTokenFor, buildUrl, jsonError, passThrough } from "@/lib/server-proxy";
import { mock, mockChatStream } from "@/lib/ai/mock";

/**
 * /api/ai/*  ->  GATEWAY_URL/api/ai/*  (AI-SERVICE registered in Eureka)
 * AI_MODE=auto falls back to the built-in mock while the real ai-service is not running.
 * The response header "x-ai-mode: live|mock" tells the UI which one answered.
 */
async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const token = await accessTokenFor(req);
  if (!token) return jsonError(401, "Not signed in");
  const mode = process.env.AI_MODE ?? "auto";

  // buffer the body so we can replay it against the mock if the gateway has no AI-SERVICE
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer();

  if (mode !== "mock") {
    try {
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      for (const h of ["content-type", "accept"]) {
        const v = req.headers.get(h);
        if (v) headers[h] = v;
      }
      const upstream = await fetch(buildUrl(`${process.env.GATEWAY_URL}/api/ai`, path, req), {
        method: req.method,
        headers,
        body,
        cache: "no-store",
      });
      // 503 = gateway route exists but no AI-SERVICE instance in Eureka; 404 = route missing
      const serviceMissing = upstream.status === 503 || (upstream.status === 404 && mode === "auto");
      if (!(mode === "auto" && serviceMissing)) return passThrough(upstream, { "x-ai-mode": "live" });
    } catch (e) {
      if (mode === "gateway") return jsonError(502, "ai-service unreachable through the gateway", String(e));
    }
  }
  return mockHandler(req, path, token, body);
}

async function mockHandler(req: NextRequest, path: string[], token: string, body?: ArrayBuffer) {
  const owner = ((await getToken({ req, secret: process.env.NEXTAUTH_SECRET }))?.sub as string) ?? "anon";
  const h = { "x-ai-mode": "mock" };
  const json = (data: unknown, status = 200) => Response.json(data ?? null, { status, headers: h });
  const parse = () => JSON.parse(new TextDecoder().decode(body));
  const [resource, rid] = path;
  const m = req.method;

  if (m === "HEAD") return new Response(null, { headers: h });

  switch (resource) {
    case "agents":
      if (m === "GET") return json(mock.agents());
      if (m === "POST") return json(mock.createAgent(parse()), 201);
      if (m === "PUT" && rid) return json(mock.updateAgent(rid, parse()));
      if (m === "DELETE" && rid) return json(mock.deleteAgent(rid));
      break;
    case "tools":
      return json(mock.tools());
    case "conversations":
      if (m === "GET" && rid) return json(mock.conversation(owner, rid) ?? { message: "Not found" }, mock.conversation(owner, rid) ? 200 : 404);
      if (m === "GET") return json(mock.conversations(owner));
      if (m === "DELETE" && rid) return json(mock.deleteConversation(owner, rid));
      break;
    case "documents":
      if (m === "GET") return json(mock.documents());
      if (m === "POST") {
        const form = await new Request("http://x", { method: "POST", body, headers: { "content-type": req.headers.get("content-type") ?? "" } }).formData();
        const file = form.get("file");
        if (!(file instanceof File)) return json({ message: "file is required" }, 400);
        return json(mock.addDocument(file, String(form.get("collection") ?? "default")), 201);
      }
      if (m === "DELETE" && rid) return json(mock.deleteDocument(rid));
      break;
    case "usage":
      return json(mock.usage());
    case "chat":
      if (rid === "stream" && m === "POST") {
        const { agentId, conversationId, message, context } = parse();
        return new Response(mockChatStream({ owner, token, agentId, conversationId, message, context }), {
          headers: { ...h, "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
        });
      }
      break;
  }
  return json({ message: `Mock ai-service: ${m} /api/ai/${path.join("/")} is not part of the contract` }, 404);
}

export { handler as GET, handler as POST, handler as PUT, handler as DELETE, handler as HEAD };
