import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

type Target = { name: string; group: "service" | "infra"; url: string; link: string; securedOk?: boolean };

const TARGETS: Target[] = [
  { name: "api-gateway", group: "service", url: "http://localhost:8080/actuator/health", link: "http://localhost:8080/actuator/health" },
  { name: "service-registry (Eureka)", group: "service", url: "http://localhost:8761/", link: "http://localhost:8761" },
  { name: "user-service", group: "service", url: "http://localhost:8081/actuator/health", link: "http://localhost:8081/actuator/health" },
  { name: "order-service", group: "service", url: "http://localhost:8082/actuator/health", link: "http://localhost:8082/actuator/health" },
  { name: "product-service", group: "service", url: "http://localhost:8083/actuator/health", link: "http://localhost:8083/actuator/health" },
  { name: "address-service", group: "service", url: "http://localhost:8084/actuator/health", link: "http://localhost:8084/actuator/health" },
  { name: "analytics-service", group: "service", url: "http://localhost:8085/actuator/health", link: "http://localhost:8085/actuator/health" },
  { name: "auth-service", group: "service", url: "http://localhost:8086/api/auth/welcome", link: "http://localhost:8086", securedOk: true },
  { name: "Keycloak", group: "infra", url: "http://localhost:9090/realms/jairam1", link: "http://localhost:9090" },
  { name: "Kafka UI", group: "infra", url: "http://localhost:8090/", link: "http://localhost:8090" },
  { name: "Zipkin", group: "infra", url: "http://localhost:9411/health", link: "http://localhost:9411" },
  { name: "Prometheus", group: "infra", url: "http://localhost:9191/-/healthy", link: "http://localhost:9191" },
  { name: "Grafana", group: "infra", url: "http://localhost:3000/api/health", link: "http://localhost:3000" },
];

async function probe(t: Target) {
  const started = Date.now();
  try {
    const res = await fetch(t.url, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    const up = res.ok || (t.securedOk && (res.status === 401 || res.status === 403));
    return { ...t, status: up ? "UP" : "DOWN", httpStatus: res.status, latencyMs: Date.now() - started };
  } catch {
    return { ...t, status: "DOWN", httpStatus: 0, latencyMs: Date.now() - started };
  }
}

/** Server-side health probe of every service + infra container (admin "System" page). */
export async function GET(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) return Response.json({ message: "Not signed in" }, { status: 401 });

  const [results, eureka] = await Promise.all([
    Promise.all(TARGETS.map(probe)),
    fetch("http://localhost:8761/eureka/apps", { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(2500) })
      .then((r) => r.json())
      .catch(() => null),
  ]);

  type EurekaInstance = { instanceId: string; ipAddr: string; status: string; port: { $: number } };
  type EurekaApp = { name: string; instance: EurekaInstance[] };
  const apps: EurekaApp[] = eureka?.applications?.application ?? [];
  const registry = apps.map((a) => ({
    name: a.name,
    instances: a.instance.map((i) => ({ id: i.instanceId, ip: i.ipAddr, port: i.port?.$, status: i.status })),
  }));

  return Response.json({ checkedAt: new Date().toISOString(), results, registry });
}
