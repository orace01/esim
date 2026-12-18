# TrekSIM — dépôt de travail

Boutique eSIM de voyage (MVP) : application Node.js 24 ESM en rendu serveur (SSR), base SQLite locale (`node:sqlite`), back-office, documentation produit et collectif d'agents SEO.

## Structure

| Chemin | Contenu |
|---|---|
| `app/` | Application TrekSIM (serveur, vues SSR, services, intégrations, assets, tests, documents juridiques brouillons) |
| `docs/saas/` | Brief, décisions, architecture, marché, UX/UI, back-office, risques, registre légal, accès, runbook, checklist readiness, journal |
| `docs/seo/` | Handoff produit pour le skill/les agents SEO |
| `.claude/skills/`, `.claude/agents/`, `.opencode/agents/` | Skills et agents installés localement |
| `agents-seo-collectif(1)/`, `Instructions pour Claude Code — créer le skill projet (1).markdown` | Sources d'origine conservées |

## Démarrage local

```bash
cd app
cp .env.example .env.local   # puis renseigner APP_ENCRYPTION_KEY (32 octets base64)
npm ci
npm run seed:demo            # catalogue de démonstration (196 destinations, 784 offres)
npm start                    # http://localhost:3000
```

Le mode local utilise uniquement des fixtures (paiement simulé, eSIM de démonstration). Ne jamais committer `.env.local`, `app/data/` ni aucun secret.

## Tests

```bash
cd app
npm test                     # tests unitaires, intégration, synchronisation (18 tests)
npm run test:e2e             # parcours Chromium Playwright (serveur temporaire, fixtures)
```

## Git

Dépôt initialisé sur la branche `main`. Les secrets, bases SQLite locales, `node_modules`, journaux et artefacts `.vercel/` sont exclus par `.gitignore`.

## Déploiement Vercel : démo en ligne, production non prête

Une **démo publique** est en ligne sur https://esim-gamma-drab.vercel.app/ (projet Vercel `oraces-projects/esim`, Root Directory `app`, branche `main`). Elle tourne en mode démo (`APP_ENV=demo`, paiement et eSIM simulés `fixture`) avec SQLite éphémère dans `/tmp` : les données peuvent disparaître entre instances/cold starts et aucune vraie vente n'est possible.

**Le produit n'est toujours pas prêt pour une production réelle** (identité légale et textes à valider, comptes Stripe/Airalo, persistance fiable, sauvegardes, supervision).

Détails, variables configurées, vérifications et options de migration : [`docs/saas/deploiement-vercel.md`](docs/saas/deploiement-vercel.md).

## Documents utiles

- `docs/saas/project-brief.md` — périmètre et critères d'acceptation
- `docs/saas/decisions.md` — décisions D-001 à D-011 et hypothèses H-001 à H-010
- `docs/saas/architecture.md` — stack, modèle de données, sécurité
- `docs/saas/checklist-readiness.md` — état de préparation au lancement (non prêt)
- `docs/seo/handoff-produit.md` — transmission au volet SEO
