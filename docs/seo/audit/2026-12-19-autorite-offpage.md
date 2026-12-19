# SEO autorité off-page — préparation en attente de domaine (agent 7/8, B-13)

- **Date** : 2026-12-19.
- **Statut explicite : EN ATTENTE DE DOMAINE — préparation documentaire uniquement.**
- **Rôle exécuté** : « seo-autorite-offpage » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-autorite-offpage.md` (exécution
  séquentielle du rôle, **pas un subagent natif de cet id**) ; sources lues :
  `2026-12-19-etat-initial.md` (§5 différé-domaine, SEO-COORD-01/07),
  `2026-12-19-backlog.md` (B-13), rapports des agents 2 à 6
  (`technique-fondations`, `analyste-pilotage`, `strategie-mots-cles`
  [registre B-07, clusters §5–6], `contenu-onpage-geo`, `maillage-interne`
  [B-12]), mémoire `docs/seo/agent-memory/`.
- **Cadrage strict du propriétaire respecté** : le nom de domaine définitif
  n'est pas choisi. **Aucun outreach, aucun achat/échange de lien, aucun
  contact tiers, aucune création de compte/fiche, aucune soumission,
  aucune modification de code/site/déploiement, aucun commit.** Recherches
  web en lecture seule uniquement (aucune page de contact ouverte pour
  collecter une adresse, aucun message envoyé). Seuls fichiers écrits :
  `docs/seo/**` (ce rapport, note additive B-13 au backlog, mémoire).
- **Aucune métrique tiers inventée** : aucun trafic, DR/DA, position ni
  volume de recherche n'est affirmé pour le site ou pour une cible. Les
  seuls chiffres cités sont ceux mesurés dans le dépôt (comptes de pages/
  offres des agents 2–6) ou les formulations affichées par les sites
  eux-mêmes, citées comme telles avec date de consultation.

## 1. État actuel vérifiable (2026-12-19)

### 1.1 Aucun domaine définitif, hôte temporaire en noindex

- Le site est servi sur `https://treksim.treksim.workers.dev` (`APP_URL`
  temporaire, `app/wrangler.jsonc:34,38` ; état initial §2–3) ; le nom
  « TrekSIM » est un nom de travail non validé (`docs/seo/handoff-produit.md:10`).
- **Vérifié en réel dans ce lot** (GET anonymes `curl --resolve
  treksim.treksim.workers.dev:443:172.67.223.248`, 2026-12-19 ~19:23 UTC) :
  `GET /`, `GET /destinations`, `GET /esim/japon` → 200 avec en-tête
  **`x-robots-tag: noindex, nofollow`** (mécanisme Host du lot technique,
  B-01, déployé en production — corroboré par l'analyste §1-S4).
- Conséquence off-page directe : tout lien éditorial obtenu aujourd'hui
  pointerait vers une URL **noindex sur un hôte voué à être abandonné**.
  Il n'a donc aucune valeur durable et créerait un inventaire de liens à
  migrer. C'est la raison technique, en plus du cadrage, pour laquelle
  aucune action n'est exécutée dans ce lot (état initial §5.6).

### 1.2 Aucun profil de liens mesurable — et aucun outil accessible

| Source de données liens | État constaté 2026-12-19 | Preuve |
|---|---|---|
| Google Search Console (rapport liens) | **Aucun accès** : pas de domaine, pas de propriété connue, aucune consultation | État initial §2.2 ; analista §1-S6 ; handoff `:64` |
| Export de plateforme de backlinks (type Ahrefs/Majestic…) | **Aucun outil accessible ni export présent dans le dépôt** ; aucun abonnement/accès n'est consigné | Recherche `backlink\|outreach\|off-page` dans `docs/seo/**` : seules mentions = le différé B-13/§5.6 (3 occurrences), aucune donnée de liens |
| Mentions web / alertes de marque | **Aucune source configurée** (pas d'outil d'alerte consigné) | Mêmes recherches ; aucun traceur (`gtag\|plausible\|matomo` = 0 dans le HTML réel vérifié ce lot) |
| Logs / trafic référent | **Non consultés, non mesurables** (pas d'analytics, logger technique seul) | Analyste §1-S2/S3/S7 (B-00a) |
| CRM / historique d'outreach | **Aucun** : aucune action consignée dans le dépôt | Recherche ci-dessus ; backlog B-13 rédigé comme « à préparer » |

**Conclusion honnête, dans les deux sens** : ce lot ne peut affirmer ni
l'existence ni l'absence de liens entrants spontanés vers l'hôte
temporaire — ils sont **non mesurés**. Ce qui est établi : (a) aucune
action off-page n'est consignée ni préparée avant ce rapport dans les
sources du dépôt ; (b) aucun backlink, domaine référent, trafic référent
ou mention de marque n'est donc affirmé nulle part dans ce document ;
(c) la première mesure réelle d'un profil de liens exigera la propriété
Search Console sur le domaine définitif (§6), puis un échantillon validé
manuellement lien par lien (définition, §1–3) — pas un score tiers seul.

### 1.3 Ce qui n'est pas un actif off-page aujourd'hui

- Les 7 pages `/legal/*` : brouillons `noindex` (B-02 non clos, 55
  placeholders d'identité) — jamais à promouvoir.
- Les facettes `/destinations?region=` : `noindex,follow` + canonical
  `/destinations` (avis B-03) — vues de navigation, pas des cibles.
- Les slugs secondaires des paires A/B du registre B-07 (`*-region`,
  slugs EN sans code) : destinés à être absorbés par 301 après fusion
  des offres — y pointer un lien maintenant serait pointer vers une URL
  en voie de redirection (§2.3).
- Toute URL workers.dev, quelle qu'elle soit (§1.1).

## 2. Registre des actifs linkables — existants (pages réelles)

Critère retenu, sans volume inventé : une page n'entre ici que si les
agents amont ont démontré (i) une intention FR réelle en SERP qualitative
datée (stratégie §5 : « esim <pays> » = 1 page produit par pays ; « esim
europe/asie/afrique » = pages multipays), (ii) un jeu d'offres/prix réels
aux cartes (comptes du registre B-07, 2026-12-19), et/ou (iii) une
sélection éditoriale curatoriale assumée (B-12). Population de référence :
342 fiches au sitemap, population utile ≈ 225–235 après les fusions
différées B-07 (stratégie §2.5 — conséquence arithmétique, pas une cible).

### 2.1 Actifs de premier rang — les 12 fiches curatoriales B-12

Sélection déterministe de l'accueil (`CURATED_DESTINATION_SLUGS`, lot
maillage), slugs **primaires** au sens de B-07, vérifiés au sitemap en
ligne le 2026-12-19. Ce sont les seules URLs dont la stabilité est déjà
arbitrée par deux agents — donc les seules envisageables comme cibles
d'un futur lien éditorial, **après** bascule domaine :

| Slug (cible future, sur domaine) | Offres aux cartes (B-07) | Pourquoi elle peut mériter une citation éditoriale |
|---|---:|---|
| `/esim/japon` | 144 | Plus gros jeu d'offres du catalogue ; intention pays dominante en SERP FR (stratégie §5) ; angle guide de voyage Japon |
| `/esim/etats-unis` | 64 | Intention « esim États-Unis » dominante en formulation FR (stratégie §5) |
| `/esim/france` | 30 | Marché domestique FR ; primaire contre `france-region` (3 offres) |
| `/esim/espagne` | 28 | Destination FR très fréquente, singleton codé D |
| `/esim/italie` | 34 | Idem, singleton D |
| `/esim/thailande` | 76 | Asie du Sud-Est, fort jeu d'offres, primaire B |
| `/esim/maroc` | 72 | Afrique du Nord francophone, primaire B |
| `/esim/canada` | 81 | Amérique du Nord, primaire contre `canada-region` (1 offre) |
| `/esim/turquie` | 67 | Europe/Asie, fort jeu d'offres, primaire B |
| `/esim/royaume-uni` | 33 | Europe, primaire contre `united-kingdom` (1 offre) |
| `/esim/portugal` | 28 | Europe, primaire contre `portugal-region` (1 offre) |
| `/esim/europe-30-areas` | 12 | Intention multipays « esim Europe » distincte ; **primaire C1 provisoire** — à confirmer (30 vs 40 areas) sur les couvertures réelles au mandat fusion avant toute promotion (§2.3) |

Valeur éditoriale réelle de ces pages aujourd'hui : prix dès et offres
comparables entre elles (pages déjà comparatives au sein de notre
catalogue), FAQ affichée, JSON-LD Product/Offer fidèle (B-09). Limite
assumée : gabarit unique, résumés en base non relus (B-08 partiel) — un
lien éditorial durable suppose la relecture éditoriale du mandat fusion.

### 2.2 Actifs de second rang — primaires pays et bundles à stabiliser

- **Primaires pays codées restantes** (catégories A/B/D du registre
  B-07 : un slug codé par pays, ex. `inde` 72 off., `mexique` 78,
  `indonesie` 67, `egypte`/`bahrein`/`jordanie`/`qatar` ~78–81 aux
  cartes) : éligibles **après** exécution des fusions A/B — jamais avant,
  car promouvoir une primaire pendant que sa jumelle existe encore split
  l'intention et l'ancre (« eSIM Afghanistan » ×2 pointant deux slugs,
  constaté au lot maillage §1).
- **Bundles multipays survivants par grappe** (C1–C7 du registre) :
  `usa-canada` (68 off.), `australia-new-zealand` (70), `japan-south-korea`
  (69), `southeast-asia-*`, `east-africa`/`africa-25-areas`,
  `gcc-6-areas`… — éligibles seulement après (a) vérification des listes
  de pays couverts en base, (b) levée du plafond suspect de 65 offres
  (15 slugs), (c) retraduction FR des titres EN (lot contenu). Aucun de
  ces slugs n'est promouvable en l'état.

### 2.3 Exclusions explicites du registre (ne jamais soumettre/promouvoir)

| Page/groupe | Motif (preuve amont) |
|---|---|
| Slugs `-region` secondaires (A) et slugs EN sans code (B) | Fusions différées B-07 : 301 vers la primaire après ingestion des offres ; jeux d'offres distincts — une suppression sèche est interdite, un lien direct l'est donc aussi |
| Bundles C absorbés intra-grappe (à déterminer au mandat) | Idem, décision conditionnée aux couvertures (§2.2) |
| `/esim/chine` pour un angle « WhatsApp sans VPN » | Allégation **non prouvée** pour nos plans (aucun routage fournisseur vérifié, stratégie §6) — angle interdit tant que la preuve fournisseur n'existe pas |
| « esim monde / internationale » | Aucun produit mondial au catalogue (stratégie §5–6) — ne pas créer ni promouvoir une page sans produit |
| Top-up / recharge | Aucun parcours public dans `app.js` (stratégie §6) — cluster produit, pas actif éditorial |
| Pages légales, facettes `region=`, `?q=`, compte/admin/commande | Brouillons noindex / zones privées (§1.3) |

## 3. Formats à créer plus tard — « à créer après domaine + validation contenu »

**Aucun de ces formats n'est produit dans ce lot.** Chacun est inscrit
ici comme hypothèse à valider (public, données requises, méthode,
limites) conformément à la définition (§4) ; la création exigera un
mandat contenu distinct, post-domaine, avec relecture des données réelles.

| # | Format (futur) | Public / intérêt éditorial | Données + méthode requises | Limites à publier avec l'actif | Page cible |
|---|---|---|---|---|---|
| F1 | Guides d'installation eSIM par appareil/OS (iPhone, Android, QR code, dépannage) | Voyageur FR qui prépare son départ ; format SERP « comment installer » observé (stratégie §5), aujourd'hui seulement couvert par les étapes génériques du gabarit destination | Screenshots/étapes vérifiées par OS ; compatibilité réelle (téléphone désimlocké) ; aucune étape copiée d'un concurrent | Versions d'OS testées, date de vérification | Guide unique (+ liens contextuels depuis les fiches), pas une page par pays |
| F2 | Pages comparatives factuelles (« prix eSIM par destination » : prix dès, €/Go, validités) | Intention comparative observée en SERP (stratégie §5, format dominant des comparateurs éditoriaux) | Extraction datée de **notre** base (prix `sale_price_cents`, volumes, validités) après fusions ; méthode, période et taux de change affichés ; aucun avis ni note inventée | Date de relevé, catalogue couvert, prix « dès » ≠ prix moyen | Page éditoriale unique ou tableau dans les fiches primaires — arbitrage contenu |
| F3 | Données de couverture des bundles (listes de pays réellement couverts par offre) | Voyageur multipays ; rend les bundles C enfin citables et lisibles en FR | Listes fournisseurs vérifiées en base au mandat fusion (prérequis B-07 §3) ; pays nommés un par un | Couverture par offre, pas par slug seul ; « areas » fournisseur ≠ promesse | Les fiches bundles primaires C survivantes |
| F4 | Jeu de données « prix marché eSIM » réutilisable (relevés datés par pays) | Unique actif véritablement « linkable » au sens presse : journalistes/comparateurs citent une méthode, pas une promesse | Échantillon défini (destinations, dates, fournisseurs comparés si licite), protocole reproductible, taille d'échantillon, limites explicites ; droits de réutilisation vérifiés | Période, échantillon, biais géographiques, non-reproductibilité hors période | Page méthode + données téléchargeables éventuelle — **seulement si** le relevé est réellement produit |
| F5 | Guide compatibilité appareils (téléphones compatibles eSIM) | Question d'achat n°1 avant l'achat (FAQ actuelle) | Liste de modèles vérifiée à une source constructeur datée ; jamais une liste scrapée sans vérification | Date de la liste, modèles « vérifiés » vs « déclarés » | Guide unique lié aux fiches |

## 4. Cibles FR préparées (lecture seule, 2026-12-19) — aucun contact pris

Méthode : recherches web FR le 2026-12-19 (locale FR par défaut de
l'outil, non géolocalisée précisément — même limite que la stratégie
§5) ; seules les pages effectivement retournées par ces recherches sont
citées. **Aucune adresse de contact collectée** (elle ne le sera qu'après
domaine, via les pages publiques des cibles retenues, lot par lot).
Aucun trafic/DR/position n'est affirmé : la pertinence est jugée sur le
format observé et l'audience francophone évidente du support (langue FR,
thématique voyage/tech), pas sur un score tiers.

Catégories : **M** = média/comparateur éditorial francophone ;
**A** = agrégateur/comparateur eSIM (interface FR) ; **B** = blog/guide
voyage indépendant francophone ; **C** = communauté francophone.
« Angle » = sujet de proposition plausible **à préparer après domaine**,
jamais une demande de lien suivi ni d'ancre imposée.

### 4.1 Médias éditoriaux francophones (M1–M8)

| # | Cible (URL observée) | Type | Pertinence voyageurs francophones | Angle plausible (futur, non envoyé) | Risque / à éviter |
|---|---|---|---|---|---|
| M1 | Les Numériques — hub « meilleures eSIM pour voyager » (`lesnumeriques.com/esim-international/`) | M, comparateur tech FR établi, pages par pays observées (Maroc, Égypte, Turquie…) | Très forte : comparateur FR de référence, présent en SERP pays (« esim Maroc »…) | Fournir, après domaine, des données prix/offres vérifiées et datées pour mise à jour d'une page pays — sans demander de note ni de placement | Processus éditorial indépendant probable : ne pas proposer d'achat de lien ; tout lien affilié existant doit rester qualifié côté éditeur |
| M2 | Frandroid — comparateur « forfait eSIM pour voyager » (`frandroid.com/comparateur-esim-internationale-meilleurs-forfaits`) | M, média tech FR, comparateur avec offres et liens de suivi observés | Forte : audience tech FR, format comparateur daté | Être référencé comme offre comparable si le catalogue final le justifie factuellement (prix/volumes réels) | Liens de suivi/affiliation visibles dans les résultats : vérifier la qualification `rel` ; **ne jamais payer** pour un lien suivi non qualifié |
| M3 | Clubic — guide d'achat eSIM (`clubic.com/guide-achat-…-forfaits-esim…`) | M, média tech FR, classement daté observé | Forte, même famille que M2 | Idem M1 : données factuelles datées, pas de demande de classement | Idem M2 ; un concours/classement payant serait à refuser |
| M4 | Selectra — « eSIM voyage : comparatif des meilleures offres 2026 » (`selectra.info/telecom/international/esim`) | M/A, comparateur télécoms FR, carte par destination observée | Forte : intention « choisir par pays » exactement servie par nos fiches primaires | Inclusion factuelle par destination (prix dès réels après fusions), si leur grille l'accepte sans contrepartie de lien | Codes promo et liens commerciaux observés sur la page : collaboration **affiliée** éventuelle à déclarer et qualifier `rel="sponsored"` — jamais de l'achat de lien déguisé en éditorial |
| M5 | Cybernews — édition FR, « meilleures eSIM pour les voyages » (`cybernews.com/fr/meilleure-esim/`) | M, média tech international, édition FR observée | Moyenne à forte : page FR générique + pages par pays (Japon observée) | Proposition de données par pays (Japon en tête) après domaine | Édition traduite d'un groupe international : vérifier la pertinence FR réelle de la page avant tout effort |
| M6 | Protectez-vous — comparateur eSIM (`protegez-vous.ca/technologie/comparateur-esim`) | M, organisme québécois de défense des consommateurs, comparateur FR observé | Moyenne : francophones hors France (Québec), angle protection du consommateur | Données factuelles neutres (prix, conditions de remboursement réelles) | Organisme à vocation indépendante : aucune approche commerciale insistante ; accepter le refus sans relance |
| M7 | Ouest-France — guide « eSIM : comment préparer son séjour » (`ouest-france.fr/shopping/voyage/…`) | M, presse régionale FR, rubrique shopping observée | Moyenne : grand public FR, angle préparation de voyage | Guide d'installation F1 (post-domaine) comme ressource citée — si la rubrique accepte les sources externes | Rubrique « shopping » : contenu possiblement commercial — exiger la qualification transparente, refuser le publireportage non marqué |
| M8 | Futura-Sciences — guides eSIM par pays (Japon observé ; page Saily promotionnelle aussi retournée) | M, média science/tech FR | Moyenne : guides pays réels observés | Données pays factuelles (Japon, Maroc…) après validation contenu | **Risque élevé** : au moins une page retournée est un guide promotionnel d'un fournisseur nommé — ne pas s'inscrire dans ce format ; refus si le placement est payant/non qualifié |

### 4.2 Agrégateurs et comparateurs eSIM en français (A1–A5)

| # | Cible (URL observée) | Type | Pertinence | Angle plausible | Risque |
|---|---|---|---|---|---|
| A1 | eSIMDB — version FR (`esimdb.com/fr`) | A, agrégateur mondial de forfaits, filtres par pays | Forte fonctionnellement : nos fiches pays primaires correspondent à ses filtres | Demander l'inclusion de nos offres réelles (prix/volumes) après domaine, via leur procédure publique | Modèle d'affiliation probable : inclusion ≠ lien éditorial ; vérifier les conditions et la qualification des liens sortants |
| A2 | ESIMs.io — version FR (`esims.io/fr`) | A, classement par prix au Go revendiqué sur sa page | Forte : tri prix/Go = exactement nos données F2 | Fournir le flux de prix réels datés après domaine | Les chiffres affichés sur sa page sont des **revendications du site**, non vérifiées ici ; affiliation à vérifier |
| A3 | eSIM Compare — comparateur FR (`esim.compare/fr/`) | A, comparateur d'avis eSIM | Moyenne : positionnement « sans biais d'affiliation » affiché | Dossier factuel (offres, prix, conditions) sans demande de note | Ne jamais demander une note/avis ; si le site vend des classements, refuser |
| A4 | eSIM Deals — version FR (`esimdeals.io/fr`) | A, comparateur multi-fournisseurs | Moyenne : alignement de forfaits par destination | Inclusion de nos destinations primaires après fusions | Codes promo observés : modèle affilié — qualification `sponsored` exigée |
| A5 | MyRoami — « meilleures eSIM par pays » FR (`myroami.com/fr/meilleures-esims/`) | A/B, comparateur par destination en français | Moyenne : format « par pays » aligné sur nos fiches | Proposer nos données pays primaires (Japon, Maroc, USA…) | Site lui-même vendeur ? À vérifier avant approche : si éditeur-vendeur, c'est un **concurrent**, pas une cible |

### 4.3 Blogs et guides voyage indépendants francophones (B1–B3)

| # | Cible (URL observée) | Type | Pertinence | Angle plausible | Risque |
|---|---|---|---|---|---|
| B1 | The Daily Packers — « meilleure eSIM pour les voyages internationaux » FR (`thedailypackers.com/fr/meilleure-esim/`) | B, blog voyage, page eSIM en français observée | Forte : voyageurs long terme francophones, format guide déjà établi | Proposer F4 (données prix datées) ou F1 comme source complémentaire — après domaine | Blog indépendant : accepter le refus ; aucun article invité payant déguisé |
| B2 | Évasions Rebelles — conseils data Japon (`evasionsrebelles.com/…/conseils-economie-data-japon/`) | B, blog voyage FR, article data/Japon observé | Forte sur l'angle Japon : exactement notre fiche `japon` (144 off.) | Proposer une ressource factuelle Japon (prix dès, installation) en lien avec leur article — jamais d'auto-promotion en commentaire | Petit blog : volume faible et personnalisé exigés ; interdit de spammer les commentaires |
| B3 | François Charron — « guide complet pour utiliser une carte eSIM en voyage » (`francoischarron.com/gadgets-techno/…`) | B, média/blog tech grand public québécois observé | Moyenne : vulgarisation FR, installation iPhone/Android | Guide d'installation F1 comme référence citée | Vérifier la ligne éditoriale avant contact ; pas d'approche générique copiée |

Blogs **d'éditeurs eSIM vendeurs** retournés par les recherches
(GigSky, TripOSIM, Voila, LumiSIM, UPeSIM, Cellmigo, Yesim blog…) :
classés **concurrents**, pas cibles — un lien depuis leur blog serait un
placement acheté ou un échange, deux pratiques proscrites (§5). Ils
restent utiles en veille SERP uniquement.

### 4.4 Communautés francophones (C1–C3) — participation, pas placement

| # | Cible (URL observée) | Type | Pertinence | Angle plausible | Risque |
|---|---|---|---|---|---|
| C1 | VoyageForum — guide eSIM voyageurs + forum (`voyageforum.com`) | C, plus grande communauté voyage francophone (revendication affichée sur sa page d'accueil consultée le 2026-12-19 : « 1,3 million de membres » — chiffre de l'éditeur, non vérifié indépendamment) | Très forte en audience FR voyage ; fil « guide complet eSIM » observé | Répondre utilement aux questions eSIM (installation, choix par pays) avec mentions factuelles et discrètes — **sans** création de compte promotionnel ni lien systématique ; après domaine seulement | Auto-promotion = bannissement et signal négatif ; respecter les règles du forum, déclarer tout lien d'affiliation éventuel |
| C2 | Forum Les Numériques — fil eSIM France (`forum.lesnumeriques.com/t/…`) | C, forum tech FR adossé à M1 | Moyenne : questions techniques réelles (activation, compatibilité) | Support technique factuel (F1/F5) si une question le justifie | Même garde-fou C1 ; pas de compte créé pour placer un lien |
| C3 | Reddit r/eSIMs (+ fils FR ponctuels observés) | C, communauté **majoritairement anglophone** | Faible à moyenne pour le FR : fils en français existent mais la communauté vit en EN | Lecture/veille uniquement dans ce lot ; toute participation future = anglophone, hors cible FR du présent registre | Astroturfing et auto-promotion y sont sanctionnés ; ne pas y poster de lien commercial |

Groupes Facebook de voyageurs francophones : des fils eSIM existent
(observés en résultats), mais aucune communauté précise n'est inscrite
ici sans source vérifiée ni règles lues — à identifier et qualifier
(règles, tolérance aux liens) **après** domaine, lot par lot. Aucun
compte ne sera créé dans ce cadre sans mandat.

### 4.5 Priorisation qualitative (à revalider après domaine)

Ordre de travail suggéré **pour un futur lot**, fondé uniquement sur
pertinence FR observée, capacité à fournir une donnée vérifiable
(notre avantage réel : catalogue prix/offres daté) et risque :

1. **Données d'abord** : produire F2/F4 (prix/offres datés, méthode
   publiée) — c'est l'actif que M1–M4 et A1–A5 peuvent citer sans que
   nous ayons à « demander un lien ».
2. **Médias/comparateurs M1–M4** : proposition factuelle unique, lien
   éditorial espéré mais jamais exigé ni acheté.
3. **Agrégateurs A1–A4** : inclusion de catalogue via leurs procédures
   publiques, qualification des liens affiliés vérifiée.
4. **Blogs B1–B3** : approches individualisées à très faible volume,
   seulement avec un actif réellement utile à leur article.
5. **Communautés C1–C2** : participation utile continue, aucun objectif
   de liens ; C3 en veille seule.

Un nombre élevé de prospects n'est pas un résultat (définition,
Priorisation) : le suivi futur mesurera des domaines référents
**pertinents et réels** en Search Console, des mentions et un trafic
référent qualifié — jamais un quota de backlinks.

### 4.6 Brouillon d'approche — NE PAS ENVOYER (validation propriétaire requise)

Brouillon générique préparé à la demande de la définition (§5), à
personnaliser par cible et à faire valider lot par lot (§5) **avant**
tout envoi — en l'état il ne contient ni nom, ni adresse, ni URL
(domaine inexistant) :

> Objet : données eSIM [destination] vérifiées et datées — source potentielle
>
> Bonjour [prénom/nom de la rédaction],
> Je prépare [actif exact : jeu de données prix/offres daté du JJ/MM,
> méthode jointe / guide d'installation vérifié sur iOS/Android
> versions X–Y] pour les voyageurs francophones sur [destination].
> Si ce matériau est utile à vos lecteurs, vous pouvez le citer librement ;
> aucun lien n'est demandé et aucune contrepartie n'est proposée.
> [Nom, fonction, site — à compléter après domaine]
>
> Si ce sujet ne vous concerne pas, dites-le-moi : je ne vous écrirai
> plus à ce sujet.

Règles attachées : un envoi = une cible = un motif réel et vérifiable ;
pas de copie en masse ; désinscription honorée immédiatement ; aucune
ancre commerciale exigée ; partenariat rémunéré éventuel uniquement
transparent et qualifié `rel="sponsored"`/`nofollow` (§5).

## 5. Garde-fous et procédure de validation préalable

Sources de conformité (citées par la définition de l'agent, à
re-vérifier avant toute campagne) :
- Politiques anti-spam Google : https://developers.google.com/search/docs/essentials/spam-policies
- Qualification des liens sortants : https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links
- Désaveu avancé : https://support.google.com/webmasters/answer/2648487?hl=fr

### 5.1 Pratiques proscrites (sans exception, aucun lot ne peut les autoriser)

- Achat/vente de liens (suivis ou déguisés), réseaux privés de sites
  (PBN), fermes de contenu, articles parasites générés, échanges de
  liens à grande échelle, commentaires automatisés ou spam de forum/
  blog, faux profils/comptes, faux avis/témoignages, liens cachés,
  widgets imposés, ancres exactes optimisées en masse (« acheter eSIM
  Japon pas cher » répété), dissimulation, promesse de classement.
- Qualifier un lien de « toxique » sur un seul score tiers, désavouer
  automatiquement, ou retirer des liens sans preuve : le désaveu est
  exceptionnel, documenté et escaladé au propriétaire après analyse
  (définition §3). Un lien `nofollow`/`ugc` n'est pas un déchet : il
  peut apporter audience et découverte.
- Collecte abusive de données personnelles, envoi massif non sollicité,
  fausse identité, relances après refus/opt-out.
- Cibler les slugs secondaires B-07, les pages légales brouillon, les
  URLs workers.dev, ou faire une allégation non prouvée (VPN Chine,
  « illimité » non compté en base, couverture bundle non vérifiée).

### 5.2 Pratiques autorisées sous validation (définition, Stratégies durables)

- Actifs réellement citables : données originales licites à méthode
  publiée (F2/F4), guides d'installation/compatibilité vérifiés (F1/F5),
  listes de couverture factuelles (F3).
- Relations presse/éditoriales fondées sur une information vérifiable,
  sans garantie de lien ni contrôle de la rédaction ; correction
  courtoise des mentions erronées (faute de frappe, mauvaise URL) sans
  exiger d'ancre.
- Liens rémunérés/affiliés uniquement transparents et qualifiés
  (`rel="sponsored"` ou `nofollow`) — jamais un paiement destiné à
  manipuler le classement.
- Prospection à faible volume, personnalisée, dans le respect des
  règles anti-spam et de protection des données applicables.

### 5.3 Procédure en portes successives — aucune porte ne saute la précédente

1. **Domaine définitif choisi et réservé** par le propriétaire
   (nom + domaine technique stables) — présente condition bloquante.
2. **Bascule propre** : `APP_URL` sur le domaine, canonicals/sitemap
   définitifs, migration workers.dev traitée (état initial §5.1–5.5),
   fusions B-07 exécutées sous mandat (les cibles promouvables sont
   alors les primaires finales, §2) et pages légales finalisées (B-02
   clos) — on ne demande pas de citation vers un site juridiquement en
   brouillon.
3. **Propriété vérifiée et baseline** : Search Console sur le domaine,
   rapport « liens » lu comme première mesure (période/index cités),
   échantillon de liens validé manuellement avant toute conclusion.
4. **Actifs produits et validés** : F1–F5 seulement si leurs données
   existent réellement, relues (contenu) et testées (technique).
5. **Lot de cibles validé par le propriétaire, lot par lot** : liste
   relue (cible, motif spécifique, format, angle, brouillon
   personnalisé, risque de la ligne « à éviter » du §4), autorisation
   explicite par lot — jamais un blanc-seing.
6. **Exécution sobre** : faible volume, envois tracés dans un registre
   de suivi (date, cible, angle, réponse, statut — créé seulement à ce
   stade, sans données personnelles superflues), opt-out honoré.
7. **Mesure continue sans attribution fallacieuse** : nouveaux/perdus
   domaines référents pertinents, mentions, trafic référent, liens
   cassés/perdus vers les primaires — comparés sur périodes comparables,
   sans attribuer une évolution de positions à une campagne seule.

## 6. Exécuté vs différé au domaine

**Exécuté dans ce lot (documentaire uniquement)** : constat d'état
vérifié en réel (§1 : workers.dev `noindex`, aucun outil de liens
accessible, aucune action consignée) ; registre d'actifs existants
ancré sur B-07/B-12 avec exclusions explicites (§2) ; 5 formats futurs
spécifiés et marqués « à créer après domaine + validation contenu »,
non produits (§3) ; 19 cibles FR qualifiées en lecture seule
(8 médias M, 5 agrégateurs A, 3 blogs B, 3 communautés C) avec angle
et risque par cible, sans métrique inventée ni adresse collectée (§4) ;
1 brouillon générique marqué NE PAS ENVOYER (§4.6) ; garde-fous et
procédure en 7 portes (§5) ; notes additives backlog B-13 et mémoire.

**Différé intégralement (domaine + mandats)** : toute mesure de profil
de liens (baseline Search Console post-domaine), tout outreach/relation
presse, toute inscription/annuaire/fiche, toute création de compte
communautaire, tout contact avec les cibles du §4, la production des
actifs F1–F5, le registre de suivi des contacts, et toute veille
récurrente de mentions. Rien dans ce rapport n'autorise une action
externe ; chaque porte du §5.3 requiert sa propre validation.

**Limites du présent registre** : cibles issues de recherches web FR
ponctuelles du 2026-12-19 (non géolocalisées, résultats variables) —
chaque cible devra être revérifiée (existence, format, ligne éditoriale,
modèle affilié) au moment du lot qui la concernera ; les comptes
d'offres cités datent du registre B-07 du même jour et le catalogue
sync peut évoluer ; aucune page de contact n'a été ouverte, donc
aucune joignabilité n'est affirmée.
