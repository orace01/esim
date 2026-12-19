# SEO — Analyste de performance et pilotage (agent 3/8, B-00a + part mesure de B-15)

- **Date** : 2026-12-19.
- **Rôle exécuté** : « seo-analyste-pilotage » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-analyste-pilotage.md` (exécution
  séquentielle du rôle, **sans prétendre être un subagent natif de cet id**) ;
  sources lues : `2026-12-19-etat-initial.md` (constat SEO-COORD-07),
  `2026-12-19-backlog.md` (B-00a, B-15), `2026-12-19-technique-fondations.md`,
  `docs/seo/agent-memory/` (INDEX, decisions, learnings), code `app/src/app.js`,
  `app/src/web/views/layout.js`, `app/src/lib/{logger,currencies,i18n}.js`,
  `app/src/services/{orders,payments,provisioning}.js`, `app/src/schema.sql`,
  `app/wrangler.jsonc`, `docs/saas/deploiement-cloudflare.md`.
- **Cadrage du propriétaire respecté** : lecture puis action dans le seul périmètre
  indépendant du domaine définitif. **Aucun déploiement, aucun commit, aucune
  modification de code applicatif, aucune création de compte/propriété externe,
  aucun secret ni donnée personnelle.** Seuls des fichiers `docs/seo/**` sont
  écrits (ce rapport, notes additives datées au backlog B-00a/B-15, mémoire).
- **Contexte confirmé par le propriétaire le 2026-12-19** : production sur
  `https://treksim.treksim.workers.dev` (domaine définitif non choisi), catalogue
  réel 342 destinations, MePAYE production configurée (webhook vérifié), wallet
  EchoRoam à 0 USD (aucune vente réelle), sélecteur devises (8) et langue FR/EN
  nouvellement déployé, aucun outil de mesure installé. Les faits wallet/ventes
  sont **déclarés par le propriétaire** : la base de production n'a pas été lue
  ici (aucun accès dashboard/DO exercé), ils ne sont pas revérifiés.

## 1. Sources réellement accessibles aujourd'hui — constat, pas présomption

| # | Source | Accès effectif 2026-12-19 | Propriétaire / rétention / fuseau / délai | Couverture et définition réelles | Limites |
|---|---|---|---|---|---|
| S1 | Base Durable Object (SQLite) : `orders`, `payments`, `payment_events`, `audit_logs`, `jobs`, `esims` | Code lu ; **base de production non lue** (aucune requête exercée) | Application / stockage DO sans politique de purge trouvée dans le code lu ; horodatages ISO UTC (`app/src/db.js:3-4` `nowIso()`) ; temps réel à l'écriture | **Transactions uniquement** : `orders.status` de `pending_payment` à `provisioned` (`schema.sql:80`), `orders.currency`+`total_cents` (`:81-82`), `paid_at`/`provisioned_at` (`:96-97`) ; `payment_events` dédupliqué par `UNIQUE(provider,event_id)` (`:133`) ; `audit_logs` (`:174-184`) journalise `order.created` (`services/orders.js:128-130`), `payment.confirmed` (`services/payments.js:87-89`), `payment.init_failed` (`app.js:801-802`), `provisioning.succeeded/failed` (`services/provisioning.js:55,64`), remboursements (`payments.js:234-247`) | **Aucune visite, aucune page vue, aucun référent** : impossible d'attribuer une commande au canal organique. `orders` contient l'e-mail (`schema.sql:79`) : donnée personnelle, **à exclure** de tout outil analytics/export SEO |
| S2 | Logger applicatif (JSON sur `console.*`) | Code lu ; production non consultée | Application ; capté par Workers Logs/`wrangler tail` (`lib/logger.js:19-21`, `docs/saas/deploiement-cloudflare.md:103` « uniquement pendant la connexion, pas de rétention longue gratuite ») ; fuseau UTC du `ts` émis (`logger.js:18`) ; temps réel | Événements **techniques/erreurs uniquement** : webhooks invalides, provisioning, cron, échecs d'initiation paiement (ex. `app.js:499,535,550,571,796`). Rédaction des clés sensibles (`logger.js:1,10`). **Aucun appel de log par requête publique** trouvé dans les routes lues | Rétention courte non garantie ; pas un substitut à l'analytics (pas de page, pas de session) |
| S3 | Logs/observabilité hébergement Cloudflare (Workers Logs temps réel, dashboard) | **Non consultés** ; aucune session `wrangler tail`/dashboard exercée dans aucun lot à ce jour | Cloudflare ; rétention selon plan, non vérifiée ici | Potentiellement : requêtes, statuts, erreurs Worker. `wrangler.jsonc` ne déclare **aucune** section observabilité/analytics dans le fichier lu (seuls `workers_dev:true` `:34` et `APP_URL` `:38` relevés) ; l'hôte workers.dev n'est pas une zone de domaine personnalisé | Capacité exacte (zone analytics, Workers Logs rétention) **à constater à l'activation domaine**, pas affirmée ici |
| S4 | Probes HTTP anonymes (ce lot + lots 1–2) | Oui, GET uniquement : `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248` | Mesure ponctuelle de l'agent ; aucune conservation structurée au-delà des rapports `docs/seo/audit/` | Statuts HTTP, en-têtes, HTML brut, comptages de liens (342 destinations). Vérifié ce lot à ~19:11 UTC : `/esim/japon` 200 avec `x-robots-tag: noindex, nofollow` et canonical workers.dev (le lot technique local de l'agent 2 est donc **déployé en production** depuis l'état initial) ; **zéro traceur** dans le HTML (`gtag|plausible|matomo|umami|cloudflareinsights|beacon` = 0) ; `/robots.txt` et `/sitemap.xml` servis en 200 | Instantané, pas une série temporelle ; ne mesure ni trafic, ni indexation, ni CWV terrain |
| S5 | Dashboards MePAYE / EchoRoam | Non consultés (configuration déclarée par le propriétaire ; webhook MePAYE vérifié selon lui) | Prestataires ; délais/rétention hors dépôt | Miroir transactionnel déjà reflété en S1 via `payment_events`/webhooks (`app.js:542-575` MePAYE, `:579-653` EchoRoam) | Ne contiennent pas (à la connaissance du dépôt) le canal d'acquisition ; aucun identifiant de mesure SEO à y joindre sans instrumentation |
| S6 | Google Search Console | **Absent** : pas de domaine, pas de propriété, aucune consultation possible | Google ; délai de traitement et arrondis propres à l'outil (à documenter à l'activation) | — | Toute métrique impressions/clics/positions/requêtes est **inconnue** aujourd'hui |
| S7 | Analytics (GA4 ou alternative vie-privée) | **Absent confirmé** : `layout.js:25-26` n'émet que `/static/styles.css` et `/static/app.js` ; grep traceurs = 0 dans `app/` et dans le HTML réel échantillonné ; la politique de confidentialité générée l'affirme elle-même : « Aucun outil d'analyse d'audience » (`generated.js:11`) | — | — | Aucune session, page vue, événement ou conversion web n'est captable aujourd'hui |

**Conclusion de mesure** : aujourd'hui, seules les **transactions** (S1, si le
propriétaire nous y donne lecture) et des **instantanés techniques** (S4) sont
accessibles. Il n'existe **aucune baseline de trafic/visibilité** et aucune
attribution organique possible. Tout chiffre de trafic, position ou ROI SEO
serait inventé : il n'en est produit aucun dans ce rapport.

Écart relevé par rapport à l'état initial : SEO-COORD-01/03/04 sont corrigés en
production (opt-out Host workers.dev, canonicals, sitemap servis). Conséquence
mesure directe : créer une propriété Search Console sur workers.dev serait
**inutile** (hôte en `noindex` par construction) et créerait une fausse
baseline à migrer ensuite — l'activation est donc différée au domaine (§4).

## 2. Plan de mesure minimal, respectueux de la vie privée (à implémenter sous mandat ultérieur)

### 2.1 Principes directeurs

1. **Serveur = source de vérité pour l'argent** : achat et livraison ne se
   mesurent que depuis S1 (statuts), jamais depuis un événement client seul —
   le paiement part ensuite chez MePAYE (`app.js:807` redirection
   `checkout.redirectUrl`), donc un événement navigateur « achat » serait
   structurellement manquant ou doublé.
2. **Zéro donnée personnelle dans la mesure** : jamais d'e-mail, d'`user_id`,
   de jeton d'accès (`/order/:token`, `schema.sql:77`), d'IP complète, ni
   d'User-Agent brut. La jointure analytics↔commande se fait en interne par
   l'identifiant de commande, côté serveur uniquement.
3. **Sans cookie de mesure par défaut** : outil sans cookie (ou mode sans
   cookie activé), pas de fingerprinting, pas de pixel publicitaire,
   respect de `DoNotTrack` si l'outil choisi le permet. Tout cookie non
   essentiel ajouté à l'avenir exigera consentement préalable et mise à jour
   des politiques (les textes générés sont des brouillons, `generated.js:11-12`
   — finalisation juridique hors périmètre de ce lot, à charge du propriétaire/
   professionnel compétent ; aucun avis juridique n'est donné ici).
4. **Aucun événement sur les zones privées** : `/admin/*`, `/compte/*`,
   `/order/:token`, callbacks webhooks et polling statut
   (`app.js:657-667`) sont exclus de tout traceur (confidentialité + bruit).
5. **Bots exclus par défaut** : seuls les événements client émis par un
   navigateur humain (outil JS) ou les conversions serveur comptent ; les
   visites de crawl ne doivent jamais gonfler le trafic.

### 2.2 Événements à capter

Dimensions communes à tous les événements (valeurs par requête, voir §3 pour
les pièges) : `ts_utc`, `event_name`, `canonical_path` (sans query string,
sans préfixe langue/devise — ce sont des cookies, cf. §3), `template`
(accueil/liste/destination/commande/contact/légal), `lang_session`
(`fr`|`en`, résolue comme `ctx.lang`, `app.js:435`), `currency_session`
(code ISO résolu, `app.js:436`), `destination_slug` et `sku` quand la
page/offre les expose, `is_demo` (exclusion systématique des volumes réels).

| Événement | Déclencheur exact (point de branchement proposé, **non implémenté**) | Type | Définition de comptage |
|---|---|---|---|
| `page_view` | Rendu HTML public (`h.render` dans les helpers de réponse, `app.js:~320`) ou pageview natif de l'outil analytics, hors zones privées | Client/outil | 1 par chargement de page HTML 200 public, `canonical_path` normalisé ; les redirections de préférence `/langue/*`, `/devise*` (`app.js:471-486`) sont **exclues** (ce ne sont pas des lectures de contenu) |
| `destination_view` | `GET /esim/:slug` 200 uniquement (`app.js:710-730`, après `getDestinationBySlug` concluant) | Client/outil | Sous-ensemble de `page_view` avec `destination_slug` ; les 404 slug inconnu ne comptent pas |
| `search_results_view` (+ `q` tronquée à 80 car. comme le code, `app.js:682` ; `region`, `tri`) | `GET /destinations` avec `q`/`region`/`tri` (`app.js:681-708`) | Client/outil | Recherche interne : visualisation de résultats, jamais une page indexable (variantes `q` déjà en `noindex,follow`, `app.js:705`) |
| `offer_selected` | Événement `change` utilisateur sur les radios `[data-plan-input]` (`destination.js:80-82`, `public/static/app.js:229-232`) | Client | Changement **volontaire** uniquement : la sélection initiale automatique (`packages[0]`, `destination.js:70`, `app.js` statique `:232`) ne compte pas comme intention |
| `checkout_begin` | `GET /commande?offre=<sku>` 200 (`app.js:734-761`) | Client | Affichage du formulaire de commande pour un SKU valide ; distinct de `order_created` (abandon entre les deux = mesure de friction) |
| `order_created` | Création réussie dans `createOrder` (`services/orders.js:92,109-132`), déjà journalisée `order.created` (`:128-130`) | **Serveur** | 1 commande `pending_payment` créée, avec `sku`, `destination_slug`, `currency` (stockée `schema.sql:81`) — jamais l'e-mail |
| `payment_initiated` | Succès de `initiatePayment` (`services/payments.js:16-25`) — **non journalisé aujourd'hui** : ajout proposé sous mandat (audit `payment.initiated`) | **Serveur** | Checkout prestataire réellement ouvert |
| `purchase_confirmed` (**conversion primaire**) | Transition `newlyPaid` dans `settlePayment` (`services/payments.js:69-91`, audit `payment.confirmed` `:87-89`), dédupliquée par `payment_events` (`schema.sql:133`, `payments.js:43`) | **Serveur** | 1 commande payée (`orders.paid_at`, `schema.sql:96`), montant dans la devise de commande **et** snapshot EUR (§3) |
| `fulfilled` (**conversion livraison**) | `orders.status='provisioned'` + `provisioned_at` (`schema.sql:97`), audit `provisioning.succeeded` (`provisioning.js:55`) ; déclencheurs : pump interne ou webhook EchoRoam `esim.fulfilled` (`app.js:603,647`) | **Serveur** | eSIM réellement livrée ; échecs `provision_failed` comptés séparément comme garde-fou, jamais comme conversion |
| `payment_failed` / `refunded` | `markPaymentFailed` (`payments.js:96-108`), `order.refunded` (`payments.js:246-247`) | Serveur | Garde-fous uniquement |

### 2.3 Définitions des conversions organiques

- **Conversion primaire (achat)** : `purchase_confirmed` (serveur, S1).
- **Conversion livraison** : `fulfilled` — taux de livraison = livrées / confirmées.
- **Attribution organique (prospective, impossible aujourd'hui)** : une commande
  est dite « organique » si la **session** qui a créé la commande a pour
  premier référent un moteur de recherche (catégorie `google`/`bing`/autre,
  jamais l'URL complète ni ses paramètres sensibles) ou, après activation GSC
  et connexion analytics, si la source de session de l'outil est « organic
  search ». Proposition d'implémentation précise (§4.3) : à la première
  `page_view` de la session, stocker en `sessionStorage` (éphémère, onglet)
  la page d'atterrissage (`canonical_path`) et la **catégorie** du référent ;
  au `POST /commande`, transmettre ces deux champs en champs cachés →
  métadonnée d'audit de `order.created`. Fenêtre : **même session**
  (définition principale, honnête sans cookie persistant) ; toute fenêtre
  multi-sessions/multi-appareils exigerait un identifiant persistant rejeté
  au §2.1.3 — ne pas la promettre.
- **Proxy sans attribution** (en attendant §4) : volumes `order_created` /
  `purchase_confirmed` par `destination_slug` et domaine — un proxy
  explicitement nommé « commandes par destination », **jamais** présenté
  comme « ventes SEO » ni comme ROI.

### 2.4 Fenêtre de baseline

- **Aujourd'hui : aucune baseline de trafic n'existe** (S6/S7 absents, S1 à
  volume nul déclaré par le propriétaire). Ne pas fabriquer de « avant ».
- **Baseline proposée** : T0 = date d'activation complète sur le domaine
  définitif (GSC vérifiée + analytics actif + instrumentation §2.2 en
  production). Fenêtre = **28 premiers jours complets suivant T0**, en
  excluant les 7 premiers jours de rampe d'indexation/migration des calculs
  de tendance (les données restent conservées, annotées « rampe »). Toute
  comparaison ultérieure se fait à fenêtres complètes comparables (28 j vs
  28 j), jamais jour isolé contre jour isolé.
- Chaque changement SEO reçoit une **annotation datée** (fichier d'annotations
  proposé au lot de consolidation B-15, non créé ici) : release, migration,
  incident, changement de mesure — condition pour ne pas attribuer une
  variation à la mauvaise cause.

### 2.5 Seuils d'alerte proposés (propositions au propriétaire, **pas des règles Google**)

| Signal | Seuil proposé | Garde-fou avant d'alerter |
|---|---|---|
| Disponibilité technique (actif dès aujourd'hui, sans domaine) | `/healthz` ≠ 200, sitemap 404, ou `robots.txt` modifié sur 2 vérifications consécutives | Vérifier par une seconde sonde espacée ; comparer au dernier rapport |
| Clics GSC (après activation) | −30 % sur fenêtre glissante 7 j vs médiane des 28 j de baseline, **avec ≥ 20 clics/semaine** en baseline | Confirmer que GSC n'est pas en retard de données et qu'aucune migration/annotation n'explique la baisse ; segmenter impressions/CTR d'abord |
| Sessions organiques analytics (après activation) | −35 % sur 7 j glissants vs baseline, volume minimal à fixer au premier mois réel | **Valider le tracking d'abord** (événement test, CSP, outil en ligne) : une chute de mesure n'est pas une chute de trafic |
| `purchase_confirmed` | Aucune alerte en % tant que la baseline compte < 10 achats/fenêtre 28 j : rapporter les comptes bruts seulement | Volume trop faible = bruit ; ne pas conclure |
| Indexation (après activation domaine) | À T0+28 j : part des 342 URL du sitemap en statut « indexée » < 90 % → revue technique ciblée | Lire le motif GSC par URL échantillon, pas de conclusion globale sur un seul motif |

Tout seuil doit être **recalibré après la fenêtre de baseline réelle** et
assumé par le propriétaire (destinataire et responsable à désigner alors).

### 2.6 Routine de revue

- **Hebdomadaire (léger)** : disponibilité + sitemap/robots/canonical
  d'un échantillon fixe de gabarits (mêmes sondes que S4), contrôle que le
  tracking répond (page_view test), lecture des nouvelles alertes.
- **Mensuelle (approfondie)** : GSC (clics/impressions/CTR/position **moyenne
  agrégée**, par page/requête/pays/appareil) mis en regard — sans forcer
  l'égalité des totaux, définitions différentes — des sessions et conversions
  serveur par destination ; réconciliation `purchase_confirmed` (analytics)
  ↔ `payment.confirmed` (S1) ; pages en déclin, decay, cannibalisation
  (avec les agents mots-clés/contenu) ; mise à jour du backlog.
- **À chaque release** : liste des URL impactées, tests robots/canonical/
  sitemap/statuts sur le HTML servi, annotation de mesure.
- **Trimestrielle** : qualité des données (doublons d'événements, sessions
  sans source), architecture des segments, révision des seuils.
Cette routine alimente B-15 ; elle n'est **pas automatisée** dans ce lot
(aucun ordonnanceur activé, aucune tâche créée : décision du propriétaire
et quotas requis, cf. définition de l'agent § surveillance bimensuelle).

## 3. Dimensions langue/devise : segments à suivre et pièges de double comptage

Fait code vérifié : la langue et la devise sont des **préférences par cookie**
(`treksim_lang`, `treksim_currency`, `config.js:9-10`, durée 1 an à l'écriture
`app.js:476,481`), résolues par requête (`app.js:435-436` : cookie, sinon
`Accept-Language` pour la langue — `lib/i18n.js:6-10`). Les mêmes URL servent
donc toutes les variantes : vérifié en réel ce lot — avec cookies
`lang=en; currency=USD`, `/esim/japon` répond `html lang="en"`, prix en `$`,
**même canonical** `https://…/esim/japon`. Conséquences mesure :

1. **La langue n'est pas dans l'URL** : un futur GSC agrègera FR+EN sur la
   même URL canonique ; il est **interdit** de présenter les clics GSC comme
   « trafic FR » ou « trafic EN ». La dimension `lang_session` n'existe que
   côté analytics/serveur et décrit la *langue de session déclarée*, pas un
   marché prouvé. Noter aussi que le `<title>` destination reste construit
   sur `name_fr` (`app.js:724`) même en session EN (vérifié en réel :
   « eSIM Japon — forfaits data ») : la « version EN » indexable n'existe
   donc pas en l'état — arbitrage hreflang/URL localisées = agent technique
   + mots-clés, hors ce lot.
2. **La devise n'est pas dans l'URL non plus** : 8 codes (`lib/currencies.js:5-14`),
   catalogue en EUR de base (`packages.sale_price_cents`, `schema.sql:64`),
   conversion à l'affichage et à la commande (`orders.js:100-101`). Pièges :
   - **Ne jamais additionner des montants en devises différentes** (et encore
     moins des unités mineures : JPY/XOF ont 0 décimale, `currencies.js:10,12`).
   - **Ne jamais reconvertir un historique** avec le taux du jour : les taux
     sont modifiables en base (`currencies.js:35-49`) ; le plan impose donc,
     à l'implémentation, un **snapshot EUR figé à la création de commande**
     (`amount_eur_cents` + taux appliqué) pour agréger le revenu.
   - Rapporter : comptes et montants **par devise de session/commande** +
     total **EUR uniquement** via le snapshot.
3. **Exclure les routes de préférence** (`/langue/fr|en`, `/devise?…`,
   `app.js:471-486`, redirections immédiates) de tout comptage de pages :
   les compter gonflerait les vues et créerait de fausses « pages » FR/EN.
4. **Le personnel est forcé en FR** (`layout.js:12`) : les sessions staff
   doivent être exclues (ou segmentées `staff_excluded`) des volumes publics.
5. **Écart de documentation à corriger avant tout traceur** : les cookies
   langue/devise (1 an) ne figurent pas dans la politique cookies générée
   (`generated.js:12` ne liste que session/CSRF) — à faire corriger avec la
   finalisation juridique (agent contenu, propriétaire), pas par ce lot.
6. **Segments à suivre dès l'activation** : `lang_session × currency_session`
   en regard de chaque étape du tunnel (destination_view → offer_selected →
   checkout_begin → order_created → purchase_confirmed → fulfilled), par
   `destination_slug` et gabarit. Une chute concentrée sur un segment
   (ex. EN/USD) se traite comme un problème de segment, pas de site entier.

## 4. Activation différée au domaine — étapes exactes préparées (rien d'exécuté)

### 4.1 Search Console (propriété sur le domaine définitif uniquement)

1. Choisir/réserver le domaine ; brancher la zone Cloudflare ; basculer
   `APP_URL` (`wrangler.jsonc:38`) — canonicals/sitemap suivent
   automatiquement (mécanisme validé par l'agent technique).
2. GSC → ajouter une **propriété de domaine** (vérification DNS TXT dans la
   zone Cloudflare) plutôt qu'une propriété par préfixe d'URL : elle couvre
   www/non-www et sous-domaines et survit aux arbitrages d'hôte. Compte
   Google du propriétaire (jamais un compte créé par un agent).
3. Soumettre `https://<domaine>/sitemap.xml` (déjà généré, `app.js:426-432`),
   inspecter un échantillon d'URL par gabarit (accueil, liste, 2–3
   destinations dont un doublon `-region` connu), demander l'indexation
   **ciblée** seulement si une URL prioritaire n'est pas découverte.
4. Consigner dans le rapport de mesure : propriété, fuseau d'affichage,
   date de vérification, premier jour de données — et le retard de
   disponibilité observé (à constater, pas à présumer).
5. Optionnel ensuite : Bing Webmaster Tools (import GSC) pour un second
   regard moteurs. **À ne pas faire** : propriété sur workers.dev (§1).

### 4.2 Choix d'outil analytics (critères, aucune installation dans ce lot)

| Option | Points forts pour ce projet | Points de vigilance |
|---|---|---|
| **A. Cloudflare Web Analytics** (zone du domaine) | Sans cookie côté client, intégré à l'hébergeur, faible friction | Exige une zone de domaine (donc différé) ; événements personnalisés et export à vérifier à l'activation ; la sonde externe éventuelle doit passer la CSP actuelle (`script-src 'self'`, voir §4.4) |
| **B. Plausible** (hébergé ou auto-hébergé) | Sans cookie, simple, événements personnalisés, éditeur UE connu | Coût d'abonnement hébergé **à valider par le propriétaire** (aucune dépense autorisée ici) ; CSP à amender si script tiers |
| **C. Umami auto-hébergé** | Sans cookie possible, auto-hébergé (données chez nous), événements personnalisés | Exige un hébergement/maintenance propre (coût d'exploitation à assumer) ; même contrainte CSP/réseau |
| **D. Matomo auto-hébergé** | Le plus complet (rapports, SQL), sans cookie configurable | Plus lourd à opérer ; configuration « sans cookie » à vérifier explicitement |
| **E. GA4** | Gratuit, écosystème GSC natif | Traceurs/cookies et transferts à cadrer juridiquement, consentement probable, surdimensionné au stade actuel — **non recommandé** sauf décision inverse du propriétaire |

Critères de décision (à trancher par le propriétaire) : sans cookie réel,
hébergement des données acceptable, événements serveur/client ou API d'import
pour `purchase_confirmed`/`fulfilled`, export brut (CSV/SQL) pour
réconciliation avec S1, coût total à 342 pages/45k pages vues mensuelles
hypothétiques — **volumes qui restent à mesurer**, aucun ne doit être prix
sur une estimation inventée. Recommandation de l'analyste : **A ou B** au
lancement domaine (simplicité + vie privée), C/D si le besoin SQL arrive.

### 4.3 Instrumentation dans le code — proposition précise prête à implémenter

*Sous mandat ultérieur explicite uniquement (intégration + validation par
l'agent technique pour tout ce qui touche au rendu/aux URL). Aucune ligne
n'a été modifiée dans ce lot.*

| Point de branchement | Changement proposé | Garde-fous |
|---|---|---|
| `layout.js:25-26` (zone `<head>`) | Injecter le script de l'outil choisi **uniquement** en production, hors pages privées (le layout est commun : conditionner par gabarit/public), ou mieux : pageview natif de l'outil | CSP : le site sert `script-src 'self'; connect-src 'self'` (en-têtes `app.js:44-51`, vérifiés en réel) → tout script tiers sera **bloqué** tant que le technique n'amende pas la CSP ou n'auto-héberge/proxy la sonde en same-origin |
| `h.render` (`app.js:~320`) | Émettre `page_view`/`destination_view`/`search_results_view` avec les dimensions communes (§2.2), en n'incluant que les réponses publiques 200 | Exclure `/langue/*`, `/devise*`, admin/compte/order, erreurs ; exclure le staff |
| `destination.js:80-82` + `public/static/app.js:229-232` | Émettre `offer_selected` sur le `change` utilisateur uniquement | Ne pas émettre pour la sélection par défaut au chargement |
| `GET /commande` (`app.js:734`) | Émettre `checkout_begin` (client) | SKU invalide → 404, aucun événement |
| `POST /commande` → `createOrder` (`orders.js:92-132`) | Réceptionner `landing_path` + `referrer_category` (champs cachés remplis depuis `sessionStorage`, §2.3) → métadonnée d'audit `order.created` ; stocker le **snapshot EUR** (`amount_eur_cents`, taux) sur la commande | Valider les valeurs contre une liste fermée (catégories) ; aucune URL complète, aucun paramètre brut |
| `initiatePayment` (`payments.js:16`) | Journaliser `payment.initiated` en audit (transitions de statut) | Aucun identifiant prestataire sensible dans l'analytics ; jointure interne par commande |
| `settlePayment` (`payments.js:69`) | Émettre `purchase_confirmed` **uniquement** si `newlyPaid=true` (les rejeux webhook sont déjà absorbés par `payment_events`, `payments.js:43`) → envoi serveur à l'outil analytics (API) ou, à défaut d'API, comptage consolidé mensuel depuis S1 joint au rapport | Montant = devise commande + snapshot EUR ; jamais d'e-mail/jeton |
| `attemptProvisioning` (`provisioning.js:12-57`) | Émettre `fulfilled` sur `provisioning.succeeded` (`:55`) | Distinguer échec (`:64`) et livraison déjà existante (`:18-22`, ne pas recompter) |

Tests d'acceptation proposés pour ce futur lot : commande de test en
staging/fixture de bout en bout (vue → offre → checkout → commande → paiement
confirmé → livré) avec comptages attendus 1 à chaque étape ; rejeu webhook →
zéro doublon `purchase_confirmed` ; navigation preference FR⇄EN/EUR⇄USD →
zéro `page_view` parasite ; visite anonyme avec traceur bloqué → tunnels
serveur intacts.

### 4.4 Ce qui reste impossible avant le domaine (liste explicite, B-00a)

- Propriété Search Console et toute donnée impressions/clics/positions/requêtes.
- Analytics de zone Cloudflare (pas de zone) ; choix d'outil acté et installé.
- Attribution organique des conversions (aucun référent/session capté).
- Baseline de trafic et seuils chiffrés (les seuils du §2.5 sont des propositions).
- Distinction FR/EN et par devise dans les données moteurs (cookies, §3).
- Toute mesure CWV terrain (pas d'audience analytics ; lab_range = agent technique).

## 5. Exécuté vs différé

**Exécuté dans ce lot (documents uniquement)** : constat sourcé des accès (§1),
plan de mesure complet (§2), intégration des dimensions langue/devise (§3),
procédure d'activation différée GSC/analytics et proposition d'instrumentation
prête à implémenter (§4), notes additives au backlog et à la mémoire agent.

**Différé — dépendant du domaine** : création de la propriété GSC, choix et
installation de l'outil analytics, activation de l'instrumentation code,
fenêtre de baseline réelle, seuils recalibrés sur données.

**Différé — décision/mandat du propriétaire** : choix de l'outil (§4.2) et de
son coût éventuel, compte Google GSC, finalisation des politiques de
confidentialité/cookies (cookies langue/devise 1 an à déclarer), activation
d'une tâche de surveillance récurrente (quotas/ordonnanceur).

## 6. Limites de ce rapport

- Base de production et dashboards prestataires **non lus** : volumes de
  commandes réels non vérifiés ici (contexte propriétaire : aucune vente).
- Logs Cloudflare **non exercés** : la couverture exacte de S3 reste à
  constater à l'activation ; aucune affirmation de rétention au-delà de ce
  que le dépôt documente (`deploiement-cloudflare.md:103`).
- Aucune métrique de trafic, d'indexation ou de position n'est produite :
  les sources pour les mesurer n'existent pas encore (§1, S6/S7).
- Les points de branchement §4.3 sont des propositions datées sur le code
  du 2026-12-19 ; le lot d'implémentation devra les revérifier ligne à ligne.
