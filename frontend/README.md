# CodeWave Eats: frontend

Next.js 16 (App Router) + React 19 + Tailwind v4 + Motion, for the food-delivery Spring Boot microservices.
Theme: light royal blue, white and light orange.

## Run

```bash
# 1. infrastructure (from the repo root): kafka, keycloak, zipkin, prometheus, grafana
docker compose up -d
# 2. start the Spring services (service-registry first)
# 3. frontend
cd frontend
npm install
npm run dev        # http://localhost:3001  (3000 is Grafana)
```

Log in with a Keycloak user from `keycloak/jairam1-realm.json`: `jayram / jayram123` (admin),
`admin1 / admin123` (admin) or `user1 / user123` (customer). On first login you complete a user-service profile.

## How it's wired

```
Browser ─► Next.js route handlers ─► API Gateway :8080 ─► services (Eureka)
            /api/backend/*   adds the Keycloak access token server-side (no token in the browser, no CORS)
            /api/ai/*        ai-service through the gateway, or the built-in mock (AI_MODE)
            /api/auth-service/*  auth-service :8086 directly (its own JWTs aren't accepted by the gateway)
            /api/system/health   health probes of every service and container
            /api/auth/*      NextAuth + Keycloak (client "food-app-web")
```

| Page | Services used |
|---|---|
| `/` home, `/login` | — |
| `/onboarding` | user-service `GET /me`, `POST /register` (links the Keycloak user by email) |
| `/menu`, `/menu/[id]` | product-service (category browsing; detail uses the `data-roles` check) |
| `/cart`, `/checkout` | address-service (addresses, zipcode lookup), product-service `/calculate-total`, order-service `v1/v2/v3/place` |
| `/orders`, `/orders/[id]` | order-service (list, date filter, history, live status with polling, cancel) and the animated delivery tracker |
| `/profile` | user-service (update/delete) and address-service CRUD |
| `/ai`, `/ai/knowledge`, floating assistant | ai-service (streaming chat, agent trace, RAG uploads) |
| `/admin/*` | dashboard (analytics), products CRUD/bulk/discounts, all orders, users + bulk CSV, AI agents, auth-service lab, system health |

The delivery journey after `CONFIRMED` (preparing → picked up → on the way → delivered) is **simulated** in
`src/lib/delivery.ts` because order-service never sets `SHIPPED`/`DELIVERED`. Once it does, the real
status takes over automatically.

## Building the ai-service

See [`docs/AI_SERVICE_CONTRACT.md`](docs/AI_SERVICE_CONTRACT.md). Register it in Eureka as `AI-SERVICE` and
the UI switches from mock to live (badge: **● ai-service live**).

## Environment (`.env.local`)

| Var | Default |
|---|---|
| `NEXTAUTH_URL` | `http://localhost:3001` |
| `NEXTAUTH_SECRET` | random string |
| `KEYCLOAK_ISSUER` / `KEYCLOAK_CLIENT_ID` / `KEYCLOAK_CLIENT_SECRET` | `http://localhost:9090/realms/jairam1` / `food-app-web` / `food-app-web-secret` |
| `GATEWAY_URL` | `http://localhost:8080` |
| `AUTH_SERVICE_URL` | `http://localhost:8086` |
| `AI_MODE` | `auto` (live if AI-SERVICE is registered, otherwise mock) · `gateway` · `mock` |

## Adding a product category

Add it to `src/lib/categories.ts` (emoji and tile colour) and create the realm role
`DATA_ROLE_PRODUCT_CATEGORY_<UPPERCASE NAME>` in Keycloak. Without that role, product-service returns 403 on the detail page.
