# Déploiement Cloudflare Workers + Durable Object SQLite — déployé (paiement démo en attendant les clés MePAYE)

> Mis à jour le 2026-12-19. **Déployé en production** sur `https://treksim.treksim.workers.dev` (compte du propriétaire, sous-domaine `treksim` créé via l'API) : `APP_ENV=production`, paiement **MePAYE** (anciennes clés conservées sur décision du propriétaire, secrets Cloudflare posés depuis le `.env.local` local, rotation différée), fournisseur EchoRoam réel via le relais Vercel (les Workers sont bloqués en 403 par le pare-feu d'EchoRoam). Wallet EchoRoam toujours à 0 USD : recharge requise avant la moindre livraison. URL du webhook MePAYE à basculer côté tableau de bord MePAYE vers `/api/webhooks/mepaye` sur ce domaine.

## Pourquoi ce choix

- **Offre gratuite uniquement** demandée par le propriétaire : pas de VPS payant, pas de plan Pro.
- **Workers Free seul + D1** est inadapté : 10 ms de CPU par requête (le hachage `scrypt` d’un mot de passe coûte ~90 ms) et 50 requêtes SQL par invocation.
- **Durable Object à stockage SQLite** (classe `TrekSimDO`) tourne sur l’offre gratuite avec un plafond CPU par requête beaucoup plus élevé (30 s selon la documentation Cloudflare consultée), une API SQLite synchrone (`ctx.storage.sql`) et `transactionSync`. Le code métier synchrone existant est réutilisé presque tel quel.
- Un **DO singleton** (`idFromName('treksim-main')`) porte toute l’application : HTTP, sessions, commandes, eSIM, jobs. Les fichiers statiques (`/static/styles.css`, `/static/app.js`) sont servis par **Workers Static Assets** sans consommer le DO.

```
Navigateur ─TLS──> Worker « treksim » (src/worker.js)
                     ├── assets publics /static/* (Static Assets)
                     └── fetch ──> Durable Object TrekSimDO (singleton, stockage SQLite)
                                      ├── src/app.js (routeur SSR existant)
                                      ├── src/services/* synchrones
                                      ├── src/db-do.js (adaptateur ctx.storage.sql)
                                      └── fetch sortants MePAYE / EchoRoam / Stripe

Cron Trigger ──> Worker.scheduled ──> TrekSimDO /__internal/cron/{jobs,mepaye,echoroam}
```

## Fichiers ajoutés / adaptés

| Fichier | Rôle |
|---|---|
| `app/src/worker.js` | Entrée Worker : `fetch` (bloque `/__internal/*` et transfère au DO) + `scheduled` (cron). |
| `app/src/durable.js` | Classe `TrekSimDO` : schéma SQLite, runtime, SSR, routes internes de bootstrap admin et de cron, adaptation requête Fetch → `req/res`. |
| `app/src/worker-http.js` | Conversion `Request`/`Response` Workers vers l’interface `req`/`res` de `src/app.js`. |
| `app/src/db-do.js` | Façade synchrone `prepare().run/get/all`, `exec`, `transactionSync` sur `ctx.storage.sql` (compteur `changes` via `SELECT changes()`). |
| `app/src/db-node.js` | Ancien `openDb` (`node:sqlite`) isolé pour Node, Vercel et les tests ; `src/db.js` ne dépend plus de `node:sqlite`. |
| `app/src/generated.js` | **Généré** par `npm run build:content` (`scripts/build-generated.js`) : schéma SQL sans `PRAGMA`, 7 documents juridiques, versions des assets. Un test vérifie qu’il n’a pas divergé. |
| `app/src/services/sync-echoroam.js` | Logique de synchronisation EchoRoam, sans table `TEMP` (désactivation via `Set` en mémoire). |
| `app/src/services/seed-demo.js` + `app/src/data/demo-countries.js` | Catalogue de démonstration déplaçable dans le bundle Worker. |
| `app/public/static/*` | Assets déplacés sous `public/static/` pour correspondre aux URL `/static/*` servies par les Static Assets. |
| `app/wrangler.jsonc` | Configuration Wrangler : Worker + assets + DO SQLite + 2 Cron Triggers. |
| `app/.dev.vars.example` | Variables locales pour `wrangler dev` (aucune valeur réelle). |

