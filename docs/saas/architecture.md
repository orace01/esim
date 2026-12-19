# Architecture — TrekSIM (MVP)

> Statut : **implémenté et testé en local** (Node + Worker Cloudflare local) ; non déployé sur Cloudflare. Dernière mise à jour : 2026-12-19.
> Les fournisseurs réels (paiement MePAYE ou Stripe, eSIM Airalo ou EchoRoam) sont **codés et testés en fixtures, mais non configurés ni vérifiés contre un compte réel**. Seule la démo Vercel tourne en ligne avec MePAYE live et des eSIM simulées.

## 1. Vue d'ensemble

Application web monolithe **JavaScript ESM** (Node.js 24 ou Worker Cloudflare) sans étape de build applicatif :

- rendu **SSR HTML** côté serveur (fonctions de vues, échappement HTML systématique) ;
- base **SQLite** embarquée : `node:sqlite` (`DatabaseSync`) sur fichier `data/treksim.sqlite` en Node, ou stockage SQLite d’un **Durable Object** Cloudflare (`ctx.storage.sql`) via la façade `src/db-do.js` ;
- seul paquet runtime : `qrcode@1.5.4` (QR code en data URL PNG en Node, SVG en Worker faute de canvas) ;
- aucune dépendance front (JS navigateur minime : confirmation de remboursement, copie LPA, menu mobile — `public/static/app.js`) ;
- deux points d’entrée : `server.js` (HTTP Node/Vercel) et `src/worker.js` (Worker Cloudflare + DO, `wrangler.jsonc`).

```
Navigateur ──HTTP──> server.js (Node) ──┐
        ou ──TLS──> src/worker.js ──────┴──> src/app.js (routeur + middlewares de sécurité)
                                                      │
                                                      ├──> src/web/views/*  (SSR HTML)
                                                      ├──> src/services/*   (règles métier)
                                                      ├──> src/integrations/payment/*  (fixture | stripe | mepaye)
                                                      ├──> src/integrations/supplier/* (fixture | airalo | echoroam)
                                                      └──> db : node:sqlite (db-node.js) ou DO SQLite (db-do.js)
```

En Worker, un unique Durable Object (`TrekSimDO`, nom `treksim-main`) exécute tout le code applicatif synchrone ; les fichiers `/static/*` sont servis par les Workers Static Assets. Le schéma, les documents juridiques et les versions d’assets embarqués sont générés dans `src/generated.js` par `npm run build:content` (un test échoue si le fichier a divergé).

## 2. Choix d'architecture et alternatives écartées

| ID | Décision | Alternatives écartées | Raison | Réversible ? |
|---|---|---|---|---|
| D-002 | Node 24 ESM sans build, HTTP natif, SSR | Next.js, framework SPA, TypeScript avec build | Zéro chaîne de build, faible surface de dépendances, adapté à un MVP transactionnel court | oui (coût moyen) |
| D-003 | SQLite embarqué (`node:sqlite`) | PostgreSQL, service managé | Aucun serveur externe à provisionner, sauvegarde = fichier, testable en processus | oui (couche `src/db.js` isolée) |
| D-004 | Paiement par adaptateurs : `fixture` (démo), `stripe` et `mepaye` (production) | Paiement en dur chez un seul prestataire | Permet de développer sans compte ni dépense ; `fixture` interdit en production ; MePAYE retenu par le propriétaire (D-012) | oui |
| D-005 | Fournisseur eSIM par adaptateur : `fixture` (démo), `airalo` v2, `echoroam` Wholesale | Intégration directe d'un seul fournisseur | Le fournisseur réel dépend d'un compte partenaire ; EchoRoam retenu par le propriétaire le 19 déc. 2026 (D-014), Yesim abandonné | oui |
| D-006 | Sessions opaques en cookie HttpOnly + hash SHA-256 en base | JWT | Révocation immédiate, pas de secret de signature à gérer | oui |
| D-013 | Hébergement cible gratuit : **Cloudflare Workers + Durable Object SQLite** (singleton) | VPS payant, Vercel Hobby pour le commerce, Supabase Free, Workers + D1 | Offre gratuite respectée ; le DO SQLite offre 30 s de CPU/requête et une API SQLite synchrone compatible avec le code existant, alors que Workers Free seul (10 ms CPU) et D1 rendent `scrypt` et les transactions inutilisables | oui (entrée Node conservée) |
| D-014 | Fournisseur eSIM cible : **EchoRoam Wholesale** ; Yesim abandonné | Yesim Partner API, Airalo seul, eSIM Access direct | Choix explicite du propriétaire le 19 déc. 2026 ; API publique documentée (`echoroam.com/wholesale/docs`), catalogue et commande synchrones idempotents, wallet USD prépayé | oui (adaptateur isolé) |

