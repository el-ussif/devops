# Setup développement

## Prérequis

- Node.js **20 LTS**
- npm ou pnpm
- Docker Desktop (pour Compose)

## Variables d’environnement

À la racine du monorepo :

```bash
cp .env.example .env
```

Ajuste au minimum `JWT_SECRET`, `POSTGRES_PASSWORD`, et pour le front en local `NEXT_PUBLIC_API_URL` (ex. `http://localhost:3000/api` si pas de Nginx).

## Backend seul

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run start:dev
```

API : `http://localhost:3000/api` (health : `GET /api/health`).

## Frontend seul

```bash
cd frontend
npm install
npm run dev
```

App : `http://localhost:3001` (port défini dans `frontend/package.json`).

## Stack complète (Docker)

Depuis la racine `b2b-invoice/` :

```bash
docker compose up --build
```

- UI : `http://localhost` (Nginx → frontend)
- API : `http://localhost/api`

**Note** : le premier démarrage backend exécute `prisma db push` dans l’image de démo ; en production, préférer `prisma migrate deploy` dans la CI/CD.

## Seed (données de test)

Le script `backend/prisma/seed.ts` remplit **toutes les tables** avec un scénario cohérent (organisation, 2 utilisateurs, 3 clients, 4 factures, paiements).

**Hors Docker** : le fichier `.env` à la racine du monorepo utilise souvent le hostname Docker `postgres` — il ne fonctionne **pas** pour Prisma lancé sur ton Mac. Deux options :

- **Recommandé** : exécuter le seed **dans le conteneur backend** (voir ci‑dessous).
- Ou définir une URL accessible depuis l’hôte, par ex.  
  `DATABASE_URL=postgresql://b2b:MOT_DE_PASSE@localhost:5435/b2b_invoice_db?schema=public`  
  (remplace `5435` par ton `POSTGRES_HOST_PORT` si besoin), puis :

```bash
cd backend
npm install
npx prisma generate
npm run db:seed
```

Le script charge aussi `../../.env` (racine du monorepo) quand il existe.

**Avec Docker** (stack déjà `up`, base prête) — l’image doit contenir le `package.json` avec `prisma.seed` ; **reconstruis le backend** après un changement de seed :

```bash
docker compose build backend && docker compose up -d backend
docker compose exec backend npm run db:seed
```

(`npm run db:seed` appelle `prisma db seed` avec le bon répertoire de travail.)

Identifiants affichés en fin de seed (par défaut) :

- **Owner** : `demo@acme.test` — mot de passe : `password123`
- **Member** : `member@acme.test` — même mot de passe

Le seed **efface** les données existantes sur les modèles métier avant réinsertion (idempotent pour un environnement de dev).

Référence Prisma : [Seed database](https://www.prisma.io/docs/guides/database/seed-database).
