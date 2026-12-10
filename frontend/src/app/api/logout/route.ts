import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { tokenStore } from "@/lib/auth";

/** Drops the server-side tokens and returns the Keycloak end-session URL (ends the SSO session too). */
export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  const stored = token?.sid ? tokenStore.get(token.sid) : undefined;
  if (token?.sid) tokenStore.delete(token.sid);
  const params = new URLSearchParams({
    client_id: process.env.KEYCLOAK_CLIENT_ID!,
    post_logout_redirect_uri: `${process.env.NEXTAUTH_URL}/`,
  });
  if (stored?.idToken) params.set("id_token_hint", stored.idToken);
  return Response.json({ url: `${process.env.KEYCLOAK_ISSUER}/protocol/openid-connect/logout?${params}` });
}
