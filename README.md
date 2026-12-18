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
npm run seed:demo            # catalogue de démonstration (12 destinations, 48 offres)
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

## Déploiement Vercel : état réel

**Le déploiement Vercel en production n'est pas possible en l'état**, et aucun déploiement n'a été effectué (aucun compte ni jeton Vercel, aucune autorisation de déploiement, aucun compte de paiement/fournisseur).

Blocages :

1. **Stockage** : l'application repose sur SQLite fichier (`DATABASE_PATH`, `app/data/treksim.sqlite`). Les fonctions Vercel n'offrent pas de système de fichiers persistant en écriture (seul `/tmp` est disponible et éphémère) : commandes, comptes, sessions et billets seraient perdus d'une instance/cold start à l'autre.
2. **Traitements en arrière-plan** : `server.js` lance une boucle `setInterval` (`pumpJobs`) toutes les 5 secondes ; un processus serveur long n'est pas le modèle des fonctions serverless.
3. **Configuration de production** : `validateRuntimeConfig` interdit les fixtures en production et exige des secrets réels (Stripe, Airalo) actuellement absents ; le catalogue de démonstration est refusé en production.
4. **Identité et juridique** : identité légale, domaine et textes validés non fournis.

Analyse détaillée et options : [`docs/saas/deploiement-vercel.md`](docs/saas/deploiement-vercel.md).

## Documents utiles

- `docs/saas/project-brief.md` — périmètre et critères d'acceptation
- `docs/saas/decisions.md` — décisions D-001 à D-011 et hypothèses H-001 à H-010
- `docs/saas/architecture.md` — stack, modèle de données, sécurité
- `docs/saas/checklist-readiness.md` — état de préparation au lancement (non prêt)
- `docs/seo/handoff-produit.md` — transmission au volet SEO
