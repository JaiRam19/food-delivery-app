import { randomUUID } from "crypto";
import type { NextAuthOptions } from "next-auth";
import type { JWT } from "next-auth/jwt";
import CredentialsProvider from "next-auth/providers/credentials";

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

const tokenUrl = () => `${issuer}/protocol/openid-connect/token`;

/**
 * Checks email/username + password with Keycloak (OAuth2 "password" grant, done server-side with the
 * confidential client, so the browser never sees a client secret or a Keycloak token).
 * Keycloak stays the identity provider - users, passwords, roles and token signing are all still Keycloak's;
 * only the login *screen* is ours.
 */
export async function passwordLogin(identifier: string, password: string): Promise<StoredTokens> {
  const res = await fetch(tokenUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "password", client_id: clientId, client_secret: clientSecret, username: identifier, password, scope: "openid email profile" }),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Keycloak answers 401 invalid_grant for a wrong password / unknown user, 400 for a disabled account
    const desc = String(data.error_description ?? "");
    if (/disabled/i.test(desc)) throw new Error("This account is disabled.");
    if (/not fully set up/i.test(desc)) throw new Error("This account isn't fully set up yet.");
    if (res.status === 401 || data.error === "invalid_grant") throw new Error("Incorrect email/username or password.");
    throw new Error("Login service is unavailable. Is Keycloak running?");
  }
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    idToken: data.id_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
}

/** Ends the Keycloak session for these tokens (back-channel, no redirect to a Keycloak page). */
export async function keycloakLogout(tokens: StoredTokens) {
  if (!tokens.refreshToken) return;
  await fetch(`${issuer}/protocol/openid-connect/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: tokens.refreshToken }),
    cache: "no-store",
  }).catch(() => undefined);
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email & password",
      credentials: { identifier: { label: "Email or username", type: "text" }, password: { label: "Password", type: "password" } },
      async authorize(credentials) {
        const identifier = credentials?.identifier?.trim();
        if (!identifier || !credentials?.password) throw new Error("Enter your email/username and password.");
        const tokens = await passwordLogin(identifier, credentials.password);
        const claims = decodeJwt<{ sub: string; name?: string; email?: string; preferred_username?: string }>(tokens.accessToken);
        const sid = randomUUID();
        tokenStore.set(sid, tokens);
        return { id: claims.sub, name: claims.name ?? claims.preferred_username, email: claims.email, sid, roles: uiRoles(rolesFrom(tokens.accessToken)) };
      },
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: "/login", error: "/login" },
  callbacks: {
    async jwt({ token, user }): Promise<JWT> {
      if (user) {
        const u = user as typeof user & { sid: string; roles: string[] };
        return { sub: u.id, name: u.name, email: u.email, sid: u.sid, roles: u.roles };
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
