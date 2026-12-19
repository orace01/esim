# Déploiement Vercel — état réel et limites

> Mis à jour le 2026-12-19 après déploiement du code MePAYE. Aucune dépense, aucun paiement réel, aucune publication juridique validée.

## État actuel : démo en ligne, pas boutique de production

- **URL** : https://esim-gamma-drab.vercel.app/
- **Projet Vercel** : `oraces-projects/esim` (racine du dépôt GitHub `orace01/esim`, branche `main`, Root Directory `app`, Node.js 26.x).
- **Dernier commit déployé** : `c4535d2` (`Garde le catalogue démo lorsque MePAYE est actif`).
- **Statut** : déploiement Vercel `Ready`, accessible publiquement.
- **Mode applicatif** : `APP_ENV=demo`, `PAYMENT_PROVIDER=mepaye` (paiement réel actif avec la clé live), `SUPPLIER_PROVIDER=fixture` (eSIM et catalogue de démonstration). Ce n'est **pas** le mode production applicatif : les garde-fous de `validateRuntimeConfig` et `assertCatalogAllowedInProduction` restent actifs et refuseraient le catalogue de démonstration et le fournisseur fixture si `APP_ENV=production`. Aucune vente n'est lancée ; une commande passée sur cette démo serait payée en réel pour une eSIM simulée — ne pas diffuser le lien comme boutique.

## Fournisseur eSIM EchoRoam (codé, non configuré)

Yesim a été abandonné le 19 déc. 2026 au profit d'EchoRoam Wholesale (D-014). L'adaptateur `SUPPLIER_PROVIDER=echoroam` et la synchronisation `npm run sync:echoroam` sont dans le dépôt et testés localement en fixtures, mais **aucune variable `ECHOROAM_*` n'est configurée dans Vercel** et le site en ligne reste sur `SUPPLIER_PROVIDER=fixture`. Aucun appel réel à `echoroam.com/api/open/v1` n'a été effectué. Pour basculer : créer la clé `wk_live_` dans le tableau de bord EchoRoam, la fournir par canal sécurisé (jamais collée en conversation ni copiée depuis une capture), recharger le wallet USD, lancer la synchronisation du catalogue sur une base persistante, puis passer `SUPPLIER_PROVIDER=echoroam` et `APP_ENV=production` (avec le domaine final et le webhook MePAYE mis à jour).

## Ce qui a été ajouté pour faire fonctionner Vercel

| Élément | Rôle |
|---|---|
| `app/server.js` (export default) | Point d'entrée serverless compatible Vercel ; réutilise `createRuntime({ autoSeedDemo: true })` et branché sur `createApp`. Le serveur HTTP local `main()` reste inchangé hors Vercel. |
| `app/src/runtime.js` | Initialisation partagée : validation de configuration, ouverture SQLite, amorçage du catalogue de démonstration si base vide, fournisseurs, application. |
| `app/vercel.json` | `functions["server.js"].includeFiles` inclut `src`, `scripts`, `legal`, `public` dans le bundle (chemins préfixés `app/` car le monorepo a `app/` comme Root Directory). |
| Cookies `Secure` | Actifs dès que `APP_URL` est en HTTPS (même hors `APP_ENV=production`), pour que session et CSRF fonctionnent correctement sur Vercel. |

Pourquoi pas d'`api/index.js` : le preset Node de Vercel choisit `app/server.js` comme entrypoint racine (« Using server.js as the root entrypoint »). L'adaptateur `api/` a été retiré après vérification du build.

## Variables d'environnement configurées dans Vercel (Production)

Valeurs stockées comme secrets Vercel, jamais dans le dépôt :

| Nom | Valeur / rôle |
|---|---|
| `APP_ENV` | `demo` |
| `APP_URL` | `https://esim-gamma-drab.vercel.app` |
| `DATABASE_PATH` | `/tmp/treksim.sqlite` (fichier éphémère de la fonction serverless) |
| `APP_ENCRYPTION_KEY` | clé aléatoire 32 octets base64 (générée pour Vercel, non affichée) |
| `PAYMENT_PROVIDER` | `mepaye` (live ; fournisseur de paiement réel) |
| `ALLOW_FIXTURE_PAYMENTS` | `1` |
| `SUPPLIER_PROVIDER` | `fixture` |
| `TRUST_PROXY` | `1` (nécessaire derrière le proxy Vercel pour IP/client et CSRF) |
| `MEPAYE_API_KEY` | clé live `mp_live_` ajoutée le 19 déc. 2026 (secret masqué, à renouveler) |
| `MEPAYE_BASE_URL` | `https://mepaye.com` |
| `MEPAYE_WEBHOOK_SECRET` | secret HMAC du webhook ajouté le 19 déc. 2026 (masqué, à renouveler) |