## Prérequis

1. Un compte Cloudflare gratuit (l’utilisateur doit créer le compte et autoriser le déploiement).
2. `wrangler login` (ou `CLOUDFLARE_API_TOKEN` fourni par l’utilisateur dans son environnement — ne jamais coller de secret dans une conversation ou un fichier suivi par Git).
3. `cd app && npm ci` (Wrangler est déjà en `devDependencies`).

## Variables et secrets du Worker

**Variables non secrètes** (dashboard Cloudflare → Workers → treksim → Settings → Variables, ou bloc `vars` de `wrangler.jsonc`) :

| Nom | Valeur cible production | Remarque |
|---|---|---|
| `APP_ENV` | `production` | Refuse `fixture` et le catalogue de démonstration. |
| `APP_URL` | `https://<domaine-ou-sous-domaine>.workers.dev` (ou domaine final) | Doit commencer par `https://` en production. |
| `PAYMENT_PROVIDER` | `mepaye` | |
| `MEPAYE_BASE_URL` | `https://mepaye.com` | |
| `SUPPLIER_PROVIDER` | `echoroam` | |
| `ECHOROAM_BASE_URL` | `https://echoroam.com/api/open/v1` | |
| `TRUST_PROXY` | `0` | L’IP client est lue dans `CF-Connecting-IP`. |
| `SUPPORT_EMAIL`, `LEGAL_CONTACT_EMAIL` | selon identité légale | |
| `AUTO_SEED_DEMO` | absent | Ne jamais activer en production. |

**Secrets** (`npx wrangler secret put NOM` ou dashboard) : `APP_ENCRYPTION_KEY` (base64 de 32 octets), `MEPAYE_API_KEY` (clé `mp_live_` renouvelée), `MEPAYE_WEBHOOK_SECRET` (renouvelé), `ECHOROAM_API_KEY` (clé `wk_live_` à créer dans le tableau de bord EchoRoam, jamais collée en conversation), `ECHOROAM_WEBHOOK_SECRET` si le tableau de bord fournit un secret de signature, et temporairement `ADMIN_BOOTSTRAP_TOKEN` (chaîne aléatoire longue) pour créer le premier administrateur.

Ne pas réutiliser tel quel le fichier `.env.local` de développement. Ne rien committer : `.dev.vars` et `.dev.vars.*` sont ignorés.

## Étapes de déploiement (après accord explicite du propriétaire)

1. **Vérifier localement** : `npm test` → 31 pass (ou plus), `npm run test:e2e` → `E2E OK (node)`, `npm run test:e2e:worker` → `E2E OK (worker)`.
2. **Authentifier Wrangler** : `npx wrangler login` (ou variable d’environnement `CLOUDFLARE_API_TOKEN`).
3. **Créer le Worker sans trafic utilisateur** : `npm run deploy:worker`. Wrangler crée le Worker, les Static Assets et la migration `v1` du Durable Object SQLite (`TrekSimDO`). Le sous-domaine `*.workers.dev` est gratuit ; un domaine personnalisé est payant.
4. **Configurer variables et secrets** (voir ci-dessus). Pour un premier essai sans risque financier, on peut déployer avec `APP_ENV=development`, `PAYMENT_PROVIDER=fixture`, `ALLOW_FIXTURE_PAYMENTS=1`, `SUPPLIER_PROVIDER=fixture`, `AUTO_SEED_DEMO=1` **et aucune clé MePAYE** : la boutique reste alors en démonstration pure. Ne jamais associer un paiement live à des eSIM `fixture`.
5. **Créer le premier admin** (une seule fois) :
   ```bash
   curl -X POST "https://<worker>/api/admin/bootstrap" \
     -H "Authorization: Bearer <ADMIN_BOOTSTRAP_TOKEN>" \
     -H "Content-Type: application/json" \
     --data '{"email":"<email-admin>","password":"<mot-de-passe-long-et-unique>"}'
   ```
   La route répond `201`, puis `409 admin_exists` pour toute tentative suivante. Supprimer ensuite le secret `ADMIN_BOOTSTRAP_TOKEN` (`npx wrangler secret delete ADMIN_BOOTSTRAP_TOKEN`) : sans secret, la route répond `404`.
