# Par où commencer (parcours senior → junior)

Ce parcours te fait monter en compétences **dans l’ordre** : fondations, métier, intégrations, prod.

## Phase 0 — Cartographier le repo

1. Lis [ARCHITECTURE.md](./ARCHITECTURE.md) (15 min).
2. Parcours l’arborescence `backend/src/modules/*` : chaque dossier = **un bounded context** potentiel.
3. Parcours `frontend/src/features/*` : chaque feature = **un flux utilisateur** (pas “un fichier par écran” au hasard).

## Phase 1 — Faire tourner la stack

1. `cp ../.env.example ../.env` puis lance Postgres + Redis (Docker ou local).
2. Backend : migrations Prisma + `npm run start:dev`.
3. Frontend : `npm run dev` (port 3001 par défaut) ou tout via `docker compose`.

**Critère de succès** : `GET /api/health` répond `ok`, la page `/login` s’affiche.

## Phase 2 — Auth & multi-tenant

1. Enregistre un compte via `POST /api/auth/register` (voir README racine).
2. Vérifie en base : une `Organization`, un `User` `OWNER`.
3. Comprends le JWT : payload `sub`, `orgId` — **toutes** les requêtes métier doivent filtrer par `organizationId`.

**Critère de succès** : tu peux expliquer pourquoi un utilisateur A ne voit jamais les factures de B.

## Phase 3 — Flux facture → paiement

1. Crée un **client** (`POST /api/clients`).
2. Crée une **facture** avec lignes (`POST /api/invoices`).
3. Initialise un **paiement** mock (`POST /api/payments/init`), puis simule le **webhook** (`POST /api/payments/webhooks/mock`).
4. Vérifie les statuts `PARTIAL` / `PAID` et le PDF (`GET /api/invoices/:id/pdf`).

**Critère de succès** : tu peux dessiner la séquence (facture → lien → webhook → mise à jour statut).

## Phase 4 — Asynchrone & relances

1. Regarde `NotificationsService` + `ReminderProcessor` (BullMQ).
2. Remplace le `console.log` JSON par un **envoi email** (SMTP ou provider) derrière la queue.
3. Ajoute une politique de **retry** / **idempotence** sur les webhooks réels.

## Phase 5 — Préparer la montée en charge

1. Extrais les **événements métier** (facture envoyée, paiement reçu) dans un module `domain/events` (même process).
2. Ajoute **métriques** (latence HTTP, jobs en erreur) avant de splitter en microservices.
3. Quand une frontière est stable → extrais un service (souvent `payments` ou `notifications` en premier).

---

À chaque phase, mets à jour `docs/` (contrat API, décisions d’architecture) — c’est aussi important que le code pour un SaaS B2B.
