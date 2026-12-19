# SEO — Stratégie mots-clés (agent 4/8, B-07 + avis B-03)

- **Date** : 2026-12-19.
- **Rôle exécuté** : « seo-strategie-mots-cles » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-strategie-mots-cles.md` (exécution
  séquentielle du rôle, **sans prétendre être un subagent natif de cet id**) ;
  sources lues : `2026-12-19-etat-initial.md` (SEO-COORD-06 et suivants),
  `2026-12-19-backlog.md` (B-07, avis B-03), `2026-12-19-technique-fondations.md`,
  `2026-12-19-analyste-pilotage.md`, mémoire `docs/seo/agent-memory/`.
- **Cadrage du propriétaire respecté** : lecture puis action documentaire dans le
  périmètre indépendant du domaine définitif. **Aucun code modifié, aucun
  déploiement/commit, aucune soumission ni contact externe au-delà de la
  recherche web en lecture, aucun secret.** Les fusions recommandées ici sont
  des décisions à exécuter seulement après validation croisée
  technique/contenu sur un prochain mandat.
- **Contexte confirmé** : production `https://treksim.treksim.workers.dev`
  (temporaire, `X-Robots-Tag: noindex` par Host — lot technique déployé et
  revérifié), catalogue EchoRoam réel, sélecteur FR/EN par cookie sur les
  **mêmes URLs** (pas de pages EN séparées), 8 devises par cookie.
  **Aucun outil de mots-clés ni Search Console accessible** : aucune métrique
  de volume, CPC, difficulté ou position n'est produite dans ce rapport.
  Les preuves SERP sont **qualitatives** (websearch 2026-12-19, locale FR
  par défaut de l'outil, non géolocalisée précisément — variabilité SERP
  rappelée au §5).

## 1. Méthode et recomptage réel (2026-12-19)

### 1.1 Sources réellement utilisées

| Source | Accès effectif | Ce qui en est tiré |
|---|---|---|
| Sitemap en ligne `GET /sitemap.xml` via `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248` (IPv6 seule depuis cette machine) | **345 `<loc>`** = accueil + `/destinations` + `/contact` + **342 `/esim/<slug>`**, `lastmod` horodatés `2026-12-19T18:35:58Z` (sync du jour) | Population canonique actuelle publiée ; les 342 slugs sont **tous** dans le sitemap, y compris les doublons (canonicals auto-référentes vérifiées en §1.3) |
| HTML réel de `/destinations` (272 690 o, parsé le 2026-12-19) | **342 cartes** parsées : slug, nom affiché, région, code pays (flag-code, vide si absent), prix « dès », nombre d'offres | Registre complet ci-dessous. **Somme des offres des cartes = 8 597** — recoupe exactement le total annoncé du catalogue, ce qui valide le parse |
| Pages `/esim/<slug>` échantillon (afghanistan/-region, france/-region, japon/japan, chine, maldives/-mv, vietnam/-region, europe-30/40-areas, gulf-region, gcc-6-areas) | Titres, H1, meta descriptions, canonicals, nombre de radios d'offre | Preuve d'indistingabilité des doublons (§1.3) ; les comptes d'offres des cartes concordent avec les radios des pages échantillonnées |
| Facettes `/destinations?region=…` ×9 (GET réels) | Titres, descriptions, canonicals, nombre de destinations servies | Avis B-03 (§4) |
| Base locale `app/data/treksim.sqlite` | **Absente** : `ls app/data` → aucun dossier ; recherche `**/*.sqlite*` sur le dépôt → 0 fichier. La base de production est une base Durable Object non lue ici | **Limite** : pas de `name_fr/name_en/country_code/is_active` en base, ni de liste de SKU par destination. Le registre repose donc sur le HTML servi (qui reflète ces champs) ; le contrôle SKU/SKU-overlap reste un prérequis technique explicite (§3) |
| SERP qualitatives (websearch, 2026-12-19) | 12 requêtes FR échantillonnées (§5) | Intentions/formats dominants par cluster. **Aucun volume inféré** |

### 1.2 Comptes exacts datés (2026-12-19, population 342)

Répartition par région servie (chips de `/destinations`, identique aux facettes) :
International **131**, Europe 53, Afrique 46, Asie 38, Caraïbes 26,
Amérique du Sud 14, Amérique du Nord 13, Moyen-Orient 12, Océanie 9.

Classification disjointe des 342 slugs (chaque slug compté **une seule fois**) :

| Catégorie | Groupes | Slugs | Offres (cartes) | Définition |
|---|---:|---:|---:|---|
| **A. Noms normalisés identiques** | **26** | 52 | 1 257 | Même nom affiché après normalisation (casse/accents, préfixe « eSIM » retiré) — §2.1 |
| **B. Paires sémantiques FR/EN** (hors A) | **69** | 138 | 3 066 | Même pays, nom FR codé ↔ nom EN sans code (ex. `japon`↔`japan`) — §2.2 |
| **C. Bundles multi-pays / régionaux** (hors A/B) | 47 slugs en 7 grappes de recouvrement | 47 | 1 440 | Noms EN multi-zones (`&`, `(N areas)`, régions…) sans pays unique — §2.3 |
| **D. Singletons codés non dupliqués** | 105 pays/territoires uniques | 105 | 2 834 | Un seul slug par pays, code présent — §2.4 |
| **Total** | | **342** | **8 597** | |

Vérifications croisées :
- Slugs suffixés `-region` : **25** (24 dans la catégorie A + `gulf-region`, classé en C faute de paire pays).
- La catégorie A se décompose : **24** paires pays codé ↔ `<pays>-region` sans code,
  + `maldives` (sans code, 56 off.) ↔ `maldives-mv` (MV, 18 off.),
  + `taiwan` (sans code, 37 off.) ↔ `taiwan-tw` (TW, 31 off.).
- Slugs **sans code pays** (flag-code vide) : **142** = 25 `-region` + `maldives` + `taiwan`
  + 68 noms EN des paires B + 47 bundles C. C'est le marqueur empirique des entrées
  sync « brutes » non rattachées à un pays ; les 200 slugs codés sont la couche FR propre.
- « International » (131) se décompose : 25 slugs A + 68 paires B (côté EN) + 26 bundles C + 12 singletons D à nom EN codé (`aland-islands`, `central-african-republic`, `guinea`, `guinea-bissau`, `isle-of-man`, `libya`, `mauritania`, `nauru`, `palau`, `san-marino`, `timor-leste`, `vatican-city`). Ce n'est **pas une région** : c'est le seau résiduel des entrées sans rattachement. Conséquence directe pour B-03 (§4).
- Offres : 18 slugs à **1 offre** seulement, 44 slugs à ≤2 offres (cartes). 15 slugs affichent exactement **65 offres** — valeur-plafond suspecte (voir §2.3, prérequis technique : vérifier si le comptage/affichage tronque).
- Aucun doublon de code pays entre slugs codés (200 codes distincts pour 200 slugs codés) : la duplication est **entre couches sync**, pas dans la couche codée.

### 1.3 Preuve d'indistingabilité des pages jumelles (échantillon réel)

Sur l'échantillon §1.1, chaque paire A/B vérifiée sert :

