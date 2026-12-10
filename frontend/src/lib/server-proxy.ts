import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { tokensFor } from "./auth";

/** Response headers we pass back to the browser from upstream services. */
const PASS_HEADERS = ["content-type", "cache-control", "content-disposition", "x-ai-mode"];

/** Gets a valid Keycloak access token for this request from the server-side token store. */
export async function accessTokenFor(req: NextRequest): Promise<string | undefined> {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return (await tokensFor(token?.sid))?.accessToken;
}

export function buildUrl(base: string, path: string[], req: NextRequest) {
  return `${base}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;
}

/** Copies a request to an upstream service, streaming body both ways (works for SSE and multipart). */
export async function forward(
  req: NextRequest,
  url: string,
  authorization?: string,
  body?: BodyInit | null,
): Promise<Response> {
  const headers = new Headers();
  for (const h of ["content-type", "accept", "accept-language"]) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (authorization) headers.set("authorization", authorization);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  const upstream = await fetch(url, {
    method: req.method,
    headers,
    body: hasBody ? (body !== undefined ? body : req.body) : undefined,
    // required by Node's fetch when streaming a request body
    ...(hasBody ? { duplex: "half" } : {}),
    cache: "no-store",
    redirect: "manual",
  } as RequestInit);

  return passThrough(upstream);
}

export function passThrough(upstream: Response, extra?: Record<string, string>) {
  const out = new Headers();
  for (const h of PASS_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  for (const [k, v] of Object.entries(extra ?? {})) out.set(k, v);
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export function jsonError(status: number, message: string, details?: unknown) {
  return Response.json({ message, details, status }, { status });
}