### Contraintes de runtime vérifiées

- `node:sqlite` nécessite une version de Node exposant `DatabaseSync` (vérifié avec Node installé ; `package.json` exige `>=24.0.0`).
- Le serveur écoute `PORT` sur toutes interfaces par défaut ; aucun TLS applicatif (terminaison TLS attendue en amont en production).

## 3. Modèle de données (`src/schema.sql`)

| Table | Rôle | Données sensibles |
|---|---|---|
| `settings` | Paramètres applicatifs (source catalogue, taux FX, date de synchro) | non |
| `users` | Comptes clients et staff (`member`, `support`, `admin`) | e-mail, hash de mot de passe (scrypt) |
| `sessions` | Sessions actives (hash du jeton, expiration, IP hashée, user-agent tronqué) | hash de jeton |
| `destinations` | Destinations publiées (FR/EN, code pays, région, note de couverture, démo ou réelle) | non |
| `packages` | Offres par destination : données, durée, prix de vente EUR, coût fournisseur, **prix plancher**, SKU, statut | non |
| `orders` | Commandes : e-mail, offre, montant, devise, statut, référence publique, **token d'accès au suivi**, provider paiement | e-mail, token de suivi |
| `payments` | Paiements : provider, référence, statut, montant, devise | références prestataire |
| `payment_events` | Journal idempotent des événements webhook (provider + event_id unique, hash payload, signature valide) | non |
| `jobs` | File de travaux `provision_esim` (contrainte unique `order_id, type`) | non |
| `esims` | Livraison eSIM : **payload chiffré AES-256-GCM**, identifiants fournisseur | QR/LPA/ICCID chiffrés |
| `support_tickets` | Demandes d'aide liées ou non à une commande, statut, priorité | e-mail, message |
| `audit_logs` | Journal d'audit (acteur, rôle, action, entité, métadonnées JSON sans secrets) | non |

## 4. Parcours techniques

### 4.1 Achat invité / connecté

1. `GET /commande?offre=SKU` : vérifie que l'offre existe et est active, rend le formulaire (e-mail, case CGV, éventuelle session).
2. `POST /commande` : CSRF vérifié, validation e-mail + CGV, **prix relu côté serveur** depuis `packages` (jamais depuis le formulaire), création `orders` en `pending_payment`, puis `payments.initiatePayment`.
3. Redirection vers le fournisseur de paiement :
   - `fixture` (développement uniquement) : `/demo-paiement/:ref` ;
   - `stripe` : Checkout Session (`success_url` = `/order/:token`, `cancel_url`, `client_reference_id`, métadonnées `order_id`).
4. Après paiement confirmé : `settlePayment` met à jour `payments`/`orders` (`paid`), insère un job `provision_esim` `queued`, audite `payment.confirmed`.
5. Provisioning : `attemptProvisioning` passe la commande en `provisioning`, appelle le fournisseur (`findOrderByReference` puis `orderPackage`), chiffre la livraison, crée `esims`, passe la commande en `provisioned` ; en cas d'échec `provision_failed` + job `failed`. Idempotent (relance possible, pas de double livraison).
6. Affichage : `GET /order/:token` déchiffre la livraison à la demande, génère le QR code, affiche LPA/ICCID/instructions. La page est `noindex`.

### 4.2 Webhook Stripe (`POST /api/webhooks/stripe`)

- Corps brut conservé ; **aucune CSRF** ; signature `Stripe-Signature` HMAC-SHA256 avec tolérance 300 s.
- Idempotence via `payment_events (provider, event_id)` ; montant **et** devise comparés à la commande ; événements `checkout.session.completed` et `payment_intent.payment_failed` traités ; un événement déjà traité ou une commande déjà payée ne rejoue pas le provisioning.
- **Non testé contre Stripe** : uniquement testé en fixtures (signature valide/invalide, rejeu, montant altéré, expiration, ordre asynchrone).

