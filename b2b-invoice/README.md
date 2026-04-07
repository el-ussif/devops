# B2B-INVOICE — SaaS facturation & recouvrement (squelette)

Monorepo pour une plateforme **B2B** : factures, paiements (PSP mock), relances asynchrones, dashboard, stack **Next.js + NestJS + PostgreSQL + Redis + Nginx**.

## Arborescence

```text
b2b-invoice/
├── frontend/          # Next.js (App Router), Tailwind, features/
├── backend/           # NestJS modulaire, Prisma, JWT, BullMQ
├── docker/            # nginx.conf (reverse proxy)
├── docs/              # Architecture, setup
├── docker-compose.yml
└── .env.example
```

## Démarrage rapide

1. `cp .env.example .env` — renseigner `JWT_SECRET`, mots de passe DB, `MOCK_WEBHOOK_SECRET`.
2. **Docker** : `docker compose up --build` → UI sur [http://localhost](http://localhost), API sous `/api`.
3. **Local** : voir [docs/SETUP.md](docs/SETUP.md).

### Comptes de test (recommandé)

Après avoir une base accessible, lance le seed depuis `backend/` :

```bash
npm run db:seed
```

Ou avec Docker (reconstruire le backend si le `package.json` a changé) :  
`docker compose build backend && docker compose up -d backend` puis  
`docker compose exec backend npm run db:seed`.

Tu obtiens notamment **`demo@acme.test` / `password123`** (owner) et des factures clients variées (payée, partielle, impayée, en retard). Voir [docs/SETUP.md](docs/SETUP.md#seed-données-de-test).

### Créer un utilisateur à la main

`POST /api/auth/register` avec corps JSON :

```json
{
  "organizationName": "Ma PME",
  "email": "admin@example.com",
  "password": "password123",
  "name": "Admin"
}
```

Puis connexion via l’UI `/login` ou `POST /api/auth/login`.

### Webhook paiement mock

`POST /api/payments/webhooks/mock` avec `{ "paymentId": "<id>", "secret": "<MOCK_WEBHOOK_SECRET>" }` pour marquer un paiement comme complété (voir `backend/src/modules/payments`).

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — choix d’architecture, modularité, scalabilité, sécurité.
- [docs/SETUP.md](docs/SETUP.md) — prérequis et commandes.
- [docs/ONBOARDING.md](docs/ONBOARDING.md) — parcours d’apprentissage étape par étape (phases 0 → 5).

## Prochaines étapes produit

- Remplacer le PSP mock par un fournisseur réel (signature webhook, idempotence).
- Cookies httpOnly + refresh tokens ; rate limiting sur `/auth/login`.
- Migrations Prisma en CI (`prisma migrate deploy`) au lieu de `db push` en prod.
- Emails de relance branchés sur le processor BullMQ (`notifications`).
