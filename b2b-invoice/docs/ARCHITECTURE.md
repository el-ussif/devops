# B2B-INVOICE — Architecture & guide senior

Ce document explique **pourquoi** la structure est organisée ainsi, comment la faire évoluer, et comment préparer une **extraction en microservices** sans tout réécrire.

---

## 1. Vision produit → modules métier

| Besoin produit | Module backend | Front (feature) |
|------------------|----------------|-----------------|
| Connexion, sessions | `auth`, `users` | `features/auth` |
| Factures, PDF, statuts | `invoices` | `features/invoices` |
| PSP, webhooks, liens de paiement | `payments` | `features/payments` |
| Relances, emails, jobs | `notifications` | (souvent invisible, état dans factures) |
| Dashboard agrégé | lecture croisée `invoices` + `payments` | `features/dashboard` |

**Règle** : un module Nest = **frontière transactionnelle** claire (agrégats, invariants). Les “écrans” Next.js découpent par **feature** pour coller au vocabulaire métier, pas au seul CRUD.

---

## 2. Monorepo : pourquoi un seul repo ?

- **Un contrat API** : types partagés possibles plus tard (`packages/shared` avec OpenAPI ou Zod).
- **Une release** : tag unique, CI unifiée, migrations DB alignées sur le backend.
- **Coût cognitif** réduit pour une petite équipe.

**Évolution** : quand une équipe dédiée “payments” apparaît, le dossier `backend/src/modules/payments` peut devenir un **service séparé** ; les interfaces (DTO, événements) sont déjà isolées.

---

## 3. Backend (NestJS) — modularité

### Couches par module

```
modules/<name>/
  <name>.module.ts      # Composition (imports, providers, exports)
  <name>.controller.ts  # HTTP, DTO, guards
  <name>.service.ts     # Cas d’usage, orchestration
  dto/                  # Validation (class-validator)
  entities/             # Optionnel si pas Prisma — ici Prisma = schéma unique
```

- **Controllers** : fins ; pas de logique métier lourde.
- **Services** : règles métier (ex. “une facture SENT ne repasse pas en DRAFT sans règle explicite”).
- **DTO** : validation **systématique** (`ValidationPipe` global).

### Auth JWT

- **Access token** JWT (stateless) pour les API.
- **Redis** : sessions optionnelles, refresh tokens, ou rate limiting — le squelette prévoit Redis pour **queues** et extensions.

### Données : Prisma + PostgreSQL

- Un **schéma déclaratif** (`prisma/schema.prisma`), migrations versionnées.
- **Multi-tenant** : `Organization` + `User` lié à une org (base SaaS B2B).

### Paiements : PSP mock puis remplacement

- `payments/psp.mock.ts` simule un PSP (init paiement, webhook).
- En production : remplacer par un **adapter** (`PspPort` interface) + implémentation Stripe/Flutterwave/etc.

### Relances & files d’attente

- **BullMQ** (Redis) pour jobs asynchrones : relances, envoi email, idempotence webhook.
- **@nestjs/schedule** possible pour cron “quotidien” qui **enqueue** des jobs plutôt que d’envoyer des milliers d’emails dans le process du cron.

### Logs structurés (bonus)

- En prod : **JSON** vers stdout (Kubernetes/Datadog/ELK). Remplacer `Logger` Nest par **pino** ou équivalent quand le volume augmente.

---

## 4. Frontend (Next.js App Router)

### Séparation UI / logique

| Zone | Rôle |
|------|------|
| `app/` | Routes, layouts, composition de pages |
| `features/<x>/components` | UI métier par feature |
| `features/<x>/hooks` | État serveur/client, réutilisation |
| `lib/api-client.ts` | Appels HTTP, headers, erreurs |
| `components/ui` | Primitives (Button, Card…) — design system léger |

**Server Components** par défaut ; `use client` seulement où nécessaire (formulaires, graphiques, hooks).

### Auth côté client

- Stockage **httpOnly cookie** (recommandé) ou **Bearer en mémoire** (MVP) — le squelette utilise un **localStorage + header Authorization** simple ; la doc de durcissement décrit le passage aux cookies.

---

## 5. DevOps : Docker & Nginx

| Service | Rôle |
|---------|------|
| `nginx` | Point d’entrée `:80`, `/api` → backend, `/` → Next |
| `backend` | API Nest, Prisma |
| `frontend` | Next.js (build standalone) |
| `postgres` | Données relationnelles |
| `redis` | Queues + futur cache |

**Scalabilité horizontale** : plusieurs replicas `backend` derrière Nginx ; **Redis** et **Postgres** restent des services partagés ; sessions JWT stateless facilitent le scale-out.

---

## 6. Évolution vers les microservices

Sans tout casser, ordre réaliste :

1. **Événements domaine** (internes) : `InvoiceSent`, `PaymentCompleted` — publiés dans une file (Redis Streams / RabbitMQ plus tard).
2. **Extraire `notifications`** : consumer d’événements + envoi email.
3. **Extraire `payments`** : seule équipe qui parle au PSP ; API interne ou messages.
4. **Gateway** : Nginx ou API Gateway route vers services ; le front appelle une **URL unique**.

Critère : **frontières nettes** dans le monolithe modulaire **avant** de splitter.

---

## 7. Sécurité (checklist)

- [ ] JWT secret fort, rotation, durée de vie courte + refresh si besoin.
- [ ] HTTPS en prod (TLS sur Nginx ou load balancer).
- [ ] Validation stricte des DTO ; jamais faire confiance au client pour les montants (recalcul côté serveur).
- [ ] Webhooks PSP : signature vérifiée (HMAC selon fournisseur).
- [ ] Rate limiting sur `/auth/login` et webhooks.
- [ ] RGPD / données clients : politique de rétention, export, suppression.

---

## 8. Prochaines étapes concrètes (ordre recommandé)

1. `cp .env.example .env` — ajuster secrets.
2. Backend : `npm install` → `npx prisma migrate dev` → `npm run start:dev`.
3. Frontend : `npm install` → `npm run dev`.
4. Ou tout Docker : `docker compose up --build` (voir `README.md`).
5. Implémenter le flux : créer org/user seed → créer client → facture → paiement mock → webhook → statut.

Ce guide doit vivre avec le code : à chaque nouveau module ou intégration PSP, documenter le **contrat** (DTO + événements) ici ou dans `docs/api/`.
