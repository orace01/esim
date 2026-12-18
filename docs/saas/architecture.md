# Architecture — TrekSIM (MVP)

> Statut : **implémenté et testé en local** ; non déployé. Dernière mise à jour : 2026-12-18.
> Les fournisseurs réels (paiement Stripe, eSIM Airalo) sont **codés mais non configurés ni vérifiés contre un compte réel**.

## 1. Vue d'ensemble

Application web monolithe **Node.js 24 ESM** sans étape de build :

- serveur HTTP natif (`node:http`) ;
- rendu **SSR HTML** côté serveur (fonctions de vues, échappement HTML systématique) ;
- base **SQLite** embarquée via `node:sqlite` (`DatabaseSync`), fichier `data/treksim.sqlite` ;
- seul paquet runtime : `qrcode@1.5.4` (génération du QR code en data URL) ;
- aucune dépendance front (JS navigateur minime : confirmation de remboursement, copie LPA, menu mobile — `public/app.js`).

```
Navigateur ──HTTP──> server.js ──> src/app.js (routeur + middlewares de sécurité)
                                      │
                                      ├──> src/web/views/*  (SSR HTML)
                                      ├──> src/services/*   (règles métier)
                                      ├──> src/integrations/payment/*  (fixture | stripe | mepaye bloqué)
                                      ├──> src/integrations/supplier/* (fixture | airalo)
                                      └──> node:sqlite (data/treksim.sqlite)
```

## 2. Choix d'architecture et alternatives écartées

| ID | Décision | Alternatives écartées | Raison | Réversible ? |
|---|---|---|---|---|
| D-002 | Node 24 ESM sans build, HTTP natif, SSR | Next.js, framework SPA, TypeScript avec build | Zéro chaîne de build, faible surface de dépendances, adapté à un MVP transactionnel court | oui (coût moyen) |
| D-003 | SQLite embarqué (`node:sqlite`) | PostgreSQL, service managé | Aucun serveur externe à provisionner, sauvegarde = fichier, testable en processus | oui (couche `src/db.js` isolée) |
| D-004 | Paiement par adaptateurs : `fixture` (démo), `stripe` (production), `mepaye` (bloqué) | Paiement en dur chez un seul prestataire | Permet de développer sans compte ni dépense ; `fixture` interdit en production | oui |
| D-005 | Fournisseur eSIM par adaptateur : `fixture` (démo), `airalo` v2 | Intégration directe d'un seul fournisseur | Le fournisseur réel dépend d'un compte partenaire non ouvert | oui |
| D-006 | Sessions opaques en cookie HttpOnly + hash SHA-256 en base | JWT | Révocation immédiate, pas de secret de signature à gérer | oui |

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

### 4.3 Reprise des commandes payées

- `scripts/process-jobs.js` : traite les jobs `queued`/`failed` et les commandes `paid`/`provision_failed` ; prévu pour cron/superviseur (non déployé).
- `GET /api/orders/:id/status` : statut public minimal d'une commande (sans données personnelles ni livraison).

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
| Production | `validateRuntimeConfig` refuse `fixture` en prod, impose HTTPS, clés 32 octets, clés Stripe/Airalo présentes, Mepaye explicite bloqué | test garde-fous |

**Non fait** : audit OWASP ASVS formel, test d'intrusion, protection CSRF basée sur l'origine (`Origin`/`Referer` non vérifiés), en-têtes HSTS (à poser sur le terminateur TLS), rotation de session à l'élévation de privilèges (gérée à la connexion/déconnexion), limitation de débit distribuée, purge planifiée des sessions expirées (fonction `purgeExpiredSessions` présente, pas de cron).

## 6. Configuration et exploitation

Variables (voir `.env.example`) : `APP_ENV`, `PORT`, `APP_URL`, `DATABASE_PATH`, `APP_ENCRYPTION_KEY`, `PAYMENT_PROVIDER`, `ALLOW_FIXTURE_PAYMENTS`, `SUPPLIER_PROVIDER`, `TRUST_PROXY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `AIRALO_CLIENT_ID`, `AIRALO_CLIENT_SECRET`, `AIRALO_BASE_URL`, `AIRALO_BRAND_SETTINGS_NAME`, `AIRALO_LANGUAGE`, `SUPPORT_EMAIL`, `LEGAL_CONTACT_EMAIL`.

- **Dev local** : `npm run seed:demo`, `npm run create-admin`, `npm start`.
- **Catalogue fournisseur** : `npm run sync:airalo` — exige les identifiants partenaires ; filtre data-only, conversion USD→EUR, respect du prix plancher ; testé en fixtures uniquement (`tests/sync.test.js`).
- **Santé** : `GET /healthz` (`SELECT 1`), JSON sans détail.
- **Jobs** : `npm run process-jobs` à planifier (non fait).
- **Sauvegardes** : fichier SQLite + WAL ; aucune sauvegarde automatisée en place.
- **Migrations** : `schema.sql` est idempotent (`CREATE TABLE IF NOT EXISTS`) mais aucune migration versionnée ni procédure de rollback n'existe.

## 7. Topologie de production cible (non déployée)

```
Internet ─TLS──> Reverse proxy / hébergeur (HSTS, redirection 443)
                     │  (TRUST_PROXY=1 si proxy de confiance)
                     └──> node server.js (APP_ENV=production, process unique)
                              ├── SQLite sur volume persistant sauvegardé
                              ├── cron process-jobs
                              ├── webhook Stripe ──> /api/webhooks/stripe
                              └── (option) e-mail transactionnel non implémenté
```

Points à trancher avant lancement : hébergement, domaine, TLS, sauvegardes testées, supervision, envoi d'e-mails transactionnels, identité légale et textes juridiques validés.

## 8. Écarts connus et limites

- Aucun e-mail réel n'est envoyé (pas de réinitialisation de mot de passe, pas de confirmation de commande par e-mail) : le lien de suivi est affiché à l'écran après paiement.
- Mepaye : adaptateur présent mais non fonctionnel, faute de documentation API de production et de compte marchand.
- Airalo : adaptateur et mapping codés et testés en fixtures (endpoints v2 : token, commande, recherche de commande, catalogue paginé) ; **aucun appel réel effectué**.
- Pas de multi-tenant : application mono-organisation ; l'« isolation » testée est le contrôle d'accès objet client/staff.
- Pas de facturation PDF, pas d'export comptable, pas de gestion de litiges.
- Recherche/extraction : le catalogue de démonstration contient 196 destinations (pays et territoires, couverture alignée sur la liste publique de yesim.app/fr constatée le 2026-12-18) et 784 offres synthétiques (4 par destination).
