# Where to start (senior → junior path)

This path builds skills **in order**: foundations, domain, integrations, production.

## Phase 0 — Map the repo

1. Read [ARCHITECTURE.md](./ARCHITECTURE.md) (15 min).
2. Walk through `backend/src/modules/*`: each folder is a potential **bounded context**.
3. Walk through `frontend/src/features/*`: each feature is a **user flow** (not “one file per screen” at random).

## Phase 1 — Run the stack

1. `cp ../.env.example ../.env` then start Postgres + Redis (Docker or local).
2. Backend: Prisma migrations + `npm run start:dev`.
3. Frontend: `npm run dev` (port 3001 by default) or everything via `docker compose`.

**Success criteria**: `GET /api/health` returns `ok`, `/login` renders.

## Phase 2 — Auth & multi-tenant

1. Register via `POST /api/auth/register` (see root README).
2. Check the database: one `Organization`, one `OWNER` `User`.
3. Understand the JWT: payload `sub`, `orgId` — **all** business requests must filter by `organizationId`.

**Success criteria**: you can explain why user A never sees user B’s invoices.

## Phase 3 — Invoice → payment flow

1. Create a **client** (`POST /api/clients`).
2. Create an **invoice** with lines (`POST /api/invoices`).
3. Start a mock **payment** (`POST /api/payments/init`), then simulate the **webhook** (`POST /api/payments/webhooks/mock`).
4. Check `PARTIAL` / `PAID` statuses and the PDF (`GET /api/invoices/:id/pdf`).

**Success criteria**: you can sketch the sequence (invoice → link → webhook → status update).

## Phase 4 — Async & reminders

1. Inspect `NotificationsService` + `ReminderProcessor` (BullMQ).
2. Replace the JSON `console.log` with **email sending** (SMTP or provider) behind the queue.
3. Add **retry** / **idempotency** policy for real webhooks.

## Phase 5 — Prepare for scale

1. Extract **domain events** (invoice sent, payment received) into a `domain/events` module (same process).
2. Add **metrics** (HTTP latency, failed jobs) before splitting into microservices.
3. When a boundary is stable → extract a service (often `payments` or `notifications` first).

---

At each phase, update `docs/` (API contract, architecture decisions) — for B2B SaaS it matters as much as code.