- **title et H1 identiques** au nom près (« eSIM Afghanistan — forfaits data » des deux côtés ; `japon`/`japan` ne diffèrent que par la langue du nom de pays) ;
- **meta description quasi identique** : la version codée a un `summary_fr` d'une ligne rédigé, la version non codée sert le générique « Forfaits data eSIM X. Comparez les forfaits data… » — la seule différenciation éditoriale est ce résumé ;
- **canonical auto-référente sur chaque URL** (lot technique déployé) et **présence des deux URLs dans le sitemap** : le site déclare les deux comme canoniques ;
- **aucun texte de couverture distinct** sur les pages échantillonnées (ni liste de pays couverts, ni mention « région » exploitable) : rien dans le HTML servi ne permet à un visiteur — ni à un moteur — de comprendre en quoi `france-region` diffère de `france`.

C'est le signal structurel de cannibalisation candidate (au sens de la définition :
intention et contenu proches, titres dupliqués). **Non confirmé par GSC** (aucune
donnée d'impression par requête n'existe) — la confirmation comportementale
attend les données post-domaine ; la décision §2 ne dépend pas de cette preuve
absente, elle repose sur l'offre réelle et la SERP.

## 2. Décisions par catégorie

Convention : **primaire** = URL à conserver comme canonique de l'intention ;
**secondaire** = URL à absorber. « Fusion différée » = mandat ultérieur
(technique + contenu) : fusionner les offres sur la primaire, rediriger la
secondaire en 301 vers la primaire, retirer la secondaire du sitemap et des
listes/liens internes. **Aucune fusion n'est exécutée dans ce lot.**

### 2.1 Catégorie A — noms identiques (26 groupes, 52 slugs, 1 257 offres)

- **Intention probable** : pays seul (« esim <pays> »), pour les 26 groupes.
  La SERP FR par pays (§5) montre systématiquement **un** format dominant :
  page produit pays unique avec forfaits/prix. Aucune requête observée ne
  distingue « <pays> region esim » d'un besoin propre ; le suffixe `-region`
  est un artefact de slug fournisseur, invisible dans le nom affiché.
- **Primaire recommandée** : le slug **codé** dans les 24 paires `-region`
  (code pays présent, région géographique réelle, summary rédigé) ;
  `maldives-mv` et `taiwan-tw` pour les 2 paires suffixées par code.
- **Action : fusion différée vers la primaire**, avec ingestion des offres de
  la secondaire (les comptes diffèrent : ex. `vietnam` 36 off. vs
  `vietnam-region` 62 off. ; `maldives` 56 vs `maldives-mv` 18 ;
  `nepal-region` 32 vs `nepal` 48). **Interdire la suppression sèche** :
  canonicaliser la secondaire vers la primaire sans fusionner les offres
  rendrait des forfaits achetables inaccessibles. Si le contrôle SKU (§3)
  montre des ensembles identiques, la canonical simple suffit ; sinon fusion.
