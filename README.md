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
npm test                     # tests unitaires, intégration, synchronisation (31 tests)
npm run test:e2e             # parcours Chromium Playwright (serveur temporaire, fixtures)
```

## Paiement MePAYE

`PAYMENT_PROVIDER=mepaye` active l'adaptateur production : création de paiement hébergé, webhook signé `/api/webhooks/mepaye`, vérification serveur avant livraison, synchronisation au retour client et reprise via `npm run sync:mepaye` (à planifier avec `npm run process-jobs`). Le remboursement automatique n'est pas proposé par l'API publique MePAYE : il s'effectue depuis le tableau de bord MePAYE.

Variables : `MEPAYE_API_KEY` (clé `mp_live_`, KYC requis, boutique en EUR), `MEPAYE_WEBHOOK_SECRET`, `MEPAYE_BASE_URL` (défaut `https://mepaye.com`). Fournisseur eSIM : `SUPPLIER_PROVIDER=echoroam` avec `ECHOROAM_API_KEY` (clé `wk_live_` créée dans le tableau de bord EchoRoam) et `ECHOROAM_BASE_URL=https://echoroam.com/api/open/v1`, puis `npm run sync:echoroam` (ou `SUPPLIER_PROVIDER=airalo` avec `AIRALO_CLIENT_ID`/`AIRALO_CLIENT_SECRET` et `npm run sync:airalo`). Le wallet EchoRoam est prépayé en USD : aucun achat eSIM ne peut réussir tant qu’il n’est pas rechargé. Aucun secret n'est dans le dépôt ; sur Vercel Production, MePAYE est actif en live mais les eSIM restent simulées (`fixture`) et aucune vente n'est lancée.

## Git

Dépôt initialisé sur la branche `main`. Les secrets, bases SQLite locales, `node_modules`, journaux et artefacts `.vercel/` sont exclus par `.gitignore`.

## Déploiement Vercel : démo en ligne, production non prête

Une **démo publique** est en ligne sur https://esim-gamma-drab.vercel.app/ (projet Vercel `oraces-projects/esim`, Root Directory `app`, branche `main`). Elle tourne en mode démo (`APP_ENV=demo`, `SUPPLIER_PROVIDER=fixture` : eSIM et catalogue simulés) avec paiement MePAYE **live** activé et SQLite éphémère dans `/tmp` : les données peuvent disparaître entre instances/cold starts. Aucune vente n'est lancée : une commande sur cette démo serait payée en réel pour une eSIM simulée.

**Le produit n'est toujours pas prêt pour une production réelle** (identité légale et textes à valider, clé EchoRoam configurée via un canal sécurisé, wallet rechargé, catalogue réel synchronisé, persistance fiable, sauvegardes, supervision).

Détails, variables configurées, vérifications et options de migration : [`docs/saas/deploiement-vercel.md`](docs/saas/deploiement-vercel.md).

## Documents utiles

- `docs/saas/project-brief.md` — périmètre et critères d'acceptation
- `docs/saas/decisions.md` — décisions D-001 à D-012 et hypothèses H-001 à H-010
- `docs/saas/architecture.md` — stack, modèle de données, sécurité
- `docs/saas/checklist-readiness.md` — état de préparation au lancement (non prêt)
- `docs/seo/handoff-produit.md` — transmission au volet SEO
