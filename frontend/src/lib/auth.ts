import { randomUUID } from "crypto";
import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import KeycloakProvider from "next-auth/providers/keycloak";

const issuer = process.env.KEYCLOAK_ISSUER!;
const clientId = process.env.KEYCLOAK_CLIENT_ID!;
const clientSecret = process.env.KEYCLOAK_CLIENT_SECRET!;

/** Decode the payload of a JWT without verifying it (the gateway/services verify it). */
export function decodeJwt<T = Record<string, unknown>>(token: string): T {
  const payload = token.split(".")[1];
  return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as T;
}

function rolesFrom(accessToken: string): string[] {
  try {
    const claims = decodeJwt<{ realm_access?: { roles?: string[] } }>(accessToken);
    return claims.realm_access?.roles ?? [];
  } catch {
    return [];
  }
}

/**
 * Server-side token store (backend-for-frontend pattern).
 * The Keycloak tokens (~5KB) stay on the server; the browser cookie only carries a session id.
 * Browsers send localhost cookies to EVERY port, so a big cookie broke Kafka UI, Zipkin, Eureka… (HTTP 431).
 * In-memory: restarting the Next.js server signs everyone out (fine for local dev; use Redis in production).
 */
export interface StoredTokens {
  accessToken: string;
  refreshToken?: string;
  idToken?: string;
  expiresAt: number;
}
const g = globalThis as unknown as { __tokenStore?: Map<string, StoredTokens> };
export const tokenStore = (g.__tokenStore ??= new Map<string, StoredTokens>());

/** Uses the Keycloak refresh token to get a new access token (and updates the store). */
export async function refreshTokens(sid: string, current: StoredTokens): Promise<StoredTokens | null> {
  try {
    const res = await fetch(`${issuer}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: current.refreshToken ?? "",
      }),
      cache: "no-store",
    });
    const data = await res.json();
    if (!res.ok) throw data;
    const next: StoredTokens = {
      accessToken: data.access_token,
      refreshToken: data.refresh_token ?? current.refreshToken,
      idToken: data.id_token ?? current.idToken,
      expiresAt: Date.now() + data.expires_in * 1000,
    };
    tokenStore.set(sid, next);
    return next;
  } catch {
    tokenStore.delete(sid);
    return null;
  }
}

/** Valid tokens for a session id, refreshing when they're about to expire. */
export async function tokensFor(sid?: string): Promise<StoredTokens | null> {
  if (!sid) return null;
  const t = tokenStore.get(sid);
  if (!t) return null;
  if (Date.now() < t.expiresAt - 30_000) return t;
  return refreshTokens(sid, t);
}

/** Only the roles the UI needs go into the cookie (the DATA_ROLE_* list is long and only used by services). */
const uiRoles = (roles: string[]) => roles.filter((r) => !r.startsWith("DATA_ROLE_") && !r.startsWith("default-roles"));

export const authOptions: NextAuthOptions = {
  providers: [KeycloakProvider({ clientId, clientSecret, issuer })],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    async jwt({ token, account }): Promise<JWT> {
      if (account?.access_token) {
        const sid = randomUUID();
        tokenStore.set(sid, {
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          idToken: account.id_token,
          expiresAt: (account.expires_at ?? 0) * 1000,
        });
        return { sub: token.sub, name: token.name, email: token.email, sid, roles: uiRoles(rolesFrom(account.access_token)) };
      }
      const tokens = await tokensFor(token.sid);
      if (!tokens) return { ...token, error: "SessionExpired" };
      return { ...token, roles: uiRoles(rolesFrom(tokens.accessToken)), error: undefined };
    },
    async session({ session, token }) {
      // never expose the raw access token to the browser; API calls go through /api/backend
      session.roles = token.roles ?? [];
      session.error = token.error;
      if (session.user) session.user.username = (token.name as string) ?? undefined;
      return session;
    },
  },
};
