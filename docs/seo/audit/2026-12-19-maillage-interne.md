# SEO maillage interne — B-12 (agent 6/8, exécution locale bornée)

- **Date** : 2026-12-19.
- **Rôle exécuté** : « seo-maillage-interne » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-maillage-interne.md` (exécution
  séquentielle du rôle, **sans prétendre être un subagent natif de cet id**) ;
  sources lues : `2026-12-19-etat-initial.md`, `2026-12-19-backlog.md` (B-12,
  B-07, B-03), `2026-12-19-technique-fondations.md`,
  `2026-12-19-strategie-mots-cles.md`, `2026-12-19-contenu-onpage-geo.md`,
  mémoire `docs/seo/agent-memory/` (INDEX, decisions, learnings), code
  `app/src/web/views/*`, `app/src/services/orders.js`, `app/src/app.js`.
- **Cadrage du propriétaire respecté** : lecture puis action **en local uniquement**
  (templates/service d'offres + tests), périmètre indépendant du domaine définitif.
  **Aucun déploiement, aucun commit, aucune soumission, aucun contact tiers, aucun
  secret.** Le site en ligne est inchangé par ce lot : les preuves « avant » viennent
  du crawl réel du 2026-12-19, les preuves « après » de l'application de test locale
  (`tests/helpers.js`, `startTestApp()`, base mémoire seedée démo). Prix, paiement,
  intégrations et back-office inchangés. **Aucun doublon B-07 fusionné**, aucune page
  créée, aucune URL/canonical modifiée.
- **Contexte revérifié** : production `https://treksim.treksim.workers.dev`
  (temporaire, `noindex` par Host), catalogue réel 342 destinations / 8 597 offres
  aux cartes, `sitemap.xml` en ligne (345 `<loc>`), canonicals auto-référentes,
  facettes `?region=` déjà en `noindex,follow` + canonical `/destinations` (lot
  technique, cohérent avec l'avis B-03), JSON-LD en place (lot contenu), FR/EN par
  cookie sur les mêmes URLs (`app/src/lib/i18n.js`).

## 1. Graphe réel (crawl du 2026-12-19)

### Méthode et périmètre

GET anonymes via `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248`
sur 14 pages (`/`, `/destinations`, `/contact`, `/esim/{japon,france,etats-unis,europe-30-areas}`,
les 7 `/legal/*`) + `/sitemap.xml`, parsing des `<a href>` réels (cible normalisée
au chemin, texte visible et `aria-label` conservés), croisé avec le code des gabarits.
**Limite** : les 342 fiches n'ont pas été crawlées une à une ; leur maillage sortant
est déduit du gabarit unique `destinationPage` + du handler (`app.js:727-729` :
même région, hors soi, `slice(0, 6)`) et vérifié sur 4 fiches échantillons.
La base Durable Object n'a pas été lue (pas d'accès) : les flags `is_popular` de
production ne sont pas énumérables ici — voir §2.3.

### Population et profondeurs (depuis l'accueil)

| Fait | Mesure réelle 2026-12-19 |
|---|---|
| Sitemap en ligne | **345 `<loc>`** = `/` + `/destinations` + `/contact` + **342 `/esim/<slug>`** |
| `/destinations` | **342 slugs `/esim/*` uniques liés** (684 ancres = 2/cartes), ensemble **identique** au sitemap (différence symétrique = ∅) |
| Accueil → fiches | 12 fiches uniques en profondeur 1 (raccourcis ×5 + cartes ×12, 29 occurrences `/esim/*`), les 330 autres à **profondeur minimale 2** via `/destinations` (lien direct header/footer/cartes) |
| Fiche → fiches liées (« Autres destinations ») | **6 par fiche** dans la même région (`app.js:727-729`), vérifié sur japon/france/etats-unis/europe-30-areas (32 ancres/page échantillon) |
| Hubs | Header (toutes pages) : `/`, `/destinations`, `/#comment-ca-marche`, `/contact` ; footer (toutes pages) : les mêmes + 4 légales ; fil d'Ariane des fiches : Accueil → Destinations → fiche, conforme au `BreadcrumbList` JSON-LD |
| `/contact` | Profondeur 1 (header + footer de toutes les pages) |

Conclusion de profondeur : **aucune fiche n'exige plus de 2 clics** depuis l'accueil
(1 pour les 12 de la vitrine, 2 pour toutes via `/destinations`), et la fiche offre
en retour un lien vers `/destinations` (breadcrumb + bouton « Toutes les destinations »)
et 6 related. Le graphe est donc déjà plat et crawlable en HTML serveur (aucune
découverte dépendante du JS au-delà des suggestions de recherche, doublées par les
liens cartes). Ce constat est un indicateur interne de crawl, pas une métrique de valeur.

### Pages orphelines

Rapprochement crawl × sitemap × gabarits, hors zones privées/noindex intentionnelles
(`/compte*`, `/admin/*`, `/commande`, `/order/*`, `/connexion`, `/inscription`,
`/demo-paiement/*`, `/healthz`, `/api/*`) :

| Page | Entrants observés | Décision |
|---|---|---|
| 342 `/esim/*` | Toutes liées depuis `/destinations` (profondeur ≤ 2) et au sitemap | **Aucune orpheline** |
| `/contact`, `/destinations`, `/` | Header/footer sitewide | Profondeur 1 |
| `/legal/{mentions-legales,cgv,confidentialite,remboursement}` | Footer de toutes les pages (profondeur 1) | — |
| `/legal/cookies` | Liens contextuels dans les textes mentions-legales/confidentialité/CGV (profondeur 2 via une page légale) | Pas orpheline au sens graphe complet ; non liée au footer — acceptable pour un brouillon `noindex` (B-02 non clos), réexamen à la finalisation juridique |
| `/legal/usage-acceptable` | Liens contextuels CGV/remboursement (profondeur 2) | Idem cookies |
| **`/legal/dpa`** | **0 entrant** sur les 14 pages crawlées, 0 lien dans les gabarits et les textes légaux ; page en 200 mais `noindex,nofollow`, brouillon (13 placeholders) | **Orpheline volontaire maintenue** — voir §3.2 |

### Ancres : inventaire

Dominantes **descriptives** (majorité) : titre de carte « eSIM {nom localisé} »
(×2/cartes, la seconde occurrence est la flèche à `aria-label` « Voir les forfaits
eSIM {nom} » localisé via `see_plans`), raccourcis accueil « {nom} », cartes liées
« {nom} + prix dès », fil d'Ariane, liens légaux nommés dans le footer et les textes.
Points faibles constatés :

1. **Flèches à texte visible vide** (342 sur `/destinations`, 12 sur l'accueil) :
   compensées par un `aria-label` descriptif localisé — acceptable, non modifié.
2. **Ancres dupliquées par les paires B-07** : « eSIM Afghanistan » pointe à la fois
   `/esim/afghanistan` et `/esim/afghanistan-region` (idem Canada, France… sur la
   page liste). Conséquence directe des doublons non fusionnés — **différé B-07**,
   aucun slug touché dans ce lot ; la sélection curatoriale (§2) cesse en revanche
   de les propager en vitrine.
3. **Libellés génériques courts** : footer « Support » → `/contact` ; `aria-label`
   d'interface codés en dur en FR dans les gabarits (marque « TrekSIM, accueil »,
   fil d'Ariane, navigation « Sur cette page ») — corrigés en §3.1 via le dictionnaire.
4. **Maintenus motivés** : « Aide »/« Help » (header, contexte navigation explicite),
   « Voir les forfaits » (hero fiche → `#forfaits`), bascule « FR/EN » (groupe
   `role="group"` libellé « Langue »), marque « TrekSIM » → `/`, « Toutes les
   destinations » → `/destinations`. Aucun « cliquez ici » / « en savoir plus »
   relevé dans l'échantillon.

## 2. Sélection « populaires » de l'accueil : avant / après

### 2.1 Avant (réel en ligne + code)

- **Code** : l'accueil prend `destinations.slice(0, 12)` (cartes) et `slice(0, 5)`
  (raccourcis) de la liste ordonnée `is_popular DESC, name_fr ASC`
  (`orders.js`, `public.js:53-54`). La sync EchoRoam insère les nouvelles destinations
  avec `is_popular = 0` en dur (`sync-echoroam.js:310-311`) ; les lignes reprises
  d'une démo conservent leur flag (les `UPDATE` de reprise `sync-echoroam.js:283-296`
  ne touchent pas `is_popular`). La démo seedée en déclare 12 (portugal, japon,
  italie, espagne, grece, thailande, maroc, canada, etats-unis, turquie, allemagne,
  egypte — `data/demo-countries.js`).
- **Réel** : les 12 premières fiches uniques liées depuis l'accueil en ligne sont
  **alphabétiques par nom** et propagent les doublons B-07 côte à côte :
  `aukus-3-countries`, `afghanistan`, `afghanistan-region`, `africa-25-areas`,
  `afrique-du-sud`, `aland-islands`, `albania`, `albanie`, `algerie`, `allemagne`,
  `andorra`, `andorre`. Aucun avantage « populaire » n'est visible dans cet ordre :
  en production, aucun des 12 ne doit son rang à un flag (la base DO n'est pas lue
  ici, ce rang est le fait observé, pas une énumération des flags — §2.3).
- **Verdict** : la section « Destinations populaires » est un **tri alphabétique
  déguisé**, confirmé en réel (constat SEO-COORD-11 de l'état initial).

### 2.2 Après (local, non déployé) : sélection curatoriale déterministe

Implémentation propre et testable, aucun changement au back-office :

- `app/src/services/orders.js` : nouvelle constante **`CURATED_DESTINATION_SLUGS`**
  (12 slugs, ordre d'affichage) + helper pur **`sortDestinationsByCuratedSelection`**
  appliqué en sortie de `listDestinations`. Les slugs curatorials présents passent
  en tête **dans l'ordre de la constante** ; un slug absent de la base est ignoré ;
  le reste conserve l'ordre SQL existant (`is_popular DESC, name_fr ASC`) en repli
  stable. Le helper ne mute pas son entrée.
- Effets cohérents par construction : l'accueil (`slice(0, 12)`/`(0, 5)` inchangés
  dans la vue) affiche exactement la sélection ; `/destinations` sans tri explicite
  (« Populaires d’abord ») commence par la même sélection via `searchDestinations` ;
  les tris explicites `?tri=az`/`?tri=prix` restent inchangés (`app.js` retraite
  après coup) ; les « Autres destinations » d'une fiche héritent de la sélection
  dans leur région. Noms localisés existants (`localizedName`) : FR/EN compatibles
  sans nouvelle chaîne.

**Les 12 slugs** — chacun vérifié **présent dans le sitemap en ligne du 2026-12-19**,
primaire au sens du registre B-07 quand un doublon existe (offres = cartes
`/destinations` du registre mots-clés) :

| Rang | Slug | Cat. B-07 | Offres (cartes) | Justification éditoriale (qualitative, aucune métrique de demande) |
|---:|---|---|---:|---|
| 1 | `japon` | B, primaire FR | 144 | Destination voyage FR majeure, plus gros jeu d'offres du catalogue |
| 2 | `etats-unis` | B, primaire FR | 64 | Idem, intention « esim États-Unis » dominante en SERP FR (§5 stratégie) |
| 3 | `france` | A, slug codé | 30 | Marché domestique FR, primaire contre `france-region` |
| 4 | `espagne` | D | 28 | Destination FR très fréquente, singleton codé |
| 5 | `italie` | D | 34 | Idem |
| 6 | `thailande` | B, primaire FR | 76 | Asie du Sud-Est, fort jeu d'offres |
| 7 | `maroc` | B, primaire FR | 72 | Afrique du Nord francophone |
| 8 | `canada` | A, slug codé | 81 | Amérique du Nord, primaire contre `canada-region` (1 offre) |
| 9 | `turquie` | B, primaire FR | 67 | Europe/Asie, fort jeu d'offres |
| 10 | `royaume-uni` | B, primaire FR | 33 | Europe, primaire contre `united-kingdom` (1 offre) |
| 11 | `portugal` | A, slug codé | 28 | Europe, primaire contre `portugal-region` (1 offre) |
| 12 | `europe-30-areas` | C1, primaire **provisoire** | 12 | Intention multipays « esim Europe » distincte du pays seul ; choix 30 vs 40 areas **à confirmer sur les couvertures réelles** au mandat fusion C (prérequis B-07 §3) — en attendant, un seul bundle en vitrine, zéro doublon de grappe propagé |

Sur la base seedée de test, `europe-30-areas` est absente (catalogue démo) : les
11 autres ouvrent la liste, le 12ᵉ rang est le repli — comportement testé (§4).
En production (après déploiement de ce lot par l'orchestrateur), les 12 cartes et
les 5 raccourcis de l'accueil seront exactement cette liste, dans cet ordre.

### 2.3 Limite de preuve sur `is_popular` en production

La base Durable Object n'a pas été lue dans ce lot (aucun accès) : impossible
d'énumérer les flags réels. Le code établit que toute ligne créée par la sync vaut 0
et qu'une ligne reprise conserve son flag ; le réel en ligne établit que l'ordre
servi est alphabétique sur les 12 premiers. La sélection curatoriale rend ce débat
sans objet pour l'affichage : elle prime sur le flag, qui ne sert plus qu'au repli.

## 3. Ancres corrigées et orpheline maintenue

### 3.1 Corrigé en local (sûr, borné, FR+EN via `app/src/lib/i18n.js`)

| Emplacement | Avant | Après | Fichier |
|---|---|---|---|
| Footer, lien `/contact` | « Support » / « Support » | « Contacter le support » / « Contact support » (valeurs `footer_support`) | `i18n.js` |
| Marque header (`aria-label`) | « TrekSIM, accueil » en dur, même en EN | `brand_home_label` : « TrekSIM, accueil » / « TrekSIM, home » | `i18n.js`, `layout.js` |
| Fil d'Ariane fiche (`aria-label`) | « Fil d’Ariane » en dur, même en EN | `breadcrumb_label` : « Fil d’Ariane » / « Breadcrumb » | `i18n.js`, `destination.js` |
| Navigation interne fiche (`aria-label`) | « Sur cette page » en dur, même en EN | clé existante `on_this_page` : « Sur cette page » / « On this page » | `destination.js` |

Aucune autre chaîne publique modifiée ; aucune nouvelle page ; aucun lien ajouté
ou retiré (seuls des libellés changent).

### 3.2 Maintenu motivé : `/legal/dpa` orpheline volontaire

La page est un brouillon juridique `noindex,nofollow` (13 placeholders
`[[À CONFIRMER…]]`, bandeau « Version de travail ») dans un lot B-02 **non clos** :
y ajouter un lien footer sitewide exposerait un texte non publiable à tous les
visiteurs pour un besoin nul (annexe DPA entre sous-traitants, pas une page
consommateur). La décision contenu (lot 5/8) n'a pas ouvert la page non plus.
**Maintien en orpheline volontaire** jusqu'à la finalisation juridique par le
propriétaire/juriste, qui tranchera footer vs lien contextuel (ex. depuis la
confidentialité) — ticket inchangé dans B-02. Même logique, à moindre degré, pour
ne pas ajouter `/legal/cookies` ni `/legal/usage-acceptable` au footer tant que
B-02 n'est pas clos : ils restent atteignables contextuellement depuis les autres
pages légales. Test verrouillé (§4) : l'accueil ne lie pas `/legal/dpa`, la page
reste en 200 `noindex`.

## 4. Tests et fichiers

- **Avant** : `npm test` = **47/47 verts**.
- **Après** : `npm test` = **55/55 verts** (47 existants + 8 nouveaux dans
  `app/tests/seo-maillage.test.js`) :
  - constante curatoriale verrouillée (12 slugs exacts, unicité, aucun `-region`) ;
  - helper pur : sélection en tête dans l'ordre, repli stable, entrée non mutée,
    slug absent ignoré ;
  - base seedée : les 11 curatorials présents ouvrent `listDestinations`, les 5
    premiers sont japon/etats-unis/france/espagne/italie, `afghanistan` hors top 12 ;
  - HTTP accueil FR puis EN : raccourcis = 5 premiers curatorials, noms localisés EN
    (`Japan`, `United States`, `Spain`), zéro nom FR dans le bloc EN ;
  - `/destinations` par défaut = même tête de liste ; `?tri=az` reste alphabétique
    (premier slug `afghanistan`) — non-régression des tris explicites ;
  - ancres FR+EN du §3.1 rendues (footer, marque, fil d'Ariane, navigation interne) ;
  - `/legal/dpa` non liée depuis l'accueil, 200 `noindex` ; comptes inchangés :
    liens `/esim/*` uniques de `/destinations` = destinations actives, sitemap =
    actives + 3 fixes.
- **Fichiers touchés** : `app/src/services/orders.js` (constante + helper + application
  dans `listDestinations`), `app/src/lib/i18n.js` (`footer_support`, `brand_home_label`,
  `breadcrumb_label` FR+EN), `app/src/web/views/layout.js` (marque via dictionnaire),
  `app/src/web/views/destination.js` (deux `aria-label` via dictionnaire),
  `app/tests/seo-maillage.test.js` (nouveau). Aucune dépendance ajoutée ; admin,
  API, paiement, routes et back-office inchangés ; `generated.js` non régénéré
  (aucun texte légal touché).

## 5. Exécuté vs différé

**Exécuté en local (non déployé, non commité)** : graphe réel daté (profondeurs,
orphelines, ancres) ; sélection curatoriale déterministe en tête de l'accueil et de
`/destinations` par défaut, fondée sur des slugs primaires B-07 vérifiés au sitemap ;
4 libellés d'ancres/`aria-label` corrigés FR+EN via le dictionnaire ; maintien motivé
de `/legal/dpa` orpheline ; 8 tests nouveaux, suite complète verte (55/55).

**Différé** : déploiement après relecture de l'orchestrateur (le site en ligne garde
l'ordre alphabétique d'ici là) ; fusions B-07 (les ancres dupliquées « eSIM Afghanistan »
×2 disparaîtront avec elles, jamais par un lien de complaisance) ; confirmation de la
primaire Europe C1 (30 vs 40 areas) sur les couvertures réelles au mandat fusion ;
ajout éventuel de cookies/usage-acceptable/dpa au footer à la finalisation juridique
B-02 ; re-crawl de contrôle après déploiement sur le même périmètre (comparaison
graphe avant/après) et, post-domaine, mesure d'effet via le plan de l'analyste (B-00a).
