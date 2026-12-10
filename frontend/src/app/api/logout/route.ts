import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { keycloakLogout, tokenStore } from "@/lib/auth";

/** Ends the Keycloak session (back-channel) and drops the server-side tokens. The client then calls signOut(). */
export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const stored = token?.sid ? tokenStore.get(token.sid) : undefined;
  if (token?.sid) tokenStore.delete(token.sid);
  if (stored) await keycloakLogout(stored);
  return Response.json({ ok: true });
}
