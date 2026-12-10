import type { NextRequest } from "next/server";
import { buildUrl, forward, jsonError } from "@/lib/server-proxy";

/**
 * Auth-service lab proxy:  /api/auth-service/api/auth/login  ->  AUTH_SERVICE_URL/api/auth/login
 * auth-service issues its OWN JWTs, which the gateway (Keycloak) rejects, so this calls it directly.
 * The browser sends the auth-service token in "x-auth-service-token"; we forward it as Authorization.
 */
async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const labToken = req.headers.get("x-auth-service-token");
  try {
    return await forward(req, buildUrl(process.env.AUTH_SERVICE_URL!, path, req), labToken ? `Bearer ${labToken}` : undefined);
  } catch (e) {
    return jsonError(502, "auth-service is not reachable on " + process.env.AUTH_SERVICE_URL, String(e));
  }
}

export { handler as GET, handler as POST, handler as PUT, handler as DELETE };