**MePAYE (actif en live sur la démo, eSIM encore simulées)** : l'adaptateur et le webhook `POST /api/webhooks/mepaye` sont déployés ; le webhook MePAYE pointe vers l'URL actuelle de la démo (`https://esim-gamma-drab.vercel.app/api/webhooks/mepaye`) avec `payment.succeeded` et `payment.failed`, **à remplacer par l'URL du domaine de production définitif**. `PAYMENT_PROVIDER=mepaye`, `MEPAYE_API_KEY`, `MEPAYE_WEBHOOK_SECRET` et `MEPAYE_BASE_URL` sont configurés dans Vercel Production : le webhook rejette les signatures absentes/invalides (`401`) et le parcours de paiement réel est actif. `APP_ENV` reste `demo` et `SUPPLIER_PROVIDER=fixture` : la livraison eSIM reste simulée et le catalogue de démonstration est conservé pour que le site fonctionne. Pour passer en production complète, il faudra le domaine définitif (HTTPS), la boutique en EUR, le KYC, les clés eSIM réelles (`ECHOROAM_API_KEY` ou clés Airalo), une base persistante, retirer `ALLOW_FIXTURE_PAYMENTS`, mettre `PAYMENT_PROVIDER=mepaye`, `SUPPLIER_PROVIDER=echoroam` (ou `airalo`) et `APP_ENV=production` avec un catalogue réel synchronisé.

## Vérifications effectuées sur l'URL publique

- `GET /healthz` → `200` `{"ok":true,"service":"treksim"}`.
- `/`, `/static/styles.css`, `/static/app.js`, `/destinations`, `/destinations?q=Japon`, `/esim/portugal`, `/legal/cgv`, `/legal/mentions-legales`, `/robots.txt`, `/contact`, `/connexion`, `/inscription` → `200`.
- Bandeau « Catalogue de démonstration » affiché ; 196 destinations, offres et prix de démo visibles ; `/legal/*` affiche bien « Version de travail » et les placeholders.
- Parcours invité complet testé en HTTP réel : commande `demo-portugal-1go-7j` (4,90 €) → page de paiement de démonstration → confirmation → page de suivi avec QR code et LPA simulé, réponse `noindex`.
- Inscription, compte connecté, déconnexion/reconnexion testés : cookies session/CSRF `Secure` + `HttpOnly`, pages accessibles.
- `/admin` non connecté redirige vers `/connexion?next=%2Fadmin` ; `/api/orders/invalide/status` → `404` JSON ; webhook Stripe en mode fixture → `404` ; webhook MePAYE sans signature → `401` (`invalid_signature`).
- En-têtes : CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, HSTS ; pas de `x-powered-by`.
- `npm test` → **31 pass / 0 fail** (code local ; la démo en ligne n'a pas été redéployée avec l'adaptateur EchoRoam).

## Limites importantes (ce n'est pas une production fiable)

1. **Persistance** : SQLite est dans `/tmp/treksim.sqlite`, propre à chaque instance et effacé aux redémarrages/cold starts. Comptes, commandes, sessions, tickets et audits peuvent disparaître ou ne pas être visibles d'une instance à l'autre. Le catalogue de démonstration est ré-amorcé automatiquement quand une instance démarre avec une base vide.
2. **Traitements asynchrones** : la relance `pumpJobs` par `setInterval` de `server.js` n'est pas utilisée en serverless ; le parcours démo confirme la commande en synchrone, mais les webhooks/relances de production ne sont pas fiabilisés.
3. **Paiements et eSIM réels** : MePAYE est actif en live avec clé et secret dans Vercel, mais les eSIM et le catalogue restent simulés (`SUPPLIER_PROVIDER=fixture`) et aucune vente n'est lancée. Une commande réelle serait débitée pour une eSIM de démonstration. Aucune clé EchoRoam ni Airalo configurée ; adaptateur EchoRoam codé et testé en local uniquement, catalogue non synchronisé, wallet non rechargé ; pas de vraie livraison possible.
4. **Juridique** : identité légale, domaine définitif, e-mail pro et validation des 7 documents absents ; les textes restent des brouillons avec `[[À CONFIRMER : …]]`.
5. **Back-office** : aucun compte admin n'a été créé sur Vercel ; l'accès admin reste fermé sans identifiants.
6. **Sauvegardes / supervision** : non configurables utilement avec `/tmp` ; aucune sauvegarde ni alerte en place.

## Pour passer à une vraie production

- **Option A (recommandée)** : héberger sur VPS/conteneur avec volume persistant pour SQLite, TLS, sauvegardes chiffrées hors site et restauration testée ; fournir les comptes Stripe/Airalo, l'identité légale et faire valider les documents.
- **Option B (rester sur Vercel)** : migrer vers une base managée (Turso/libSQL, PostgreSQL…) et refactorer les services synchrones en asynchrone ; déporter sessions/rate limiting et jobs/webhooks ; fournir les secrets réels et passer `APP_ENV=production`.

Tant que ces prérequis ne sont pas fournis et autorisés, l'URL Vercel reste une **démo publique**, pas une boutique opérationnelle.
