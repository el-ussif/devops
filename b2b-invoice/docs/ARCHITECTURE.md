# B2B-INVOICE — Architecture & senior guide

This document explains **why** the structure is laid out this way, how to evolve it, and how to prepare for **microservice extraction** without rewriting everything.

---

## 1. Product vision → business modules

| Product need | Backend module | Front (feature) |
|----------------|----------------|-----------------|
| Login, sessions | `auth`, `users` | `features/auth` |
| Invoices, PDF, statuses | `invoices` | `features/invoices` |
| PSP, webhooks, payment links | `payments` | `features/payments` |
| Reminders, emails, jobs | `notifications` | (often invisible; state on invoices) |
| Aggregated dashboard | cross-read `invoices` + `payments` | `features/dashboard` |

**Rule**: one Nest module = **clear transactional boundary** (aggregates, invariants). Next.js screens split by **feature** to match business language, not CRUD alone.

---

## 2. Monorepo: why a single repo?

- **One API contract**: shared types later (`packages/shared` with OpenAPI or Zod).
- **One release**: single tag, unified CI, DB migrations aligned with the backend.
- **Lower cognitive load** for a small team.

**Evolution**: when a dedicated “payments” team appears, `backend/src/modules/payments` can become a **separate service**; interfaces (DTOs, events) are already isolated.

---

## 3. Backend (NestJS) — modularity

### Layers per module

```
modules/<name>/
  <name>.module.ts      # Composition (imports, providers, exports)
  <name>.controller.ts  # HTTP, DTOs, guards
  <name>.service.ts     # Use cases, orchestration
  dto/                  # Validation (class-validator)
  entities/             # Optional without Prisma — here Prisma = single schema
```

- **Controllers**: thin; no heavy business logic.
- **Services**: business rules (e.g. “a SENT invoice does not go back to DRAFT without an explicit rule”).
- **DTOs**: **systematic** validation (global `ValidationPipe`).

### JWT auth

- **Access token** JWT (stateless) for APIs.
- **Redis**: optional sessions, refresh tokens, or rate limiting — the scaffold uses Redis for **queues** and extensions.

### Data: Prisma + PostgreSQL

- **Declarative schema** (`prisma/schema.prisma`), versioned migrations.
- **Multi-tenant**: `Organization` + `User` linked to an org (B2B SaaS base).

### Payments: mock PSP then replace

- `payments/psp.mock.ts` simulates a PSP (init payment, webhook).
- In production: replace with an **adapter** (`PspPort` interface) + Stripe/Flutterwave/etc. implementation.

### Reminders & queues

- **BullMQ** (Redis) for async jobs: reminders, email sending, webhook idempotency.
- **@nestjs/schedule** possible for a daily cron that **enqueues** jobs instead of sending thousands of emails in the cron process.

### Structured logs (bonus)

- In production: **JSON** to stdout (Kubernetes/Datadog/ELK). Replace Nest `Logger` with **pino** or similar when volume grows.

---

## 4. Frontend (Next.js App Router)

### UI / logic split

| Area | Role |
|------|------|
| `app/` | Routes, layouts, page composition |
| `features/<x>/components` | UI per feature |
| `features/<x>/hooks` | Server/client state, reuse |
| `lib/api-client.ts` | HTTP calls, headers, errors |
| `components/ui` | Primitives (Button, Card…) — light design system |

**Server Components** by default; `use client` only where needed (forms, charts, hooks).

### Client-side auth

- **httpOnly cookie** storage (recommended) or **in-memory Bearer** (MVP) — the scaffold uses **localStorage + Authorization header**; hardening docs describe moving to cookies.

---

## 5. DevOps: Docker & Nginx

| Service | Role |
|---------|------|
| `nginx` | Entry point `:80`, `/api` → backend, `/` → Next |
| `backend` | Nest API, Prisma |
| `frontend` | Next.js (standalone build) |
| `postgres` | Relational data |
| `redis` | Queues + future cache |

**Horizontal scaling**: multiple `backend` replicas behind Nginx; **Redis** and **Postgres** remain shared; stateless JWT sessions ease scale-out.

---

## 6. Evolving to microservices

Without breaking everything, a realistic order:

1. **Domain events** (internal): `InvoiceSent`, `PaymentCompleted` — published to a queue (Redis Streams / RabbitMQ later).
2. **Extract `notifications`**: event consumer + email sending.
3. **Extract `payments`**: only team that talks to the PSP; internal API or messaging.
4. **Gateway**: Nginx or API Gateway routes to services; the front calls a **single URL**.

Criterion: **clear boundaries** in the modular monolith **before** splitting.

---

## 7. Security (checklist)

- [ ] Strong JWT secret, rotation, short lifetime + refresh if needed.
- [ ] HTTPS in prod (TLS on Nginx or load balancer).
- [ ] Strict DTO validation; never trust the client for amounts (recalculate server-side).
- [ ] PSP webhooks: verified signature (HMAC per provider).
- [ ] Rate limiting on `/auth/login` and webhooks.
- [ ] GDPR / customer data: retention policy, export, deletion.

---

## 8. Concrete next steps (recommended order)

1. `cp .env.example .env` — adjust secrets.
2. Backend: `npm install` → `npx prisma migrate dev` → `npm run start:dev`.
3. Frontend: `npm install` → `npm run dev`.
4. Or full Docker: `docker compose up --build` (see `README.md`).
5. Implement the flow: seed org/user → client → invoice → mock payment → webhook → status.

This guide should live with the code: for each new module or PSP integration, document the **contract** (DTOs + events) here or in `docs/api/`.
