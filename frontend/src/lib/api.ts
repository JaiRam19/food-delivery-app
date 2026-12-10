/** Error thrown for non-2xx responses; carries the backend's message when there is one. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message);
  }
}

type Options = Omit<RequestInit, "body"> & { json?: unknown; body?: BodyInit | null };

async function parse(res: Response) {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function messageFrom(body: unknown, status: number) {
  if (body && typeof body === "object") {
    const b = body as Record<string, unknown>;
    return String(b.message ?? b.error ?? b.detail ?? `Request failed (${status})`);
  }
  if (typeof body === "string" && body.length < 300) return body;
  return `Request failed (${status})`;
}

export async function request<T>(base: string, path: string, opts: Options = {}): Promise<T> {
  const { json, headers, ...rest } = opts;
  const res = await fetch(`${base}${path}`, {
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = await parse(res);
  if (!res.ok) throw new ApiError(res.status, messageFrom(body, res.status), body);
  return body as T;
}

/** Calls the microservices through the Next.js proxy -> API gateway (adds the Keycloak token). */
export const api = <T>(path: string, opts?: Options) => request<T>("/api/backend", path, opts);

export function friendlyError(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "Your session expired. Please sign in again.";
    if (e.status === 403) return "You don't have permission for this action (missing role in Keycloak).";
    if (e.status === 503) return "Service unavailable: it's not registered in Eureka yet.";
    return e.message;
  }
  return e instanceof Error ? e.message : "Something went wrong";
}
