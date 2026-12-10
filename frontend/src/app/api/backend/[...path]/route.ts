import type { NextRequest } from "next/server";
import { accessTokenFor, buildUrl, forward, jsonError } from "@/lib/server-proxy";

/**
 * Backend-for-frontend proxy:  /api/backend/api/users/me  ->  GATEWAY_URL/api/users/me
 * Adds the Keycloak access token server-side, so the browser never holds it and no CORS is needed.
 */
async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const token = await accessTokenFor(req);
  if (!token) return jsonError(401, "Not signed in or session expired");

  try {
    return await forward(req, buildUrl(process.env.GATEWAY_URL!, path, req), `Bearer ${token}`);
  } catch (e) {
    return jsonError(502, "API gateway is not reachable. Is it running on " + process.env.GATEWAY_URL + "?", String(e));
  }
}

export { handler as GET, handler as POST, handler as PUT, handler as DELETE, handler as PATCH };