### 4.3 Webhook MePAYE (`POST /api/webhooks/mepaye`)

- Page de paiement hébergée `pay.mepaye.com` ; création `POST /api/v1/payments` avec `Idempotency-Key` = identifiant de commande, montant en unités mineures (`order.total_cents`), devise de la commande (`EUR`), référence externe = référence de commande et `success_url` vers `/order/:token?paiement=retour`.
- Webhook brut sans CSRF, signature `X-Mepaye-Signature: sha256=<HMAC-SHA256>` vérifiée en temps constant sur le corps brut avant tout traitement.
- Le webhook n'est qu'un déclencheur : chaque notification ou retour client déclenche `GET /api/v1/payments/{id}`. Seul `payment_status = "paid"` livre, après contrôle de l'identifiant, de la référence, du montant et de la devise ; `pending` et les statuts inconnus restent en attente, un échec confirmé (`failed`, `cancelled`, `expired`) annule la commande. Un paiement `test` est refusé en production.
- Retour acheteur : `GET /order/:token` et `/compte/commandes/:id` interrogent MePAYE (au plus une fois toutes les 3 s par paiement) si la commande est encore en attente.
- Reprise : `npm run sync:mepaye` (`scripts/sync-mepaye.js`) interroge les paiements en attente ; `npm run process-jobs` reste nécessaire pour la préparation des eSIM. Les deux sont prévus pour une planification périodique.
- Remboursement : l'API publique MePAYE documentée n'expose pas d'endpoint de remboursement ; l'action admin est refusée explicitement (aucun changement d'état) et le remboursement se fait depuis le tableau de bord MePAYE.
- **Non testé contre MePAYE réel** : uniquement testé avec des fixtures et un faux fournisseur (signature, webhook pending/paid/failed, retour, reprise, montant altéré, mode test en production, remboursement bloqué).

### 4.4 Livraison eSIM EchoRoam (`SUPPLIER_PROVIDER=echoroam`)

- Client `src/integrations/supplier/echoroam.js`, base `https://echoroam.com/api/open/v1`, clé `wk_live_…` transmise uniquement en en-tête `Authorization: Bearer` (jamais dans l'URL ni les logs). Documentation officielle : `https://echoroam.com/wholesale/docs`. **Constat du 19 déc. 2026** : les requêtes sortantes des Workers vers `echoroam.com` sont bloquées en 403 par le pare-feu anti-bot d'EchoRoam (« Attention Required! »), y compris avec un User-Agent navigateur ; en production Cloudflare, `ECHOROAM_BASE_URL` pointe donc vers le relais Node authentifié `POST/GET /api/relay/echoroam/*` hébergé sur Vercel (`app/server.js`, jeton `X-Relay-Token`, clé EchoRoam côté Vercel), qui transmet tel quel à l'API officielle.
- Enveloppe systématique `{success, errorCode, errorMsg, obj}` ; codes amont traduits en `SUPPLIER_*` (`SUPPLIER_INSUFFICIENT_BALANCE`, `SUPPLIER_ORDER_NOT_FOUND`, `SUPPLIER_PRICE_EXCEEDED`, …), `401/403` → `SUPPLIER_AUTH_ERROR`.
- Catalogue : `POST /package/list` paginé (`pageNum`/`pageSize`, 1000 par page) ; prix en 1/10000 USD (`52900` = 5,29 USD), `volume` en octets, `duration`/`durationUnit` en jours, `dataType` 1 = total, 2 = journalier (tarif par jour × `periodNum`). Les destinations à un seul pays réutilisent les noms/slugs/régions FR du catalogue de démonstration par code ISO ; les passes régionaux sont déduits de `locationNetworkList`.
- Commande synchrone : `POST /esim/order/create` avec `packageCode` = `packages.supplier_package_id`, `transactionId` = référence de commande TrekSIM (idempotence), `periodNum` pour les journaliers et `maxPrice` en garde-fou lorsque le prix fournisseur USD est connu. Réponse `fulfilled` avec ICCID, `ac` (LPA), SM-DP+/code d'activation, APN, QR et lien d'installation fournisseur (conservés chiffrés).
- Reprise : EchoRoam ne documente pas de recherche par `transactionId` ; `findOrderByReference` renvoie donc `null` et la relance du job repasse par la commande avec la **même** `transactionId`, qui retourne la commande d'origine sans double débit. `POST /esim/query` (orderNo/orderId/iccid), `GET /balance`, les endpoints top-up et cancel sont aussi implémentés dans l'adaptateur, sans interface publique à ce stade.
- Webhook : `POST /api/webhooks/echoroam` (désactivé sans `ECHOROAM_WEBHOOK_SECRET`) vérifie `EchoRoam-Signature: t=…,v1=HMAC-SHA256(secret, "t.body")` (tolérance 300 s), répond aux `webhook.test`, et sur `esim.fulfilled` retrouve la commande locale (`transactionId`, puis `orderNo`/`orderId`/`iccid`) avant de relancer le provisioning idempotent — le payload n'est jamais cru sur parole.
- **Non testé contre l'API EchoRoam réelle** : la clé créée dans le tableau de bord ne doit jamais être collée dans une conversation ni dans le dépôt ; tests locaux avec réponses simulées (`tests/unit.test.js`, `tests/sync.test.js`, test d'intégration webhook). Le wallet doit être rechargé en USD avant toute commande réelle.

### 4.5 Reprise des commandes payées

- `scripts/process-jobs.js` : traite les jobs `queued`/`failed` et les commandes `paid`/`provision_failed` ; prévu pour cron/superviseur (non déployé).
- `GET /api/orders/:id/status` : statut public minimal d'une commande (sans données personnelles ni livraison).

### 4.6 Runtime Cloudflare Worker et Durable Object

- `src/worker.js` : bloque `/__internal/*` depuis Internet, transfère tout le reste au DO `treksim-main` ; le handler `scheduled` appelle en interne `/__internal/cron/jobs` et `/__internal/cron/mepaye` toutes les 5 minutes (`*/5 * * * *`) et `/__internal/cron/echoroam` chaque jour à 03:17 UTC (`17 3 * * *`).
- `src/durable.js` : à la première requête, charge la configuration depuis les bindings, exécute le schéma SQL sans `PRAGMA` (`SCHEMA_DO_SQL`), vérifie les garde-fous de production, crée fournisseur/paiement puis l’application via `createApp`. Adapte `Request` → `req/res` (`src/worker-http.js`) et utilise `ctx.waitUntil` pour les tâches d’arrière-plan (`pumpJobs`).
- `src/db-do.js` : `prepare().run/get/all`, `exec`, `transactionSync` ; `run()` renvoie `changes` et `lastInsertRowid` fiables via `SELECT changes()` / `last_insert_rowid()` ; les booléens ne sont jamais liés directement.
- **Bootstrap admin** : `POST /api/admin/bootstrap` (via le Worker) n’est actif que si le secret `ADMIN_BOOTSTRAP_TOKEN` est défini, exige `Authorization: Bearer <jeton>` (comparaison temps constant), refuse si un admin existe déjà (`409`) et journalise l’audit. Le secret doit être supprimé après usage.
- **Amorçage démo local uniquement** : `AUTO_SEED_DEMO=1` avec `SUPPLIER_PROVIDER=fixture` et hors production remplit `seedDemo` si la base est vide.
- Limites de l’offre gratuite et procédure : voir `docs/saas/deploiement-cloudflare.md`.

## 5. Sécurité

| Mesure | Implémentation | Preuve |
|---|---|---|
| Mots de passe | scrypt salé + comparaison temps constant | `tests/unit.test.js` |
| Sessions | jeton aléatoire 32 octets, hash SHA-256 en base, cookie `HttpOnly` `SameSite=Lax` `Secure` en production, TTL 30 j | `src/services/auth.js` |
| CSRF | double-submit cookie + champ caché `csrf`, obligation sur toutes les requêtes mutantes (hors webhook signé) | tests d'intégration |
| Authorization | `requireStaff` / `requireAdmin` sur `/admin/*` ; un `support` ne peut pas rembourser ni changer les prix/rôles | test back-office |
| Contrôle d'accès objet | `/compte/commandes/:id` vérifie le propriétaire ; `/order/:token` exige le jeton de capacité ; `/admin/commandes/:id` réservé staff | test isolation client |
| Chiffrement au repos | livraisons eSIM et instructions en AES-256-GCM avec clé base64 de 32 octets | test chiffrement |
| En-têtes | CSP stricte `default-src 'self'`, `script-src 'self'`, `frame-ancestors 'none'`, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: same-origin`, `Permissions-Policy` | `src/app.js` |
| Rate limiting | fenêtre fixe en mémoire : connexion/inscription, contact, checkout, admin | test rate limiting |
| Journalisation | logs JSON, sans payload eSIM ni mot de passe ; audit en base | `src/lib/logger.js` |
| Secrets | lus depuis l'environnement / `.env.local` ignoré par `.gitignore` ; `.env.example` sans valeur | `.gitignore` |
| Production | `validateRuntimeConfig` refuse `fixture` en prod, impose HTTPS, clés 32 octets, clés Stripe/Airalo/EchoRoam ou clés MePAYE (`mp_live_` et webhook) présentes | test garde-fous |

**Non fait** : audit OWASP ASVS formel, test d'intrusion, protection CSRF basée sur l'origine (`Origin`/`Referer` non vérifiés), en-têtes HSTS (à poser sur le terminateur TLS), rotation de session à l'élévation de privilèges (gérée à la connexion/déconnexion), limitation de débit distribuée, purge planifiée des sessions expirées (fonction `purgeExpiredSessions` présente, pas de cron).

## 6. Configuration et exploitation

Variables (voir `.env.example`) : `APP_ENV`, `PORT`, `APP_URL`, `DATABASE_PATH`, `APP_ENCRYPTION_KEY`, `PAYMENT_PROVIDER`, `ALLOW_FIXTURE_PAYMENTS`, `SUPPLIER_PROVIDER`, `TRUST_PROXY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `MEPAYE_API_KEY`, `MEPAYE_WEBHOOK_SECRET`, `MEPAYE_BASE_URL`, `AIRALO_CLIENT_ID`, `AIRALO_CLIENT_SECRET`, `AIRALO_BASE_URL`, `AIRALO_BRAND_SETTINGS_NAME`, `AIRALO_LANGUAGE`, `ECHOROAM_API_KEY`, `ECHOROAM_BASE_URL`, `ECHOROAM_WEBHOOK_SECRET`, `SUPPORT_EMAIL`, `LEGAL_CONTACT_EMAIL`. Spécifiques Worker local : `AUTO_SEED_DEMO`, `ADMIN_BOOTSTRAP_TOKEN` (`.dev.vars.example`).

- **Build de contenu** : `npm run build:content` régénère `src/generated.js` après modification de `src/schema.sql`, `legal/*.md` ou `public/static/*` (test de non-divergence inclus dans `npm test`).
- **Dev local Node** : `npm run seed:demo`, `npm run create-admin`, `npm start`.
- **Dev local Worker** : copier `.dev.vars.example` en `.dev.vars`, puis `npm run dev:worker` (`wrangler dev`, `http://127.0.0.1:8787`) ; `wrangler dev --test-scheduled` permet de tester les crons via `/__scheduled`.
- **Catalogue fournisseur Airalo** : `npm run sync:airalo` — exige les identifiants partenaires ; filtre data-only, conversion USD→EUR, respect du prix plancher ; testé en fixtures uniquement (`tests/sync.test.js`).
- **Catalogue fournisseur EchoRoam** : `npm run sync:echoroam` (`scripts/sync-echoroam.js`) — exige `ECHOROAM_API_KEY` ; importe `POST /package/list` paginé (pays et passes régionaux, forfaits totaux et journaliers), réutilise les destinations de démonstration par code pays, désactive les offres `fixture` **et des autres fournisseurs**, applique le prix plancher `max(coût EUR converti, prix public éventuel)` puis un prix de vente initial dynamique (`computeEchoRoamSalePriceCents` : coefficient le plus favorable entre taille de forfait — ≤3 Go ×2,3, ≤10 Go ×1,6, >10 Go ×1,45 — et niveau de coût — <3 € ×2,3, <8 € ×1,7, <15 € ×1,55, sinon ×1,4 — marge minimale en euros selon le coût, arrondi psychologique en ,90 €) et audite les ajustements ; un prix fixé manuellement au-dessus du conseillé n'est jamais abaissé ; option `--dry-run` ; testé en fixtures uniquement (`tests/sync.test.js`). Le script ne lance aucun appel sans clé.
- **Santé** : `GET /healthz` (`SELECT 1`), JSON sans détail.
- **Jobs** : `npm run process-jobs` à planifier (non fait).
- **Sauvegardes** : fichier SQLite + WAL ; aucune sauvegarde automatisée en place.
- **Migrations** : `schema.sql` est idempotent (`CREATE TABLE IF NOT EXISTS`) mais aucune migration versionnée ni procédure de rollback n'existe.

## 7. Topologies de déploiement (non déployées sur Cloudflare)

**Cible retenue par le propriétaire (gratuite) : Cloudflare Workers + Durable Object SQLite**

```
Internet ─TLS──> Worker treksim (workers.dev ou domaine)
                    ├── /static/* ──> Static Assets
                    ├── fetch ──> DO TrekSimDO « treksim-main » (SQLite persistant)
                    │                ├── app SSR + services + db-do.js
                    │                ├── /api/admin/bootstrap (secret jetable)
                    │                └── appels sortants MePAYE / EchoRoam
                    └── Cron Triggers ──> scheduled ──> DO (jobs + mepaye + echoroam)
```

- **Démo/essai local** : `wrangler dev` sans compte Cloudflare.
- **Production Cloudflare** : compte et authentification à faire par le propriétaire, secrets via `wrangler secret put`, détails et limites dans `docs/saas/deploiement-cloudflare.md`.
- **Option de repli Node** (conservée, non retenue pour la cible gratuite) : VPS/conteneur avec reverse proxy TLS, `node server.js`, SQLite sur volume persistant, cron `process-jobs`/`sync:mepaye`/`sync:echoroam`, `TRUST_PROXY=1` derrière proxy de confiance.
- **Démo Vercel actuelle** : reste une vitrine temporaire non fiable (SQLite `/tmp` éphémère), à ne pas utiliser pour vendre.

Points à trancher avant lancement : compte Cloudflare et authentification, domaine éventuel (les domaines personnalisés Cloudflare sont payants ; `*.workers.dev` est gratuit), sauvegardes/export du DO testés, supervision, envoi d'e-mails transactionnels, identité légale et textes juridiques validés, clé EchoRoam configurée par canal sécurisé, wallet USD rechargé et catalogue réel synchronisé, rotation des secrets MePAYE exposés.

## 8. Écarts connus et limites

- Aucun e-mail réel n'est envoyé (pas de réinitialisation de mot de passe, pas de confirmation de commande par e-mail) : le lien de suivi est affiché à l'écran après paiement.
- MePAYE : adaptateur, webhook signé, vérification serveur, retour client et reprise codés et testés en fixtures ; activé en live sur la démo Vercel le 19 déc. 2026 avec clé/webhook réels et eSIM encore simulées, sans aucun paiement réel déclenché ni vente lancée. La boutique MePAYE doit être en EUR et le webhook pointe actuellement vers `/api/webhooks/mepaye` sur l'URL de démo, à basculer vers le domaine final.
- Stripe : adaptateur conservé ; aucun appel réel effectué.
- Airalo : adaptateur et mapping codés et testés en fixtures (endpoints v2 : token, commande, recherche de commande, catalogue paginé) ; **aucun appel réel effectué**.
- EchoRoam : adaptateur, mappage catalogue/livraison, synchronisation et webhook signé codés et testés en fixtures (Wholesale API : `/package/list`, `/esim/order/create`, `/esim/query`, `/balance`, top-up/cancel dans l'adaptateur) ; **aucun appel réel effectué, catalogue non synchronisé, wallet non rechargé**. La livraison reste pilotée par le tunnel de commande ; le webhook ne sert qu'à relancer le provisioning idempotent. Yesim a été abandonné le 19 déc. 2026 (D-014) : son adaptateur et sa synchro ont été retirés du code.
- Pas de multi-tenant : application mono-organisation ; l'« isolation » testée est le contrôle d'accès objet client/staff.
- Pas de facturation PDF, pas d'export comptable, pas de gestion de litiges.
- Recherche/extraction : le catalogue de démonstration contient 196 destinations (pays et territoires, couverture alignée sur la liste publique de yesim.app/fr constatée le 2026-12-18) et 784 offres synthétiques (4 par destination).
- Cloudflare : code Worker/DO prêt et testé localement (`npm run test:e2e:worker`), **non déployé** (aucun compte authentifié) ; limites de l'offre gratuite, QR rendu en SVG dans le Worker, DO singleton et sauvegardes non outillées détaillés dans `deploiement-cloudflare.md`.