6. **Catalogue réel** : passer `SUPPLIER_PROVIDER=echoroam` avec `ECHOROAM_API_KEY` ; la synchronisation tourne via le Cron Trigger quotidien (`17 3 * * *` UTC) qui pagine `POST /package/list` puis remplace le catalogue. Recharger le wallet USD EchoRoam avant la moindre commande : les achats échouent sinon en `INSUFFICIENT_BALANCE`. Les garde-fous de production refusent le catalogue de démonstration. La synchro fixe un prix de vente initial dynamique (marge selon taille/coût du forfait, arrondi en ,90 €, jamais sous le plancher) : vérifier les marges après la première synchro réelle avant d'ouvrir les ventes.
7. **Paiement live** : renseigner les nouvelles clés MePAYE (rotation des clés exposées), passer `PAYMENT_PROVIDER=mepaye`, `APP_ENV=production`, puis mettre à jour l’URL du webhook MePAYE vers `https://<worker>/api/webhooks/mepaye`.
8. **Vérifier** : `GET /healthz` → `200`, accueil et `/legal/cgv` → `200`, `/static/styles.css` → `200`, webhook sans signature → `401`, `/__internal/cron/jobs` → `404`.
9. **Sauvegarde** : exporter périodiquement la base du DO (outil à définir) ; aucune sauvegarde automatique n’est configurée par ce dépôt.

## Développement local du Worker

```bash
cd app
cp .dev.vars.example .dev.vars   # renseigner une clé base64 et un jeton de bootstrap locaux
npm run dev:worker               # http://127.0.0.1:8787, état local dans .wrangler/
```

- Le catalogue de démonstration est amorcé automatiquement au premier appel avec `AUTO_SEED_DEMO=1`.
- `npx wrangler dev --test-scheduled` puis `GET /__scheduled?cron=*/5+*+*+*+*` teste les tâches planifiées en local.
- `npm run test:e2e:worker` lance automatiquement Wrangler sur un port libre, un état temporaire et des variables de test ; le test crée l’admin via `/api/admin/bootstrap`.

## Limites et points de vigilance (offre gratuite)

- **Quotas Workers/DO gratuits** (documentation Cloudflare consultée) : Worker 100 000 requêtes/jour ; DO SQLite 100 000 requêtes/jour, 13 000 GB-s/jour, 5 M lignes lues/jour, 100 000 lignes écrites/jour, 5 Go de stockage. Les Cron Triggers sont limités à 5 par compte.
- **DO singleton** : toutes les requêtes passent par un seul objet, dans une seule localisation ; la latence pour des utilisateurs éloignés peut être plus élevée qu’un déploiement multi-région. Convient à un MVP à faible trafic, pas à une montée en charge forte.
- **CPU** : le noyau crypto est compatible workerd (scrypt, AES-GCM, HMAC testés) mais `qrcode` n’a pas de canvas dans les Workers ; le QR est alors rendu en **SVG** (`data:image/svg+xml;base64,…`) au lieu de PNG. Les pages et le téléchargement de l’image restent fonctionnels.
- **Limitation de débit** : le compteur en mémoire est propre à l’instance du DO (`createRateLimiter` dans `app.js`) ; il repart à zéro si l’objet est recyclé.
- **Logs** : `process.stdout/stderr` fonctionnent sous workerd (compatibilité Node) ; les logs sont consultables avec `wrangler tail` uniquement pendant la connexion (pas de rétention longue gratuite).
- **Sauvegardes / restauration** : non outillées dans le dépôt à ce jour.
- **Catalogue EchoRoam réel** : toujours non testé contre l'API réelle ; clé à configurer par canal sécurisé (jamais depuis une capture d'écran), wallet USD à recharger avant tout achat.
- **Juridique** : textes brouillons non validés, placeholders `[[À CONFIRMER : …]]` inchangés.

## Plan de retour arrière

Le code Node/SQLite local et l’entrée Vercel restent fonctionnels (`src/db-node.js`, `server.js`, `src/runtime.js`) : en cas d’abandon de Cloudflare, la branche `main` précédente continue de tourner. Les données du DO sont dans un stockage SQLite Cloudflare ; aucune migration automatique vers un fichier local n’est prévue (export manuel à définir si le déploiement devient réel).
