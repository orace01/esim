# Consolidation finale SEO — clôture de la passe du 2026-12-19 (B-15)

- **Date** : 2026-12-19.
- **Rôle exécuté** : « coordinateur-seo » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/coordinateur-seo.md` (exécution séquentielle
  du rôle, **sans prétendre être un subagent natif de cet id**) ; consolidation finale
  de la mission `/seo`, séquentielle après les agents 2 à 8a (technique, analyste,
  mots-clés, contenu, maillage, autorité, local).
- **Cadrage du propriétaire respecté** : lecture de consolidation puis **action
  documentaire uniquement** dans le rôle (le présent rapport, annotations additives au
  backlog, section État de la mémoire, 1 décision + 1 apprentissage nouveaux). **Aucun
  déploiement, aucun commit, aucune modification de code/site, aucune action externe,
  aucun secret.** Périmètre de la passe : uniquement ce qui ne dépend pas du nom de
  domaine définitif (toujours pas choisi) — tout le différé-domaine est listé comme
  différé, jamais présenté comme fait.
- **Preuve de consolidation produite ce jour** : sondes HTTP anonymes de recette
  (~19:26 UTC, `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248`, le
  `--resolve` ne change ni l'hôte ni le `Host`) + relance `npm test` par le
  coordinateur : **55/55 verts**, arbre de travail propre après test. Ces deux preuves
  priment sur les mentions « non déployé » des rapports de lot (voir §2, arbitrage A1).

## 1. Conclusion principale

La passe a fermé tous les blocages **indépendants du domaine** qui étaient démontrables
le 2026-12-19 : l'hôte temporaire est en opt-out d'indexation, les pages légales
brouillon sont en `noindex`, canonicals/sitemap/facettes/normalisation sont en place et
**servis en ligne**, les gabarits publics ont des metas/titres propres et un JSON-LD
fidèle, et la vitrine d'accueil est curatoriale. Le site reste volontairement
**non indexable sur workers.dev** tant que le domaine définitif n'est pas choisi.

Il ne reste donc, en tête de liste, que des actions que la passe n'avait pas le droit
de faire : **choisir le domaine et basculer** (canonicals définitives, GSC, analytics),
**finaliser le juridique** (B-02), **exécuter les fusions du catalogue** (B-07, après
lecture de la base), et **prouver une transaction réelle** (recharge wallet + commande
test). Aucune métrique de trafic, position ou conversion n'est affirmée : aucune source
(GSC, analytics, logs) n'existait pendant la passe.

## 2. Synthèse dédupliquée — état initial, points faibles, arbitrages

### 2.1 État initial (rappel sourcé, sans recopier les rapports)

Le site du 2026-12-19 ~19:01 UTC (`2026-12-19-etat-initial.md:13-18,88-108`) était
servi en réel, SSR lisible sans JS, statuts corrects, pages privées en `noindex`
— et porteur de 3 blocages P0/P1 avant toute ouverture à l'indexation :
(1) hôte workers.dev pleinement indexable (`SEO-COORD-01`, `etat-initial.md:133-143`) ;
(2) 7 pages légales publiques brouillons indexables avec placeholders visibles et
hébergeur faux (`SEO-COORD-02`, `:145-155`) ; (3) aucune source de mesure
(`SEO-COORD-07`, `:199-208`). S'y ajoutaient, en P1 : pas de sitemap (03), pas de
canonical (04), facettes/recherche indexables (05), 26 groupes de doublons d'entités
aux noms identiques (06, `:187-197`).

### 2.2 Points faibles consolidés (dédupliqués, preuve + dossier source)

| # | Point faible (cause unique) | Preuves convergentes (agent · rapport · date) | Gravité initiale |
|---|---|---|---|
| W1 | Indexabilité de l'hôte temporaire sans domaine | État initial `SEO-COORD-01` ; technique B-01 (`technique-fondations.md:84-97`) ; revérifié en réel par l'analyste (~19:11 UTC, `analyste-pilotage.md:33`), la stratégie (`strategie-mots-cles.md:16-19`) et l'off-page (`autorite-offpage.md:33-37`) | P0 |
| W2 | Légal brouillon publié et indexable (55 placeholders, hébergeur faux, « Stripe » périmé) | État initial `SEO-COORD-02` (`public.js:309`, `generated.js:9-15`, comptages 11/11/12/1/5/2/13) ; contenu §3 (`contenu-onpage-geo.md:170-201`) ; local F2/F6 (`local.md:43,47`) | P0 |
| W3 | Absence de sitemap, canonical, OG (gabarit unique) | État initial 03/04/12 ; inventaire technique B-00b (`technique-fondations.md:35-58`, aucun écart de fond) | P1 |
| W4 | Facettes et recherche dupliquées/indexables (`?q`, `?region`, `?tri`) | État initial 05 ; technique tableau canonical (`technique-fondations.md:113-125`) ; STRATÉGIE avis B-03 (`strategie-mots-cles.md:437-485`) | P1 |
| W5 | Doublons d'entités : A 26 groupes noms identiques, B 69 paires FR/EN, C 47 bundles/7 grappes, D 105 singletons (population utile ≈225–235) | État initial 06 (26 groupes) ; recomptage complet stratégie §1–2 (342 slugs, 8 597 offres aux cartes, 142 slugs sans code) ; validation contenu §4 (identité éditoriale A/B, jeux d'offres distincts) | P1 |
| W6 | Aucune mesure : ni GSC, ni analytics, logs non consultés, base DO non lue | État initial §2.2 ; analyste §1 S1–S7 (`analyste-pilotage.md:28-42`) | P1 (lot 0) |
| W7 | Normalisation d'URL : HEAD 404, slash final 404, `//` = accueil 200 | État initial 08 (`app.js:308`, `:554`) ; technique B-06 (`technique-fondations.md:142-155`) | P2 |
| W8 | Cache `no-store` uniforme + liste monolithique 271 Ko ; aucun CWV mesuré | État initial 09 ; technique B-10, proposition seule (`technique-fondations.md:165-179`) | P2 |
| W9 | Metas génériques/dupliquées, FR en dur en session EN | État initial 10 ; contenu §2 (`contenu-onpage-geo.md:119-166`) | P2 |
| W10 | « Populaires » = tri alphabétique déguisé (`is_popular=0` en sync) | État initial 11 (`sync-echoroam.js:311`) ; maillage §2.1 (ordre réel alphabétique confirmé) | P2 |
| W11 | Aucune donnée structurée sur les gabarits à valeur | État initial 12 ; contenu §1 (JSON-LD construit en local, égalité stricte aux données servies) | P2 |
| W12 | Orpheline `/legal/dpa`, robots sans `Sitemap:`, favicon 204, HSTS absent | État initial 13/14 ; maillage §1/§3.2 (dpa maintenue volontaire) ; technique B-11 partiel (`technique-fondations.md:157-163`) | P3 |
| W13 | Autorité off-page non mesurable (pas de domaine, pas d'outil de liens) | Off-page §1 (`autorite-offpage.md:44-62`) : profil **non mesuré**, ni affirmé ni nié | P3 prep. |
| W14 | Local : aucun établissement constaté | Local F1–F7 (`local.md:42-48`) : vente en ligne dématérialisée, H-001 non levé | N/A |

### 2.3 Arbitrages des contradictions entre agents (signalées, non lissées)

- **A1 — « Non déployé » des rapports de lot vs réalité en ligne.** Les rapports
  technique (`technique-fondations.md:8-12`), contenu (`contenu-onpage-geo.md:13-16`)
  et maillage (`maillage-interne.md:16-19,233`) affirment chacun n'avoir rien déployé —
  vrai **au moment de leur rédaction**. Les lots suivants et la recette de consolidation
  prouvent le contraire pour l'état final : sondes du 2026-12-19 (~19:26 UTC) —
  `x-robots-tag: noindex, nofollow` sur `/`, `/destinations`, `/esim/japon` ;
  canonicals workers.dev ; `/sitemap.xml` 200 (345 `<loc>`) ; robots.txt avec ligne
  `Sitemap:` ; `HEAD /` 200 sans corps ; `/destinations/` et `//destinations` → **308** ;
  JSON-LD Product/BreadcrumbList/FAQPage sur `/esim/japon` (144 offres, 1re offre
  `3.90 EUR`) ; accueil = les 12 curatoriales dans l'ordre ; metas FR **et EN**
  localisées (`eSIM Japan — data plans`, JSON-LD EN en EUR de base) ; légal en meta
  `noindex` avec hébergeur Cloudflare corrigé. Commits corrélés : `a110c81` (contenu +
  facettes région), `742af6e` (maillage), `0a7e6e8` (local). **Arbitrage : les preuves
  HTTP postérieures priment ; le registre (§3) classe ces items LIVRÉ, avec la mention
  « déployé par l'orchestrateur entre les lots, revérifié à la consolidation ».**
- **A2 — B-03 facettes `region=`.** Trois états dans les rapports : canonical
  auto-référente **provisoire** (technique, `technique-fondations.md:119`) → avis
  `noindex,follow` + canonical `/destinations` (stratégie, `strategie-mots-cles.md:439-443`)
  → contenu §2 « implémentation … non fait ici » (`contenu-onpage-geo.md:164-166`) →
  maillage « déjà en `noindex,follow` » (`maillage-interne.md:23-25`). Le code tranche :
  `robots: q || region ? 'noindex, follow'` (`app/src/app.js:712`, commit `a110c81`
  « facettes région en noindex ») et la sonde réelle `?region=Asie` sert bien la meta
  `noindex, follow` + canonical `/destinations`. **Arbitrage : l'avis mots-clés est
  implémenté et déployé ; la phrase du contenu §2 est périmée par le commit du même lot.**
  Tension résiduelle assumée : la meta région devenue distincte (B-08) ne rouvre pas
  B-03 — la facette reste une vue de navigation dupliquée, sans prix ni contenu propre.
- **A3 — `is_popular`.** L'état initial inférait « aucun `is_popular≠0` » du code seul
  (DO non lue, `etat-initial.md:244-250`) ; le maillage nuance : les reprises conservent
  le flag (`maillage-interne.md:105-116`). **Arbitrage : on retient le fait observé
  (ordre alphabétique servi en production), pas une énumération des flags en base.**
  La sélection curatoriale B-12 prime désormais sur le flag pour l'affichage.
- **A4 — Titre EN.** L'analyste observait un `<title>` construit sur `name_fr` même en
  session EN (`analyste-pilotage.md:184-188`, avant le lot contenu) ; la sonde de
  consolidation en session EN sert `eSIM Japan — data plans — TrekSIM`. **Arbitrage :
  observation de l'analyste exacte à sa date, superseded par B-08 déployé.**
- **A5 — Primaire Europe C1.** Le maillage met `europe-30-areas` en vitrine comme
  primaire C1 **provisoire** (`maillage-interne.md:155`) alors que la stratégie conditionne
  le choix 30 vs 40 areas aux couvertures réelles non vérifiées
  (`strategie-mots-cles.md:266-272`). **Non tranché :** un seul bundle Europe est exposé
  (zéro doublon de grappe propagé), mais la primalité reste à confirmer au mandat fusion
  sur lecture de base. Signalé au lot D du plan (§4), pas lissé.
- **A6 — Comptes `65` offres.** 15 slugs affichent exactement 65 offres (stratégie
  §1.2/§2.3) : hypothèse forte de plafond amont, non confirmée (base DO non lue).
  Aucune décision C ne doit reposer sur ces comptes avant le contrôle base du lot D.

## 3. Registre final B-00a → B-15

Règle de comptage : **un statut principal par item** (17 items) ; les sous-composantes
livrées/différées d'un même item sont détaillées dans « Preuve / reste ». Catégories :
`LIVRÉ` (déployé et vérifié en ligne ; pour B-00b/B-15 : livrable documentaire clos,
aucun déploiement requis), `LIVRÉ EN LOCAL EN ATTENTE DE DÉPLOIEMENT`,
`DOCUMENTÉ-PROPOSÉ`, `DIFFÉRÉ-DOMAINE`, `BLOQUÉ-PROPRIÉTAIRE`, `NON APPLICABLE`.

| Item | Statut principal | Preuve (réelle, datée) | Reste / condition |
|---|---|---|---|
| B-00a | DOCUMENTÉ-PROPOSÉ | Plan de mesure livré : `2026-12-19-analyste-pilotage.md` §1–4 (sources S1–S7, événements serveur, baseline 28 j, seuils proposés) | Instrumentation + GSC + analytics : différés domaine + mandat (§4 lot C) |
| B-00b | LIVRÉ | Inventaire clos : `technique-fondations.md:19-74` (342 slugs, écarts vs état initial = aucun de fond) ; recoupé par stratégie (345 `<loc>`) et maillage (crawl 14 pages) | — |
| B-01 | LIVRÉ | Mécanisme Host + recette consolidation : `x-robots-tag: noindex, nofollow` sur HTML workers.dev, absent sur `/robots.txt` et `/sitemap.xml` ; tests `seo-fondations.test.js` | Sur le domaine définitif, le signal disparaît automatiquement (par Host) — à revérifier à la bascule |
| B-02 | BLOQUÉ-PROPRIÉTAIRE | Sous-parties livrées en ligne : légal en meta `noindex,nofollow` (7 pages, recette), hébergeur Cloudflare corrigé (mentions/confidentialité/dpa, sonde consolidation) ; 55 placeholders toujours présents, « Stripe » toujours dans la confidentialité | Finalisation juridique complète (identité, pays, adresse, contacts, médiateur, sous-traitants §`contenu-onpage-geo.md:191-201`) + décision footer dpa/cookies/usage — **propriétaire/juriste** |
| B-03 | LIVRÉ | `app.js:712` (`q \|\| region` → `noindex, follow`) ; sondes : `?q=Japon` et `?region=Asie` en meta `noindex, follow` + canonical `/destinations` (recette §2-A2) | Réexamen seulement avec contenu propre/région sur taxonomie post-fusions |
| B-04 | LIVRÉ | Canonicals par gabarit depuis `config.appUrl` servies en ligne (`/`, `/esim/japon`, `/contact`, `/destinations`) ; aucune canonical sur le privé `noindex` (tests) | **Valeurs définitives différées au domaine** (bascule `APP_URL`) |
| B-05 | LIVRÉ | `GET /sitemap.xml` 200 en ligne, 345 `<loc>` (342 destinations + 3 fixes), `lastmod` = `updated_at` réels (`technique-fondations.md:127-140`) | **Soumission différée au domaine** ; population à régénérer après fusions B-07 |
| B-06 | LIVRÉ | Recette : `HEAD /` 200/0 octet ; `/destinations/`, `/esim/japon/`, `//destinations` → 308 vers la forme canonique ; `/api/*` inchangé (tests) | — |
| B-07 | DIFFÉRÉ-DOMAINE | Registre livré : A 26 groupes/52, B 69/138, C 47 en 7 grappes, D 105 (`strategie-mots-cles.md` §1–2) ; validation contenu §4 (fusions avec ingestion, jamais suppression sèche) | **Fusions + 301 + retrait sitemap/cartes différés** (lecture base DO, validation technique+contenu, §4 lot D) ; prérequis ouverts : overlap SKU, plafond-65, règle anti-doublon sync |
| B-08 | LIVRÉ | Metas/titres par intention FR+EN servis en ligne (sonde EN : `eSIM Japan — data plans`, prix converti, validités réelles) ; tests d'absence de placeholder | Résumés en base des 342 destinations **non relus** (lot contenu au mandat fusion) ; titres bundles EN à retraduire |
| B-09 | LIVRÉ | JSON-LD `@graph` en ligne sur `/esim/japon` : Product (144 Offer EUR de base), BreadcrumbList = fil visible, FAQPage = Q/R affichées ; zéro avis inventé ; tests d'égalité stricte | URL absolues définitives au domaine (`config.appUrl` suit) ; surveiller l'écart prix visible converti vs EUR déclaré en session devise ≠ EUR |
| B-10 | DOCUMENTÉ-PROPOSÉ | Proposition documentée seule (`technique-fondations.md:165-179`) ; aucun `Cache-Control` modifié (recette : HTML toujours `no-store`) | Lot cache ultérieur : anonymes vérifiés sans cookie seulement, jamais le privé/session |
| B-11 | DOCUMENTÉ-PROPOSÉ | Partiel livré en ligne : ligne `Sitemap:` dans robots.txt (recette). Non fait, constaté : favicon 204 sans `<link rel="icon">`, HSTS absent | Favicon (identité validée) + HSTS (domaine définitif) |
| B-12 | LIVRÉ | Recette : accueil = 12 curatoriales exactes (`CURATED_DESTINATION_SLUGS`, `orders.js:20`), `/destinations` par défaut idem ; graphe : 342 fiches ≤ profondeur 2, 6 related/fiche, aucune orpheline hors `/legal/dpa` volontaire ; ancres FR+EN corrigées (footer « Contacter le support » en ligne) | Re-crawl de contrôle post-fusions ; sort footer des légales à B-02 clos ; primaire C1 provisoire (A5) |
| B-13 | DIFFÉRÉ-DOMAINE | Préparation livrée : registre d'actifs + 19 cibles FR + garde-fous + procédure 7 portes (`autorite-offpage.md` §1–5), état `noindex` revérifié | **Toute exécution différée au domaine** (portes §5.3 du rapport off-page) ; aucun outreach fait |
| B-14 | NON APPLICABLE | Constat motivé : `2026-12-19-local.md` §1–2 (aucun établissement F3, H-001 F2, aucune fiche F4) | Réactivation conditionnelle seulement (§4 lot G) |
| B-15 | LIVRÉ | Le présent rapport de consolidation + recette du 2026-12-19 (probes §2-A1, `npm test` 55/55 relancé par le coordinateur) | — |

**Comptage : LIVRÉ 10** (B-00b, B-01, B-03, B-04, B-05, B-06, B-08, B-09, B-12, B-15 —
dont 8 déployés et vérifiés en ligne, 2 livrables documentaires clos) ·
**LIVRÉ EN LOCAL EN ATTENTE DE DÉPLOIEMENT 0** (tous les lots locaux ont été déployés
par l'orchestrateur entre les agents et revérifiés en ligne à la consolidation) ·
**DOCUMENTÉ-PROPOSÉ 3** (B-00a, B-10, B-11) · **DIFFÉRÉ-DOMAINE 2** (B-07, B-13) ·
**BLOQUÉ-PROPRIÉTAIRE 1** (B-02) · **NON APPLICABLE 1** (B-14). Total : 17 items.

Vérifications HTTP de référence (recette de consolidation, 2026-12-19 ~19:26 UTC) :
`GET /` 200 + `x-robots-tag: noindex, nofollow` + canonical `…workers.dev/` ;
`GET /esim/japon` 200 + JSON-LD (144 offres `3.90 EUR`) ; `HEAD /` 200 ;
`/destinations?region=Asie` meta `noindex, follow` ; `/sitemap.xml` 200/345 `<loc>` ;
`/robots.txt` 200 avec `Sitemap:` ; `/legal/*` meta `noindex` + placeholders présents ;
`npm test` **55/55** (31 initiaux + 6 fondations + 7 contenu + 8 maillage + 3 autres,
relancé à la consolidation).

## 4. Plan par lots restants (ordonné)

Chaque lot : priorité, effort (énoncé qualitatif, aucune estimation chiffrée
inventée), dépendances, responsable, preuve attendue, mesure après action.

### Lot A — Déblocage domaine (décisions propriétaire, en tête)
- **A1 Choisir/réserver le domaine définitif, brancher la zone Cloudflare, basculer
  `APP_URL`** (`wrangler.jsonc:38`). Priorité P0 bloquante ; effort : décision +
  configuration. Responsable : propriétaire (+ technique pour la bascule).
  Débloque B-04 (valeurs), B-05 (soumission), B-13, instrumentation B-00a.
  Preuve : canonicals/sitemap/JSON-LD absolues sur le nouvel hôte, **sans**
  `x-robots-tag` sur ce Host (l'opt-out B-01 reste actif sur workers.dev) ;
  `/sitemap.xml` 200 sur le domaine. Mesure : sondes avant/après par gabarit (mêmes
  URL que la recette §3), journal d'annotations daté.
- **A2 Migration workers.dev → domaine** : inventaire des URL éventuellement indexées
  (GSC du domaine après création), 301 par correspondance, décision www/non-www +
  https forcée + **HSTS évalué** (B-11, jamais `includeSubDomains`/preload d'emblée).
  Responsable : technique. Preuve : matrice 301 testée, zéro perte de slug du sitemap.
- **A3 Propriété Search Console sur le domaine** (propriété de domaine, TXT DNS ;
  **jamais sur workers.dev**, cf. analyste §4.1), soumission de `sitemap.xml`,
  inspection d'un échantillon par gabarit + 1 doublon `-region` connu ; Bing Webmaster
  en option. Responsable : propriétaire (compte Google) + analyste pour la consignation.
  Preuve : propriété vérifiée, fuseau et premier jour de données consignés.
  Baseline T0 = activation complète (§5).

### Lot B — Finalisation juridique (B-02, bloqué-propriétaire)
Identité complète de l'éditeur (forme, capital, immatriculation, siège, pays — lève
H-001), TVA, e-mails, directeur de publication, droit applicable, médiateur,
juridictions, sous-traitants réels (paiement MePAYE déclaré — corriger la mention
« Stripe », eSIM, e-mail), transferts/conservations, seuils AUP/DPA, déclaration des
cookies langue/devise (1 an) dans la politique cookies. En parallèle : décision
footer pour `cookies`/`usage-acceptable`/`dpa`. Responsable : propriétaire/juriste,
relecture contenu. **Condition de levée du `noindex` légal et de toute promotion.**
Preuve : 7 HTML sans `[[À CONFIRMER`, bandeau retiré, puis retrait du `noindex` en lot
technique séparé testé.

### Lot C — Activation mesure (B-00a, mandat explicite requis)
Choix d'outil par le propriétaire (analyste §4.2 : Cloudflare Web Analytics ou
Plausible recommandés ; GA4 non recommandé), puis instrumentation §4.3 de l'analyste
(points de branchement datés : `page_view`/`destination_view`/`offer_selected`/
`checkout_begin` client ; `order_created`/`purchase_confirmed`/`fulfilled` **serveur**
depuis la base DO ; snapshot EUR figé à la commande ; audit `payment.initiated` à
ajouter ; attribution par session + catégorie de référent). **Contrainte préalable :
la CSP `script-src 'self'` bloque tout script tiers** — le technique doit amender la
CSP ou auto-héberger la sonde. Responsables : analyste (plan) + technique (code).
Preuve : commande de test staging de bout en bout avec comptages attendus à chaque
étape, zéro doublon sur rejeu webhook, zéro événement sur zones privées. **Aucune
baseline avant T0** (28 j, §5).

### Lot D — Fusions catalogue B-07 (mandat technique + contenu + mots-clés)
1. **Lecture seule de la base DO** (prérequis ouvert par tous les lots) : overlap SKU
   par paire A/B et grappe C, listes de pays couverts des bundles, nature du
   plafond-65, comptes « illimité ». 2. **Règle anti-doublon dans la sync EchoRoam**
   (rattachement au slug codé existant) — sinon le registre vieillit à chaque import.
3. Fusions **par vagues** (jamais en masse le jour de la bascule domaine) : ingestion
   des offres de la secondaire sur la primaire, résumé fusionné sans promesse inventée,
   prix « dès » recalculé, 301, retrait sitemap/cartes/related, retraduction FR des
   titres bundles survivants ; trancher la primaire Europe C1 (30 vs 40, arbitrage A5).
Responsable : mots-clés (registre) + contenu (résumés) + technique (exécution).
Preuve : registre de fusion daté par vague, HTML servi après coup (canonical unique,
sitemap = population attendue ≈225–235 destinations), tests verts. Mesure : à
fenêtres GSC comparables post-baseline, jamais d'attribution immédiate.

### Lot E — Preuve transactionnelle réelle (bloqué-propriétaire)
**Recharge du wallet EchoRoam** (déclaré à 0 USD par le propriétaire le 2026-12-19,
non revérifié dans cette passe) puis **commande test réelle de bout en bout**
(achat → `purchase_confirmed` → eSIM livrée). Précondition de toute affirmation de
conversion ; valide aussi S1 (source de vérité du lot C). Responsable : propriétaire.

### Lot F — Optimisations secondaires
B-10 cache : `Cache-Control: public, max-age=60` + ETag sur les seules réponses
anonymes vérifiées sans cookie de session (gabarits `/`, `/destinations` hors `q`,
`/esim/*`), suppression du cookie CSRF sur ces réponses, pagination/chargement
partiel de la liste ; mesures lab datées avant/après. B-11 restes : vrai favicon
(identité validée), sort de `/healthz`. Top-up et page comparative/guide d'installation
(F1–F5 off-page) : **lots produit/contenu séparés** — le top-up exige d'abord un
parcours public (`strategie-mots-cles.md:517`) ; l'angle Chine « sans VPN » exige une
preuve fournisseur de routage, jamais une allégation (§2.2/W5, stratégie §6).

### Lot G — Autorité et local (différés, portes fermées)
B-13 : suivre la procédure en 7 portes (`autorite-offpage.md:317-342`) — domaine →
bascule + fusions + B-02 clos → GSC/baseline liens → actifs F1–F5 validés → validation
propriétaire lot par lot → exécution sobre → mesure sans attribution fallacieuse.
B-14 : réactivation seulement si un établissement réel est confirmé par le propriétaire
(§4 du rapport local), jamais sur la seule base du catalogue destinations.

## 5. Plan permanent de surveillance (proposé, non activé)

Source : analyste §2.5–2.6 (`analyste-pilotage.md:138-168`). **Aucune tâche planifiée
n'est active** : ni ordonnanceur, ni alerte automatique n'ont été créés dans cette
passe ; l'activation est une décision du propriétaire (quotas/coût éventuels).

- **Hebdomadaire (léger)** : disponibilité `/healthz`, `/sitemap.xml` 200, robots.txt
  inchangé, canonicals d'un échantillon fixe de gabarits (mêmes sondes que la recette
  §3) ; quand le tracking existera : page_view de test.
- **Mensuelle (approfondie)** : GSC (clics/impressions/CTR/position moyenne agrégée,
  par page/requête/pays/appareil) mis en regard — définitions différentes, jamais
  égalité forcée — des sessions et conversions serveur par destination ; réconciliation
  `purchase_confirmed` (analytics) ↔ `payment.confirmed` (base DO) ; déclin,
  cannibalisation candidate (avec mots-clés/contenu) ; mise à jour du backlog.
- **À chaque release** : URL impactées, tests robots/canonical/sitemap/statuts sur le
  HTML servi, annotation datée (release/migration/incident/changement de mesure).
- **Trimestrielle** : qualité des données (doublons d'événements, sessions sans
  source), architecture des segments, révision des seuils.

**Seuils proposés — ce sont des seuils internes proposés au propriétaire, pas des
règles Google** (à recalibrer après la baseline réelle de 28 j post-T0`) :
disponibilité ≠200 sur 2 sondes consécutives ; clics GSC −30 % (7 j glissants vs
médiane des 28 j, seulement si ≥20 clics/sem. en baseline, après vérification d'un
éventuel retard GSC et des annotations) ; sessions organiques −35 % (7 j, tracking
validé d'abord) ; aucune alerte en % sur les achats tant que <10/fenêtre 28 j
(comptes bruts seulement) ; à T0+28 j, <90 % des URL du sitemap indexées → revue
technique ciblée par motif. Responsabilités : destinataire/responsable d'alerte à
désigner par le propriétaire à l'activation (lot C).

## 6. Ce que la passe n'a volontairement PAS fait — limites restantes

- **Domaine** : aucun domaine choisi/réservé/branché ; `APP_URL` inchangée
  (workers.dev) ; aucune canonical définitive, aucune migration 301, aucun HSTS.
- **Soumissions** : aucune propriété Search Console/Bing créée, aucun sitemap soumis,
  aucune demande d'indexation.
- **Instrumentation** : aucun analytics installé, aucun événement émis ; la CSP bloque
  toujours les scripts tiers ; `payment.initiated` toujours non journalisé.
- **Fusions** : aucune fusion/301/retrait de slug exécuté (B-07 différé) ; aucune
  règle anti-doublon ajoutée à la sync ; résumés en base non relus.
- **Externe** : aucun outreach, achat de lien, compte, fiche ou contact tiers (B-13/B-14).
- **Transactionnel** : aucune recharge, aucune commande réelle, aucun paiement ;
  le wallet à 0 USD et l'absence de vente restent des faits **déclarés par le
  propriétaire**, non revérifiés.
- **Accès toujours absents** : Search Console (pas de domaine), analytics (aucun
  traceur), logs Cloudflare (`wrangler tail`/dashboard jamais exercés), **base
  Durable Object jamais lue directement** (ni par cette consolidation ni par aucun
  lot — overlap SKU, couvertures, plafond-65 et flags `is_popular` restent donc
  ouverts), base locale absente, CWV lab/terrain non mesurés, SERP uniquement
  qualitative et non géolocalisée. Aucune métrique de trafic/position/indexation/
  conversion n'est affirmée nulle part dans cette consolidation.

## 7. À obtenir du propriétaire (décisions exactes, par ordre)

1. **Nom de domaine définitif** (+ réserve et accès zone Cloudflare) → débloque le lot A.
2. **Identité légale complète et pays d'établissement** (lève H-001 et B-02) + validation
   juriste des 7 textes ; corriger « Stripe » → prestataire réel.
3. **Choix d'outil analytics** (et coût éventuel) + autorisation du lot d'instrumentation.
4. **Recharge wallet EchoRoam + commande test réelle** (lot E).
5. **Mandat fusions B-07** (lecture base DO incluse) et, plus tard, activation de la
   surveillance (§5) avec destinataire d'alerte désigné.
