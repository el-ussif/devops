# B2B-INVOICE — B2B invoicing & collections (scaffold)

Monorepo for a **B2B** platform: invoices, payments (mock PSP), async reminders, dashboard, **Next.js + NestJS + PostgreSQL + Redis + Nginx** stack.

## Layout

```text
b2b-invoice/
├── frontend/          # Next.js (App Router), Tailwind, features/
├── backend/           # Modular NestJS, Prisma, JWT, BullMQ
├── docker/            # nginx.conf (reverse proxy)
├── docs/              # Architecture, setup
├── docker-compose.yml
└── .env.example
```

## Quick start

1. `cp .env.example .env` — set `JWT_SECRET`, DB passwords, `MOCK_WEBHOOK_SECRET`.
2. **Docker**: `docker compose up --build` → UI at [http://localhost](http://localhost), API under `/api`.
3. **Local**: see [docs/SETUP.md](docs/SETUP.md).

### Test accounts (recommended)

Once a database is reachable, run the seed from `backend/`:

```bash
npm run db:seed
```

Or with Docker (rebuild the backend if `package.json` changed):  
`docker compose build backend && docker compose up -d backend` then  
`docker compose exec backend npm run db:seed`.

You get **`demo@acme.test` / `password123`** (owner) and varied client invoices (paid, partial, unpaid, overdue). See [docs/SETUP.md](docs/SETUP.md#seed-test-data).

### Create a user manually

`POST /api/auth/register` with JSON body:

```json
{
  "organizationName": "Ma PME",
  "email": "admin@example.com",
  "password": "password123",
  "name": "Admin"
}
```

Then sign in via the `/login` UI or `POST /api/auth/login`.

### Mock payment webhook

`POST /api/payments/webhooks/mock` with `{ "paymentId": "<id>", "secret": "<MOCK_WEBHOOK_SECRET>" }` to mark a payment as completed (see `backend/src/modules/payments`).

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture choices, modularity, scalability, security.
- [docs/SETUP.md](docs/SETUP.md) — prerequisites and commands.
- [docs/ONBOARDING.md](docs/ONBOARDING.md) — step-by-step learning path (phases 0 → 5).

## Product next steps

- Replace the mock PSP with a real provider (webhook signature, idempotency).
- httpOnly cookies + refresh tokens; rate limiting on `/auth/login`.
- Prisma migrations in CI (`prisma migrate deploy`) instead of `db push` in production.
- Reminder emails wired to the BullMQ processor (`notifications`).