- **Exceptions à arbitrer au mandat fusion** (primaire = codé, mais la
  secondaire porte davantage d'offres) : `vietnam` (36) absorbera 62 offres ;
  `maldives-mv` (18) absorbera 56 ; `taiwan-tw` (31) absorbera 37 ;
  `macao` (65) vs `macao-region` (27) et `hong-kong` (53) vs 27 sont des
  fusions ordinaires. Si la fusion technique est impossible pour une paire,
  envisager d'inverser la primaire (garder le slug le plus riche) plutôt que
  perdre des offres — décision technique, pas mots-clés.
- **Prérequis** : contrôle d'overlap SKU/coverture en base (technique) ;
  résumé éditorial fusionné sans promesse inventée (contenu) ; plan 301 +
  retrait sitemap/cartes (technique). Aucun prérequis domaine pour préparer,
  les 301 définitives suivront la bascule si le domaine arrive avant la fusion.

Registre groupe par groupe (offres = cartes `/destinations`, 2026-12-19) :

| Groupe normalisé | Slugs du groupe |
|---|---|
| afghanistan | `afghanistan` (Afghanistan, Asie, code AF, 46 off., Dès 4,90 €)<br>`afghanistan-region` (Afghanistan, International, code —, 31 off., Dès 10,90 €) |
| bangladesh | `bangladesh` (Bangladesh, Asie, code BD, 50 off., Dès 3,90 €)<br>`bangladesh-region` (Bangladesh, International, code —, 28 off., Dès 6,90 €) |
| belarus | `belarus-region` (Belarus, International, code —, 7 off., Dès 5,90 €)<br>`belarus` (Bélarus, Europe, code BY, 18 off., Dès 3,90 €) |
| botswana | `botswana` (Botswana, Afrique, code BW, 18 off., Dès 7,90 €)<br>`botswana-region` (Botswana, International, code —, 1 off., Dès 27,90 €) |
| canada | `canada` (Canada, Amérique du Nord, code CA, 81 off., Dès 3,90 €)<br>`canada-region` (Canada, International, code —, 1 off., Dès 4,90 €) |
| france | `france` (France, Europe, code FR, 30 off., Dès 3,90 €)<br>`france-region` (France, International, code —, 3 off., Dès 4,90 €) |
| ghana | `ghana` (Ghana, Afrique, code GH, 22 off., Dès 4,90 €)<br>`ghana-region` (Ghana, Afrique, code —, 2 off., Dès 13,90 €) |
| guam | `guam` (Guam, Océanie, code GU, 16 off., Dès 4,90 €)<br>`guam-region` (Guam, International, code —, 5 off., Dès 10,90 €) |
| hong kong | `hong-kong` (Hong Kong, Asie, code HK, 53 off., Dès 3,90 €)<br>`hong-kong-region` (Hong Kong, International, code —, 27 off., Dès 4,90 €) |
| israel | `israel-region` (Israel, International, code —, 7 off., Dès 4,90 €)<br>`israel` (Israël, Moyen-Orient, code IL, 21 off., Dès 3,90 €) |
| laos | `laos` (Laos, Asie, code LA, 67 off., Dès 4,90 €)<br>`laos-region` (Laos, International, code —, 6 off., Dès 4,90 €) |
| liechtenstein | `liechtenstein` (Liechtenstein, Europe, code LI, 19 off., Dès 3,90 €)<br>`liechtenstein-region` (Liechtenstein, International, code —, 4 off., Dès 4,90 €) |
| luxembourg | `luxembourg` (Luxembourg, Europe, code LU, 19 off., Dès 3,90 €)<br>`luxembourg-region` (Luxembourg, International, code —, 5 off., Dès 5,90 €) |
| macao | `macao` (Macao, Asie, code MO, 65 off., Dès 3,90 €)<br>`macao-region` (Macao, International, code —, 27 off., Dès 4,90 €) |
| maldives | `maldives` (Maldives, International, code —, 56 off., Dès 8,90 €)<br>`maldives-mv` (Maldives, Asie, code MV, 18 off., Dès 11,90 €) |
| montenegro | `montenegro-region` (Montenegro, International, code —, 2 off., Dès 6,90 €)<br>`montenegro` (Monténégro, Europe, code ME, 20 off., Dès 3,90 €) |
| nepal | `nepal-region` (Nepal, International, code —, 32 off., Dès 8,90 €)<br>`nepal` (Népal, Asie, code NP, 48 off., Dès 4,90 €) |
| nigeria | `nigeria-region` (Nigeria, International, code —, 3 off., Dès 14,90 €)<br>`nigeria` (Nigéria, Afrique, code NG, 21 off., Dès 3,90 €) |
| panama | `panama` (Panama, Amérique du Nord, code PA, 20 off., Dès 3,90 €)<br>`panama-region` (Panama, International, code —, 1 off., Dès 22,90 €) |
| philippines | `philippines` (Philippines, Asie, code PH, 78 off., Dès 3,90 €)<br>`philippines-region` (Philippines, International, code —, 7 off., Dès 3,90 €) |
| portugal | `portugal` (Portugal, Europe, code PT, 28 off., Dès 3,90 €)<br>`portugal-region` (Portugal, International, code —, 1 off., Dès 24,90 €) |
| sierra leone | `sierra-leone` (Sierra Leone, Afrique, code SL, 19 off., Dès 9,90 €)<br>`sierra-leone-region` (Sierra Leone, International, code —, 2 off., Dès 27,90 €) |
| sri lanka | `sri-lanka` (Sri Lanka, Asie, code LK, 29 off., Dès 3,90 €)<br>`sri-lanka-region` (Sri Lanka, International, code —, 5 off., Dès 4,90 €) |
| taiwan | `taiwan` (Taiwan, International, code —, 37 off., Dès 3,90 €)<br>`taiwan-tw` (Taïwan, Asie, code TW, 31 off., Dès 4,90 €) |
| ukraine | `ukraine` (Ukraine, Europe, code UA, 20 off., Dès 3,90 €)<br>`ukraine-region` (Ukraine, International, code —, 2 off., Dès 5,90 €) |
| vietnam | `vietnam` (Vietnam, Asie, code VN, 36 off., Dès 3,90 €)<br>`vietnam-region` (Vietnam, International, code —, 62 off., Dès 3,90 €) |
| gulf-region (orphelin `-region`) | `gulf-region` (Gulf Region, International, code —, 11 off.) — traité en §2.3-C5, pas une paire pays |

### 2.2 Catégorie B — paires FR/EN même pays (69 groupes, 138 slugs, 3 066 offres)

- **Intention probable** : pays seul, identique à A. La couche EN sans code
  est la même entrée fournisseur que la couche FR codée, sous son nom anglais.
- **Pourquoi la paire ne sert pas l'intention EN** : le sélecteur FR/EN est un
  cookie sur la **même URL** ; la page EN codée sert déjà l'utilisateur EN
  (même canonical, `lang="en"` en session EN — rapport analyste §3).
  Pire : le `<title>` destination est construit sur `name_fr` même en session
  EN, donc la page `japan` n'est pas une « page EN » propre — c'est une
  troisième version FR-titlée « eSIM Japan ». Les 69 paires ne créent donc
  ni version linguistique distincte ni intention distincte : elles
  dupliquent l'intention pays FR une fois de plus.
- **Primaire recommandée** : le slug **FR codé** (marché primaire FR,
  `lang="fr"` par défaut, summary rédigé). **Action : fusion différée** des
  offres EN sur la primaire FR, puis 301 EN → FR. Même interdiction de
  suppression sèche : 14 paires EN portent ≥10 offres, dont 3 où l'EN dépasse
  le FR (`australia` 55 > `australie` 45 ; `singapore` 60 > `singapour` 34 ;
  `united-arab-emirates` 62 > `emirats-arabes-unis` 20). À l'inverse, 13 paires EN n'ont que **1 offre** (albania,
  argentina, croatia, denmark, finland, greece, jamaica, poland, romania,
  sweden, switzerland, turks-and-caicos-islands, united-kingdom…) : leur
  valeur autonome est quasi nulle face à 19–33 offres côté FR.
- **Réserve architecture** : si un arbitrage futur crée des URL localisées
  (`/en/esim/…`, arbitrage technique + mots-clés), ces slugs EN pourraient
  être réexaminés comme base EN. En l'état (mêmes URLs, cookie), ils sont
  des doublons. Ne pas indexer deux jeux pour un bénéfice EN inexistant.
- **Prérequis** : identiques à A (overlap SKU, fusion des offres, 301,
  retrait sitemap/cartes) + vérification que la page primaire absorbe les
  différentiels de prix « dès » (recalculer le prix affiché après fusion).

| Paire (primaire FR ↔ secondaire EN) | Noms affichés | Offres FR / EN |
|---|---|---|
| `afrique-du-sud` ↔ `south-africa` | eSIM Afrique du Sud / eSIM South Africa | 50 / 28 |
| `albanie` ↔ `albania` | eSIM Albanie / eSIM Albania | 27 / 1 |
| `allemagne` ↔ `germany` | eSIM Allemagne / eSIM Germany | 30 / 2 |
| `andorre` ↔ `andorra` | eSIM Andorre / eSIM Andorra | 20 / 2 |
| `antigua-et-barbuda` ↔ `antigua-and-barbuda` | eSIM Antigua-et-Barbuda / eSIM Antigua and Barbuda | 19 / 2 |
| `arabie-saoudite` ↔ `saudi-arabia` | eSIM Arabie Saoudite / eSIM Saudi Arabia | 72 / 5 |
| `argentine` ↔ `argentina` | eSIM Argentine / eSIM Argentina | 21 / 1 |
| `australie` ↔ `australia` | eSIM Australie / eSIM Australia | 45 / 55 |
| `autriche` ↔ `austria` | eSIM Autriche / eSIM Austria | 24 / 2 |
| `barbade` ↔ `barbados` | eSIM Barbade / eSIM Barbados | 18 / 2 |
| `belgique` ↔ `belgium` | eSIM Belgique / eSIM Belgium | 24 / 5 |
| `bhoutan` ↔ `bhutan` | eSIM Bhoutan / eSIM Bhutan | 40 / 34 |
| `bolivie` ↔ `bolivia` | eSIM Bolivie / eSIM Bolivia | 14 / 7 |
| `bosnie-herzegovine` ↔ `bosnia-and-herzegovina` | eSIM Bosnie-Herzégovine / eSIM Bosnia and Herzegovina | 28 / 2 |
| `bresil` ↔ `brazil` | eSIM Brésil / eSIM Brazil | 26 / 5 |
| `brunei` ↔ `brunei-darussalam` | eSIM Brunéi / eSIM Brunei Darussalam | 13 / 6 |
| `bulgarie` ↔ `bulgaria` | eSIM Bulgarie / eSIM Bulgaria | 25 / 7 |
| `cambodge` ↔ `cambodia` | eSIM Cambodge / eSIM Cambodia | 63 / 7 |
| `cap-vert` ↔ `cape-verde` | eSIM Cap-Vert / eSIM Cape Verde | 19 / 6 |
| `chine` ↔ `china` | eSIM Chine / eSIM China | 53 / 35 |
| `chypre` ↔ `cyprus` | eSIM Chypre / eSIM Cyprus | 25 / 5 |
| `coree-du-sud` ↔ `south-korea` | eSIM Corée du Sud / eSIM South Korea | 59 / 51 |
| `croatie` ↔ `croatia` | eSIM Croatie / eSIM Croatia | 24 / 1 |
| `danemark` ↔ `denmark` | eSIM Danemark / eSIM Denmark | 29 / 1 |
| `emirats-arabes-unis` ↔ `united-arab-emirates` | eSIM Émirats arabes unis / eSIM United Arab Emirates | 20 / 62 |
| `estonie` ↔ `estonia` | eSIM Estonie / eSIM Estonia | 22 / 6 |
| `etats-unis` ↔ `united-states` | eSIM États-Unis / eSIM United States | 64 / 37 |
| `finlande` ↔ `finland` | eSIM Finlande / eSIM Finland | 26 / 1 |
| `gambie` ↔ `gambia` | eSIM Gambie / eSIM Gambia | 12 / 7 |
| `georgie` ↔ `georgia` | eSIM Géorgie / eSIM Georgia | 22 / 2 |
| `grece` ↔ `greece` | eSIM Grèce / eSIM Greece | 32 / 1 |
| `grenade` ↔ `grenada` | eSIM Grenade / eSIM Grenada | 16 / 2 |
| `hongrie` ↔ `hungary` | eSIM Hongrie / eSIM Hungary | 22 / 5 |
| `iles-caimans` ↔ `cayman-islands` | eSIM Îles Caïmans / eSIM Cayman Islands | 19 / 2 |
| `iles-turques-et-caiques` ↔ `turks-and-caicos-islands` | eSIM Îles Turques-et-Caïques / eSIM Turks and Caicos Islands | 20 / 1 |
| `inde` ↔ `india` | eSIM Inde / eSIM India | 72 / 10 |
| `indonesie` ↔ `indonesia` | eSIM Indonésie / eSIM Indonesia | 67 / 29 |
| `irlande` ↔ `ireland` | eSIM Irlande / eSIM Ireland | 22 / 4 |
| `islande` ↔ `iceland` | eSIM Islande / eSIM Iceland | 22 / 7 |
| `jamaique` ↔ `jamaica` | eSIM Jamaïque / eSIM Jamaica | 16 / 1 |
| `japon` ↔ `japan` | eSIM Japon / eSIM Japan | 144 / 35 |
| `la-reunion` ↔ `reunion` | eSIM La Réunion / eSIM Reunion | 19 / 5 |
| `lettonie` ↔ `latvia` | eSIM Lettonie / eSIM Latvia | 17 / 6 |
| `lituanie` ↔ `lithuania` | eSIM Lituanie / eSIM Lithuania | 19 / 5 |
| `malaisie` ↔ `malaysia` | eSIM Malaisie / eSIM Malaysia | 99 / 2 |
| `malte` ↔ `malta` | eSIM Malte / eSIM Malta | 10 / 6 |
| `maroc` ↔ `morocco` | eSIM Maroc / eSIM Morocco | 72 / 9 |
| `maurice` ↔ `mauritius` | eSIM Maurice / eSIM Mauritius | 74 / 2 |
| `mexique` ↔ `mexico` | eSIM Mexique / eSIM Mexico | 78 / 2 |
| `moldavie` ↔ `moldova` | eSIM Moldavie / eSIM Moldova | 22 / 2 |
| `norvege` ↔ `norway` | eSIM Norvège / eSIM Norway | 23 / 2 |
| `nouvelle-zelande` ↔ `new-zealand` | eSIM Nouvelle-Zélande / eSIM New Zealand | 53 / 28 |
| `pologne` ↔ `poland` | eSIM Pologne / eSIM Poland | 24 / 1 |
| `republique-tcheque` ↔ `czech-republic` | eSIM République tchèque / eSIM Czech Republic | 27 / 2 |
| `roumanie` ↔ `romania` | eSIM Roumanie / eSIM Romania | 27 / 1 |
| `royaume-uni` ↔ `united-kingdom` | eSIM Royaume-Uni / eSIM United Kingdom | 33 / 1 |
| `russie` ↔ `russia` | eSIM Russie / eSIM Russia | 25 / 9 |
| `saint-christophe-et-nieves` ↔ `saint-kitts-and-nevis` | eSIM Saint-Christophe-et-Niévès / eSIM Saint Kitts and Nevis | 16 / 2 |
| `saint-vincent-et-les-grenadines` ↔ `saint-vincent-and-the-grenadines` | eSIM Saint-Vincent-et-les-Grenadines / eSIM Saint Vincent and the Grenadines | 18 / 2 |
| `sainte-lucie` ↔ `saint-lucia` | eSIM Sainte-Lucie / eSIM Saint Lucia | 18 / 2 |
| `serbie` ↔ `serbia` | eSIM Serbie / eSIM Serbia | 24 / 2 |
| `singapour` ↔ `singapore` | eSIM Singapour / eSIM Singapore | 34 / 60 |
| `slovaquie` ↔ `slovakia` | eSIM Slovaquie / eSIM Slovakia | 19 / 5 |
| `slovenie` ↔ `slovenia` | eSIM Slovénie / eSIM Slovenia | 19 / 5 |
| `suede` ↔ `sweden` | eSIM Suède / eSIM Sweden | 21 / 1 |
| `suisse` ↔ `switzerland` | eSIM Suisse / eSIM Switzerland | 30 / 1 |
| `tadjikistan` ↔ `tajikistan` | eSIM Tadjikistan / eSIM Tajikistan | 19 / 5 |
| `thailande` ↔ `thailand` | eSIM Thaïlande / eSIM Thailand | 76 / 24 |
| `turquie` ↔ `turkey` | eSIM Turquie / eSIM Turkey | 67 / 21 |

### 2.3 Catégorie C — bundles multi-pays / régionaux (47 slugs, 1 440 offres)

- **Intention probable** : voyage **multi-pays** (« esim europe », « esim asie »,
  « esim USA et Canada »), distincte du pays seul. La SERP (§5) confirme un
  format dominant propre : pages régionales/multipays des concurrents
  (Airalo « Asia eSIM », plans Europe 28/41 pays, etc.). **Ces entrées ne
  doivent pas être fusionnées avec les pages pays.**
- **Problème propre à C** : le recouvrement **entre bundles** (sous-ensembles
  et variantes du même périmètre sous des noms EN opaques : « (30+ areas) »,
  « AUKUS(3 countries) », « GCC (6 areas) »). Décisions par grappe,
  **conditionnées** à la vérification des listes de pays couverts par offre
  (données fournisseur absentes de ce lot — §3) : sans ces listes, on
  fusionne des noms, pas des couvertures.

**C1 — Europe** (`europe-30-areas` 12, `europe-40-areas` 11,
`europe-40-areas-morocco` 9, `europe-australia-48-areas` 2, `asia-europe` 65) :
conserver **1 primaire Europe** (choisir entre 30 et 40 areas selon la
couverture réelle vérifiée, pas selon le nom) ; `europe-40-areas-morocco`
à conserver distincte **seulement si** l'ajout du Maroc est réel et vendu ;
`asia-europe` distincte (périmètre bi-continental) ; les autres en fusion
différée. Titres EN à retraduire en FR au lot contenu (« Europe (40+ pays) »).

**C2 — Asie** (`asia-7-areas` 15, `asia-12-areas` 14, `asia-20-areas` 17,
`southeast-asia-4…` 65, `southeast-asia-5…` 65, `central-asia` 14,
`central-asia-4-areas` 19, `brunei-indonesia-malaysia` 65,
`singapore-malaysia` 3, `singapore-malaysia-thailand` 14,
`singapore-malaysia-vietnam-thailand-indonesia` 3, `japan-south-korea` 69,
`china-japan-south-korea` 65, `china-mainland-japan-south-korea` 14,
`australia-new-zealand` 70) : conserver au maximum **1 bundle « Asie » large,
1 « Asie du Sud-Est », 1 « Asie centrale »** (départager `central-asia` vs
`-4-areas` sur la couverture), plus les paires d'itinéraire précis à forte
offre (`australia-new-zealand`, `japan-south-korea`). Les variantes
emboîtées (7/12/20 areas ; chaînes Singapore-Malaysia-…) en fusion différée
vers la primaire de leur grappe. `asia-7-areas` a le prix « dès » le plus bas
(3,90 €) : la primaire ne se choisit pas au seul nom, vérifier prix/volumes réels.

**C3 — Chine / Greater China** (`china-mainland` 13, `china-mainland-hk` 1,
`china-mainland-hk-macao` 24, `china-hong-kong-macao` 65,
`greater-china-cn-hk-mo-tw` 65, `hong-kong-macao` 65, `hong-kong-china` 2,
`macao-china` 2 — hors primaire pays `chine`/`china` traitée en B) :
`chine` (primaire B, 53 off.) couvre censément la Chine seule ;
`china-mainland` est un **quasi-doublon d'intention** de `chine`
(« mainland » = le pays lui-même) → fusion différée vers `chine`.
Conserver au plus **2 bundles** : un « Chine + Hong Kong + Macao » et,
si sa couverture le justifie, `hong-kong-macao` (itinéraire 2 territoires).
`china-mainland-hk` (1 offre) et `hong-kong-china`/`macao-china` (2 off.)
s'absorbent. `greater-china` ne survit que si Taiwan y est réellement inclus
et distinct de `chine`+`hong-kong-macao`. **Aucune promesse WhatsApp/VPN**
sur ces pages sans preuve fournisseur (§6).

**C4 — Amériques** (`usa-canada` 68, `usa-canada-mexico` 65,
`north-america-3-areas` 23, `guam-usa` 65, `south-america-15-areas` 12) :
`north-america-3-areas` recoupe vraisemblablement `usa-canada-mexico`
(3 zones = USA/Canada/Mexico) → doublon probable, fusion différée après
vérification de couverture. Conserver `usa-canada` et `usa-canada-mexico`
si les couvertures diffèrent réellement (le Mexique en plus) ; `guam-usa`
distinct (itinéraire précis) ; `south-america-15-areas` distinct.

**C5 — Afrique / Moyen-Orient / Golfe** (`africa-25-areas` 5, `east-africa` 65,
`middle-east` 5, `middle-east-africa-17` 65, `middle-east-north-africa` 10,
`gcc-6-areas` 10, `gulf-region` 11) : conserver `east-africa` (ou
`africa-25-areas` selon couverture/prix réels — 65 vs 5 offres affichées,
le plafond-65 doit être levé avant de trancher) et **1 bundle Golfe/Moyen-Orient**
parmi `gcc-6-areas` / `gulf-region` / `middle-east` (mêmes intentions
« esim pays du Golfe » : vérifier les 6 pays GCC). `middle-east-africa-17`
distinct seulement si le couplage Moyen-Orient+Afrique est réel.
`gulf-region` (orphelin `-region` de A) entre ici : pas de primaire pays,
destin de bundle.

**C6 — Caraïbes** (`caribbean-20-areas` 10, `dutch-caribbean` 65) : conserver
les deux **sous réserve** de couverture (Caraïbes large vs Caraïbes néerlandaises) ;
si `dutch-caribbean` est un sous-ensemble, il reste une intention d'itinéraire
française identifiable (ABC islands) — arbitrage couverture au mandat.

**C7 — Itinéraires précis sans doublon nommé** (`aukus-3-countries` 6,
`balkans-5-areas` 13, `caucasus-mountains` 65, `ireland-slovenia` 20,
`ireland-uk` 9) : **conserver distincts** (aucun recouvrement nominal avec
une autre page). Titres EN opaques (AUKUS, Caucasus Mountains) : retraduction
FR + pays listés au lot contenu, sinon la page ne répond à aucune requête FR
lisible malgré le produit réel.

**Alerte comptage-65** : 15 slugs affichent exactement 65 offres (dont 10
bundles C). Avant toute fusion C, le technique doit établir si 65 est un
plafond d'affichage/sync ou un compte réel — sinon les choix C1–C5 reposent
sur des comptes tronqués. Les pages échantillonnées concordent cartes↔radios,
ce qui suggère un plafond amont (sync ou requête), à confirmer en base.

| Slug bundle | Nom affiché | Région servie | Offres | Prix dès |
|---|---|---|---|---|
| `aukus-3-countries` | eSIM AUKUS(3 countries) | International | 6 | Dès 4,90 € |
| `africa-25-areas` | eSIM Africa (25+ areas) | Afrique | 5 | Dès 8,90 € |
| `asia-europe` | eSIM Asia & Europe | Europe | 65 | Dès 4,90 € |
| `asia-12-areas` | eSIM Asia (12 areas) | Asie | 14 | Dès 4,90 € |
| `asia-20-areas` | eSIM Asia (20 areas) | Asie | 17 | Dès 5,90 € |
| `asia-7-areas` | eSIM Asia (7 areas) | Asie | 15 | Dès 3,90 € |
| `australia-new-zealand` | eSIM Australia & New Zealand | International | 70 | Dès 4,90 € |
| `balkans-5-areas` | eSIM Balkans (5+ areas) | International | 13 | Dès 4,90 € |
| `brunei-indonesia-malaysia` | eSIM Brunei & Indonesia & Malaysia | International | 65 | Dès 11,90 € |
| `caribbean-20-areas` | eSIM Caribbean (20+ areas) | Caraïbes | 10 | Dès 6,90 € |
| `caucasus-mountains` | eSIM Caucasus Mountains | International | 65 | Dès 5,90 € |
| `central-asia` | eSIM Central Asia | Asie | 14 | Dès 3,90 € |
| `central-asia-4-areas` | eSIM Central Asia (4 areas) | Asie | 19 | Dès 4,90 € |
| `china-hong-kong-macao` | eSIM China & Hong Kong & Macao | International | 65 | Dès 4,90 € |
| `china-japan-south-korea` | eSIM China & Japan & South Korea | International | 65 | Dès 4,90 € |
| `china-mainland-hk` | eSIM China (mainland & HK) | International | 1 | Dès 7,90 € |
| `china-mainland-hk-macao` | eSIM China (mainland HK Macao) | International | 24 | Dès 3,90 € |
| `china-mainland` | eSIM China mainland | International | 13 | Dès 3,90 € |
| `china-mainland-japan-south-korea` | eSIM China mainland & Japan & South Korea | International | 14 | Dès 4,90 € |
| `dutch-caribbean` | eSIM Dutch Caribbean | Caraïbes | 65 | Dès 20,90 € |
| `east-africa` | eSIM East Africa | Afrique | 65 | Dès 13,90 € |
| `europe-30-areas` | eSIM Europe (30+ areas) | Europe | 12 | Dès 5,90 € |
| `europe-40-areas` | eSIM Europe (40+ areas) | Europe | 11 | Dès 6,90 € |
| `europe-40-areas-morocco` | eSIM Europe (40+ areas) & Morocco | Europe | 9 | Dès 8,90 € |
| `europe-australia-48-areas` | eSIM Europe+ & Australia (48 areas) | Europe | 2 | Dès 18,90 € |
| `gcc-6-areas` | eSIM GCC (6 areas) | International | 10 | Dès 7,90 € |
| `greater-china-cn-hk-mo-tw` | eSIM Greater China (CN/HK/MO/TW) | International | 65 | Dès 4,90 € |
| `guam-usa` | eSIM Guam & USA | International | 65 | Dès 6,90 € |
| `gulf-region` | eSIM Gulf Region | International | 11 | Dès 4,90 € |
| `hong-kong-macao` | eSIM Hong Kong & Macao | International | 65 | Dès 4,90 € |
| `hong-kong-china` | eSIM Hong Kong (China) | International | 2 | Dès 5,90 € |
| `ireland-slovenia` | eSIM Ireland & Slovenia | International | 20 | Dès 3,90 € |
| `ireland-uk` | eSIM Ireland & UK | International | 9 | Dès 4,90 € |
| `japan-south-korea` | eSIM Japan & South Korea | International | 69 | Dès 4,90 € |
| `macao-china` | eSIM Macao (China) | International | 2 | Dès 5,90 € |
| `middle-east` | eSIM Middle East | Moyen-Orient | 5 | Dès 11,90 € |
| `middle-east-africa-17` | eSIM Middle East & Africa (17) | Afrique | 65 | Dès 8,90 € |
| `middle-east-north-africa` | eSIM Middle East & North Africa | Afrique | 10 | Dès 11,90 € |
| `north-america-3-areas` | eSIM North America (3 areas) | Amérique du Nord | 23 | Dès 4,90 € |
| `singapore-malaysia` | eSIM Singapore & Malaysia | International | 3 | Dès 3,90 € |
| `singapore-malaysia-thailand` | eSIM Singapore & Malaysia & Thailand | International | 14 | Dès 3,90 € |
| `singapore-malaysia-vietnam-thailand-indonesia` | eSIM Singapore & Malaysia & Vietnam & Thailand & Indonesia | International | 3 | Dès 4,90 € |
| `south-america-15-areas` | eSIM South America (15+ areas) | Amérique du Sud | 12 | Dès 8,90 € |
| `southeast-asia-4-sg-my-th-id` | eSIM Southeast Asia 4 (SG/MY/TH/ID) | Asie | 65 | Dès 4,90 € |
| `southeast-asia-5-sg-my-th-vn-id` | eSIM Southeast Asia 5 (SG/MY/TH/VN/ID) | Asie | 65 | Dès 4,90 € |
| `usa-canada` | eSIM USA & Canada | International | 68 | Dès 4,90 € |
| `usa-canada-mexico` | eSIM USA & Canada & Mexico | International | 65 | Dès 5,90 € |

### 2.4 Catégorie D — singletons codés (105 slugs, 2 834 offres)

**Action : conserver distincts, aucune fusion.** Un pays = une intention =
une URL, conforme au format SERP pays. 12 d'entre eux portent un nom EN
codé (`aland-islands`…) : ce sont des problèmes de **contenu** (nom/résumé FR
à créer au lot contenu), pas de duplication — aucun slug jumeau à absorber.
Liste (offres entre parenthèses) :

`aland-islands` (14 off.), `algerie` (30 off.), `angola` (15 off.), `anguilla` (16 off.), `armenie` (24 off.), `aruba` (10 off.), `azerbaidjan` (26 off.), `bahamas` (20 off.), `bahrein` (78 off.), `belize` (17 off.), `benin` (24 off.), `bermudes` (17 off.), `burkina-faso` (21 off.), `cameroun` (24 off.), `central-african-republic` (4 off.), `chili` (24 off.), `colombie` (22 off.), `congo-brazzaville` (24 off.), `congo-kinshasa` (21 off.), `costa-rica` (21 off.), `cote-divoire` (20 off.), `curacao` (20 off.), `dominique` (19 off.), `egypte` (78 off.), `equateur` (24 off.), `espagne` (28 off.), `eswatini` (23 off.), `ethiopie` (11 off.), `fidji` (69 off.), `gabon` (27 off.), `gibraltar` (23 off.), `groenland` (22 off.), `guadeloupe` (18 off.), `guatemala` (25 off.), `guernesey` (17 off.), `guinea` (22 off.), `guinea-bissau` (21 off.), `guyana` (25 off.), `guyane-francaise` (14 off.), `haiti` (20 off.), `honduras` (27 off.), `iles-feroe` (17 off.), `iles-vierges-britanniques` (15 off.), `irak` (78 off.), `iran` (68 off.), `isle-of-man` (17 off.), `italie` (34 off.), `jersey` (17 off.), `jordanie` (79 off.), `kazakhstan` (24 off.), `kenya` (23 off.), `kirghizistan` (24 off.), `koweit` (18 off.), `liberia` (14 off.), `libya` (24 off.), `macedoine-du-nord` (19 off.), `madagascar` (12 off.), `malawi` (25 off.), `mali` (4 off.), `martinique` (15 off.), `mauritania` (12 off.), `mayotte` (15 off.), `monaco` (24 off.), `mongolie` (73 off.), `montserrat` (14 off.), `mozambique` (17 off.), `nauru` (15 off.), `nicaragua` (24 off.), `niger` (22 off.), `oman` (28 off.), `ouganda` (24 off.), `ouzbekistan` (22 off.), `pakistan` (24 off.), `palau` (68 off.), `palestine` (68 off.), `papouasie-nouvelle-guinee` (15 off.), `paraguay` (25 off.), `pays-bas` (34 off.), `perou` (30 off.), `polynesie-francaise` (69 off.), `porto-rico` (10 off.), `qatar` (81 off.), `republique-dominicaine` (79 off.), `rwanda` (20 off.), `saint-barthelemy` (15 off.), `saint-martin` (15 off.), `salvador` (13 off.), `samoa` (23 off.), `san-marino` (15 off.), `senegal` (27 off.), `seychelles` (25 off.), `soudan` (10 off.), `suriname` (75 off.), `tanzanie` (20 off.), `tchad` (20 off.), `timor-leste` (68 off.), `tonga` (15 off.), `trinite-et-tobago` (21 off.), `tunisie` (27 off.), `uruguay` (21 off.), `vanuatu` (15 off.), `vatican-city` (15 off.), `venezuela` (11 off.), `zambie` (28 off.), `zimbabwe` (10 off.)

### 2.5 Synthèse des décisions

| Catégorie | Décision | Primaire | Effet si exécutée (mandat futur) |
|---|---|---|---|
| A (26 groupes) | Fusion différée des offres + 301 | Slug codé (resp. `-mv`/`-tw`) | −26 URLs, 0 offre perdue (ingestion) |
| B (69 paires) | Fusion différée des offres + 301 | Slug FR codé | −69 URLs, 0 offre perdue (ingestion) |
| C (47 bundles) | Conserver distincts par grappe ; fusions intra-grappe conditionnées aux couvertures | 1–2 primaires par grappe C1–C5 | −15 à −25 URLs selon couvertures vérifiées |
| D (105) | Conserver | — | Inchangé |
| Facettes `region=` | **Noindex** (§4) | `/destinations` | −9 URLs indexables |

Population résultante indicative : 342 − 26 − 69 − ~20 − (secondaires C
absorbées) ≈ **225–235 pages destinations**, à recalculer après levée des
prérequis §3. Ce chiffre est une conséquence arithmétique des décisions,
pas une cible de trafic.

## 3. Prérequis transverses avant toute fusion (validation croisée)

1. **Technique — overlap d'offres** : pour chaque paire A/B et grappe C,
   comparer en base les SKU, volumes, validités, prix EUR et **listes de pays
   couverts** des deux côtés (la base locale est absente de ce lot ; la base
   DO doit être lue en lecture seule au mandat fusion). Trancher :
   SKU identiques → canonical/301 simple ; SKU distincts → ingestion des
   offres sur la primaire avant 301.
2. **Technique — plafond 65** : établir la nature du compte 65 (snapshots
   ci-dessus) avant tout arbitrage C fondé sur les volumes d'offres.
3. **Technique — sitemap et maillage** : le sitemap actuel contient les 342
   slugs ; chaque fusion doit retirer la secondaire du sitemap, des cartes
   `/destinations` et des liens « Autres destinations », et la rediriger en
   301 (308 serait possible mais 301 est le choix d'équivalence produit ;
   arbitrage technique au mandat). Tester le HTML servi après coup.
4. **Contenu — résumés fusionnés** : le résumé de la primaire doit intégrer
   les différentiels réels absorbés (prix dès recalculé, volumes) sans
   promesse inventée ; les titres EN des bundles C survivants sont retraduits.
5. **Mesure** : sans GSC avant le domaine, l'effet d'une fusion ne sera
   observable qu'après bascule (analyste §4). Consigner chaque fusion au
   journal d'annotations du lot B-15 ; ne pas fusionner en masse le jour de
   la bascule de domaine (confusion des causes).

## 4. Avis motivé B-03 — facettes `/destinations?region=`

**Recommandation : `noindex,follow` + canonical vers `/destinations` (sans
paramètre) pour les 9 facettes `region=`, au même titre que `?q=` déjà
traité. La canonical auto-référente provisoire du lot technique doit être
retirée.** Décision qui tranche la provisoire, à valider par le technique
au mandat d'implémentation.

Preuves (GET réels 2026-12-19, §1.1) : les 9 facettes servent
Europe 53, Asie 38, Afrique 46, Moyen-Orient 12, Amérique du Nord 13,
Amérique du Sud 14, Caraïbes 26, Océanie 9, International 131 destinations ;
**même meta description générique pour les 9**, title seul à varier
(« Destinations eSIM — <Région> »), corps = sous-ensemble des cartes de
`/destinations`. Aucun texte propre, aucun prix propre, aucune offre propre.

Arguments :
1. **Pas de contenu propre, pas d'indexation.** Une facette qui liste les
   mêmes cartes que `/destinations` et les pages pays, avec la même
   description, est une vue de navigation — pas une page de réponse. L'indexer
   crée 9 URLs quasi-dupliquées en concurrence avec `/destinations` (titres
   proches : « Destinations eSIM — Europe » vs « Destinations eSIM »).
2. **L'intention régionale d'achat est déjà servie par des produits** :
   « esim europe / asie / afrique » en SERP (§5) répondent par des pages
   **bundle avec offres et prix** (catégorie C), pas par des listes filtrées
   sans prix. La facette ne peut pas satisfaire cette intention mieux que
   le bundle ; elle la servirait même moins bien (aucun forfait à acheter).
3. **`International` (131) est un artefact interne** (§1.2) : l'indexer
   figerait comme landing page le seau des entrées non rattachées, voué à
   disparaître après les fusions A/B. Idem, à moindre titre, « Océanie » (9).
4. **La taxonomie va changer** : après fusions, les régions servies et leurs
   volumes seront recalculés (la couche EN sans code disparaît). Indexer
   maintenant des URLs dont le contenu va changer de moitié est un coût de
   migration sans bénéfice.
5. **Cohérence avec `?q=`/`?tri=`** : recherche et tri sont déjà en
   noindex/canonical-base. La facette région est le même type d'état de
   navigation ; la traiter différemment exigerait un contenu propre qu'elle
   n'a pas.

**Conditions de réexamen** (toutes requises, lot contenu+technique ultérieur) :
intro éditoriale unique par région (pays et bundles couverts, prix dès réels
des bundles), sélection curatée plutôt que liste exhaustive, taxonomie
stabilisée post-fusions, canonical auto-référente et entrée au sitemap
seulement alors, mesure GSC post-domaine. Tant qu'elles ne sont pas réunies :
noindex,follow (les pages restent crawlées et transmettent le jus via les
liens cartes). Ne pas bloquer `?region=` dans robots.txt (empêcherait
l'application du noindex). Note annexe : la canonical servie pour
`Amérique du Nord` ré-encode l'espace en `%20` alors que le lien utilise `+` —
à normaliser par le technique lors de l'implémentation B-03, sans impact
sur la présente recommandation.

## 5. Preuve SERP qualitative (échantillon du 2026-12-19)

Méthode : 12 requêtes websearch FR le 2026-12-19 (locale FR par défaut de
l'outil, résultats variables selon localisation/personnalisation/date —
à ne pas lire comme des positions). Aucun volume n'est inféré de la seule
présence d'un résultat.

| Requête | Format dominant observé | Lecture pour le mapping |
|---|---|---|
| `esim Japon forfait data voyage acheter` | Pages produit pays (RapidSIM, HolaFly, Daftar…) avec prix dès, QR, rechargeable | Pays seul = **1 page produit** : confirme A/B (un seul slug pays) |
| `esim France forfait data` | Pages produit pays FR/EN (GOMO, VoyaSIM, Soovia…), comparaisons de prix entre fournisseurs dans la SERP | Idem ; la comparaison de prix se fait **dans** la page pays (nos pages comparent déjà nos offres entre elles) |
| `esim Vietnam forfait voyage acheter` | Pages produit pays (Airalo, Saily, Orange…) | Idem A (`vietnam`+`vietnam-region` = 1 intention) |
| `esim États-Unis USA forfait voyage` | Pages produit pays FR (« eSIM États-Unis », esimity/booking…) | La formulation FR « États-Unis » domine les titres FR : primaire B = slug FR `etats-unis` |
| `esim Europe multipays forfait voyage` | Pages **régionales multipays** (Airalo 28/41 pays, guides « best eSIM for Europe ») + guides éditoriaux | Intention multipays distincte du pays → catégorie C à conserver, 1 primaire par grappe |
| `esim Asie multipays Southeast Asia eSIM voyage` | Pages régionales Asie / Asie du Sud-Est + guides comparatifs région-vs-pays | C2 : Asie large et Asie du Sud-Est sont deux intentions ; les sous-ensembles 7/12/20 areas n'ont pas de format SERP propre observé |
| `esim Afrique multipays forfait voyage` | Pages régionales Afrique (21–35 pays selon les vendeurs) | C5 : 1 bundle Afrique suffit en tête ; les variantes se départagent à la couverture |
| `esim monde global mondiale forfait international pays` | Pages « global/worldwide » (117–180+ pays) + comparatifs internationaux | **Cluster non couvert** : aucun bundle mondial au catalogue (le plus large est régional). Ne pas créer de page « monde » sans produit mondial réel (§6) |
| `esim Chine WhatsApp VPN contourner` | **Guides « no VPN needed »** explicites (routage hors Chine, WhatsApp/Google fonctionnels) chez de nombreux concurrents | Cas d'usage Chine réel et monétisé en SERP ; **aucune preuve fournisseur** pour nos offres Chine en base → ne pas publier l'allégation sans vérification (§6) |
| `recharger eSIM top up recharge forfait data` | FAQs et pages « top up » des vendeurs (add-on data sur eSIM existante) | Intention post-achat réelle ; notre parcours public top-up = **absent** (§6) |
| `comparatif meilleure eSIM voyage Airalo Holafly avis` | Comparatifs éditoriaux FR dominants (LesNumériques, Milesopedia…) + pages éditeur | Format comparatif = intention informationnelle distincte ; **non couverte** par le site (§6) |
| `comment installer eSIM QR code téléphone compatible` | Tutoriels/guide d'installation pas-à-pas (iPhone/Android) | Couvert partiellement par le gabarit destination (étapes génériques) ; un guide dédié serait du lot contenu, pas un doublon de pays |

## 6. Clusters de demande FR : couverts / non couverts (factuel sur le catalogue réel)

| Cluster (intention) | Couverture au 2026-12-19 | Preuve catalogue | Écart / action (ticket futur, aucun produit inventé) |
|---|---|---|---|
| Transactionnel pays seul « esim <pays> » | **Couvert** (200 pays codés + doublons A/B à fusionner) | Cartes `/destinations` : offres et prix dès par pays ; ex. `japon` 144 off. dès 3,90 € | Après fusions A/B : 1 page/pays. Qualité rédactionnelle des résumés = lot contenu (B-08) |
| Transactionnel multipays/région « esim europe/asie/afrique/… » | **Couvert partiellement** (47 bundles, noms EN) | §2.3 : prix dès et offres par bundle | Dédoublonner intra-grappe, retraduire les titres EN, lister les pays couverts (données fournisseur) |
| Transactionnel mondial « esim monde/internationale » | **Non couvert** | Aucun slug bundle mondial dans les 342 ; `aukus-3-countries` est un périmètre fermé | Ne pas créer la page : d'abord vérifier si EchoRoam fournit un produit mondial achetable ; à défaut, ne pas cibler |
| Installation/compatibilité « comment installer, téléphone compatible » | **Partiellement couvert** | Étapes génériques sur chaque page destination (QR code, Wi-Fi requis) ; FAQ accueil | Guide dédié par OS = ticket contenu (B-08), pas de page par pays |
| Recharge / top-up « recharger mon eSIM » | **Non couvert en parcours public** | Intégration fournisseur : `fetchTopupPackages`/`topupEsim` existent (`echoroam.js:303-320`) et la sync note « Recharge : supportée/non » par plan (`sync-echoroam.js:210-212`) ; mais **aucune route top-up dans `app.js`** (grep : seul le message CSRF « Rechargez la page ») | Cluster **produit**, pas éditorial : un lot fonctionnel top-up (si le fournisseur le permet sur nos commandes) précède toute page SEO. Ne pas publier de page « recharge » promettant un parcours inexistant |
| Cas d'usage Chine « WhatsApp/Google sans VPN en Chine » | **Non couvert éditorialement ; allégation non prouvée** | FAQ générique « garder mon numéro et WhatsApp » (`i18n.js:63`) ; pages `chine`/`china` sans mention VPN/routage | Prérequis absolu : preuve fournisseur du routage des plans Chine vendus. Si prouvée : ticket contenu sur la page `chine` fusionnée (pas de page séparée). Si non prouvée : ne rien publier |
| Comparatifs « meilleure eSIM, X vs Y, avis » | **Non couvert** | Aucune page comparatif/guide au catalogue (342 pages = produits) ; les pages destinations comparent seulement nos propres offres | Opportunité éditoriale réelle (SERP §5) mais **hors catalogue produit** : ticket contenu séparé, critères factuels uniquement (prix/volumes réels de notre base, caractéristiques fournisseur vérifiables), aucune note/avis inventé. Ne pas dupliquer par pays |
| « esim pas cher / illimité » | **Indéterminé en volume** | Les cartes n'exposent pas le caractère illimité ; le code sait libeller « Illimité » par offre (`orders.js:75`, `is_unlimited` en base) mais la base locale est absente | Compter les offres illimitées par destination en base au mandat technique avant tout ciblage « illimité » ; le « pas cher » se joue dans les pages pays déjà couvertes (prix dès affichés) |
| EN secondaire (« esim Japan » en anglais) | **Servi par cookie, pas par URL** | Même URL, canonical unique ; `<title>` construit sur `name_fr` même en session EN (analyste §3) | Les 69 slugs EN (B) ne sont pas une stratégie EN : les absorber dans la primaire FR. Toute future stratégie `/en/` = arbitrage architecture séparé |

## 7. Mapping requête → URL cible (synthèse opérationnelle)

| Requête principale (FR) | Intention | URL primaire cible | Statut |
|---|---|---|---|
| `esim <pays>` (200 pays) | Transactionnel pays | `/esim/<slug-pays-codé>` (cat. A/B/D) | Existe — fusionner les jumelles |
| `esim europe / asie / afrique / usa-canada…` | Transactionnel multipays | `/esim/<bundle-primaire-grappe>` (cat. C) | Existe — dédoublonner + retraduire |
| `esim monde / internationale` | Transactionnel mondial | — | **À ne pas cibler** (pas de produit) |
| `recharger eSIM / top-up` | Post-achat | — (parcours produit absent) | **Produit d'abord**, page ensuite |
| `esim chine whatsapp / sans vpn` | Cas d'usage | `/esim/chine` (si preuve fournisseur) | Conditionnel — preuve requise |
| `meilleure esim / comparatif esim` | Informationnel/comparatif | — (page éditoriale à créer, lot contenu) | Non couverte — ticket séparé |
| `comment installer une esim` | Informationnel how-to | `/` (FAQ) ou guide dédié futur | Partiel — lot contenu |

## 8. Limites et prochaine vérification

- **Aucune donnée de moteur** (GSC, outil de volumes, logs) : les intentions
  sont déduites de l'offre réelle + SERP qualitative datée ; la
  cannibalisation A/B est **structurelle** (titres/canonicals/sitemap), pas
  mesurée en impressions. Après bascule domaine : relire ce registre sur les
  requêtes GSC réelles par URL et confirmer/infirmer les primaires.
- **Base DO non lue** (locale absente) : overlap SKU, couvertures pays des
  bundles, comptes « illimité » et plafond-65 restent des prérequis ouverts
  (§3) — les décisions C1–C5 sont conditionnées à ces vérifications.
- **SERP non géolocalisée** : l'outil websearch ne garantit ni le pays ni
  l'appareil ; les formats observés sont des dominantes qualitatives.
- **Catalogue vivant** : la sync EchoRoam peut réintroduire des doublons à
  chaque import (cause racine : insertion sans déduplication sémantique,
  état initial SEO-COORD-06). Le mandat fusion doit inclure une règle de
  sync (rattachement au slug codé existant) sinon le registre vieillira à
  chaque sync — point à porter au lot technique.
- **Prochaine fenêtre** : relecture après (1) décision domaine + 28 j de
  baseline GSC (analyste §2.4), ou (2) exécution des fusions — au plus
  tard à la clôture B-15.

## 9. Exécuté vs différé (ce lot)

**Exécuté (documentaire)** : recomptage complet daté depuis sitemap + HTML
réel (§1) ; registre groupe par groupe A/B/C/D (§2) avec intention, primaire
et action par catégorie ; avis motivé B-03 (§4) ; clusters couverts/non
couverts (§6) ; mapping synthétique (§7) ; notes additives au backlog et à
la mémoire.

**Différé (mandats ultérieurs, validation croisée requise)** : toute fusion,
canonical, 301, noindex facette, modification de sitemap ou de sync ;
vérifications en base (overlap, couvertures, plafond-65) ; contenus
(résumés fusionnés, titres bundles retraduits, guide installation) ;
fonctionnalité top-up ; page comparatif. **Aucun code n'a été modifié.**
