# Development setup

## Prerequisites

- Node.js **20 LTS**
- npm or pnpm
- Docker Desktop (for Compose)

## Environment variables

At the monorepo root:

```bash
cp .env.example .env
```

Set at least `JWT_SECRET`, `POSTGRES_PASSWORD`, and for local front-end `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:3000/api` without Nginx).

## Backend only

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

API: `http://localhost:3000/api` (health: `GET /api/health`).

## Frontend only

```bash
cd frontend
npm install
npm run dev
```

App: `http://localhost:3001` (port set in `frontend/package.json`).

## Full stack (Docker)

From the `b2b-invoice/` root:

```bash
docker compose up --build
```

- UI: `http://localhost` (Nginx → frontend)
- API: `http://localhost/api`

**Note**: the first backend startup runs `prisma db push` in the demo image; in production prefer `prisma migrate deploy` in CI/CD.

## Seed (test data)

The `backend/prisma/seed.ts` script fills **all tables** with a coherent scenario (organization, 2 users, 3 clients, 4 invoices, payments).

**Outside Docker**: the monorepo root `.env` often uses the Docker hostname `postgres` — that **does not work** for Prisma running on your Mac. Two options:

- **Recommended**: run the seed **inside the backend container** (see below).
- Or set a host-reachable URL, e.g.  
  `DATABASE_URL=postgresql://b2b:PASSWORD@localhost:5435/b2b_invoice_db?schema=public`  
  (replace `5435` with your `POSTGRES_HOST_PORT` if needed), then:

```bash
cd backend
npm install
npx prisma generate
npm run db:seed
```

The script also loads `../../.env` (monorepo root) when it exists.

**With Docker** (stack already `up`, database ready) — the image must include `package.json` with `prisma.seed`; **rebuild the backend** after a seed change:

```bash
docker compose build backend && docker compose up -d backend
docker compose exec backend npm run db:seed
```

(`npm run db:seed` runs `prisma db seed` with the correct working directory.)

Default credentials printed at the end of the seed:

- **Owner**: `demo@acme.test` — password: `password123`
- **Member**: `member@acme.test` — same password

The seed **clears** existing business data before re-inserting (idempotent for a dev environment).

Prisma reference: [Seed database](https://www.prisma.io/docs/guides/database/seed-database).
