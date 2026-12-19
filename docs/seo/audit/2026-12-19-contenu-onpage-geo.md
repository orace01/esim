# SEO contenu / on-page / GEO — B-09, B-08, B-02 (contenu), validation B-07 (agent 5/8, exécution locale)

- **Date** : 2026-12-19.
- **Rôle exécuté** : « seo-contenu-onpage-geo » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-contenu-onpage-geo.md` (exécution séquentielle
  du rôle, **sans prétendre être un subagent natif de cet id**) ; sources lues :
  `2026-12-19-etat-initial.md`, `2026-12-19-backlog.md` (B-02, B-07, B-08, B-09),
  `2026-12-19-technique-fondations.md`, `2026-12-19-strategie-mots-cles.md`,
  mémoire `docs/seo/agent-memory/` (INDEX, decisions, learnings).
- **Cadrage du propriétaire respecté** : lecture puis action **en local uniquement**
  (code templates/vues + textes légaux + tests), périmètre indépendant du domaine définitif.
  **Aucun déploiement, aucun commit, aucune soumission externe, aucun contact tiers, aucun
  secret.** Le site en ligne est inchangé par ce lot : les preuves « après » viennent de
  l'application de test locale (`tests/helpers.js`, `startTestApp()`), sauf §4 (GET prod
  anonymes en lecture seule, avant déploiement de ce lot). Back-office admin inchangé (FR),
  aucune route API/webhook/paiement touchée, aucune dépendance ajoutée.
- **Contexte technique respecté** : canonicals/sitemap/noindex du lot technique en place
  (inchangés ici) ; frontière FR/EN par cookie via `app/src/lib/i18n.js` (`ui.t()`) ;
  catalogue de base en EUR (`sale_price_cents`), devises par cookie.

## 1. B-09 — Données structurées fidèles sur les pages destination

### Avant

Aucun JSON-LD sur les gabarits à valeur (état initial, constat SEO-COORD-12 : grep
`application/ld+json` = 0 en réel et dans le code), alors que la page destination affiche
pourtant fil d'Ariane, offres, prix et FAQ.

### Après (implémentation)

Fichiers : `app/src/web/views/destination.js` (constructeur
`buildDestinationStructuredData` + script émis en tête de `destinationPage`) et
`app/src/app.js` (le handler passe `baseUrl: config.appUrl`). Le script est sérialisé par
l'échappement existant `safeJson` (`\u003c` sur `<`, `app/src/web/html.js:29-31`), qui
empêche toute fermeture anticipée de `<script>`.

Un seul bloc `<script type="application/ld+json">` en `@graph` de trois entités :

1. **`Product`** — `name` = H1 visible (« eSIM {nom localisé} »), `description` = résumé
   réellement affiché dans le hero (`summary_fr`, ou `summary_en` en session EN) — champ
   omis si le résumé est vide, `@id`/`url` absolues depuis `config.appUrl`
   (`<base>/esim/<slug>`), `category` = région affichée quand elle existe, et `offers` :
   une **`Offer` par offre servie** (`packages` = `listPackagesForDestination`, offres
   actives uniquement par construction du service) avec `name` = libellé **visible**
   (« {data} — {validité} » dans la langue de la page), `sku` = SKU du radio d'offre,
   `price` = `sale_price_cents` / 100 formaté à 2 décimales, `priceCurrency: EUR` (base du
   catalogue, quelle que soit la devise d'affichage), `availability: InStock`,
   `url` = URL absolue de la page. **Aucun** `aggregateRating`, aucun `Review`, aucune
   marque, aucune date de validité de prix inventée. Sans aucune offre, `offers` est omis
   (la page affiche « Aucune offre disponible ») ; sans `baseUrl`, aucun script n'est émis
   (jamais d'URL relative).
2. **`BreadcrumbList`** — exactement le fil d'Ariane visible : Accueil/Home → `/`,
   Destinations → `/destinations`, nom localisé → page courante, positions 1–3, URL absolues.
3. **`FAQPage`** — les 4 questions/réponses **affichées** sur la page, dans la langue de la
   session (source unique : les mêmes clés `faq1_q/a`…`faq4` que la vue). Cas particulier :
   la 4ᵉ réponse visible est `faq4_a_pre` + lien `faq4_link` + « . » ; le texte JSON-LD est
   exactement cette concaténation en texte plain.

### Preuve (rendu local réel, session FR, `/esim/portugal`)

Extrait parsé du script émis (port de test local = `config.appUrl` du harnais) :

```json
{
  "@type": "Product",
  "@id": "http://127.0.0.1:43217/esim/portugal#product",
  "name": "eSIM Portugal",
  "description": "Un forfait data pour Lisbonne, Porto et tout le Portugal, sans carte SIM physique.",
  "url": "http://127.0.0.1:43217/esim/portugal",
  "category": "Europe",
  "offers": [
    { "@type": "Offer", "name": "1 Go — 7 jours", "price": "4.90", "priceCurrency": "EUR",
      "availability": "https://schema.org/InStock",
      "url": "http://127.0.0.1:43217/esim/portugal", "sku": "demo-portugal-1go-7j" },
    { "@type": "Offer", "name": "3 Go — 15 jours", "price": "9.90", "priceCurrency": "EUR",
      "availability": "https://schema.org/InStock",
      "url": "http://127.0.0.1:43217/esim/portugal", "sku": "demo-portugal-3go-15j" }
  ]
}
```

```json
{ "@type": "BreadcrumbList", "itemListElement": [
  { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "http://127.0.0.1:43217/" },
  { "@type": "ListItem", "position": 2, "name": "Destinations", "item": "http://127.0.0.1:43217/destinations" },
  { "@type": "ListItem", "position": 3, "name": "Portugal", "item": "http://127.0.0.1:43217/esim/portugal" } ] }
```

```json
{ "@type": "FAQPage", "mainEntity": [
  { "@type": "Question", "name": "Mon téléphone est-il compatible ?",
    "acceptedAnswer": { "@type": "Answer", "text": "Il doit être compatible eSIM et désimlocké. Vérifiez dans les réglages de votre téléphone." } },
  { "@type": "Question", "name": "Et les remboursements ?",
    "acceptedAnswer": { "@type": "Answer", "text": "Remboursement intégral si votre eSIM ne peut pas être livrée. Consultez la politique de remboursement." } } ] }
```

(4 offres et 4 Q/R au total sur la fiche démo ; seules les 2 premières sont reproduites ici.)
En session EN + devise USD, `/esim/japon` émet `eSIM Japan`,
`description: "Travel data plan for Japan."`, première offre
`{ name: "1 GB — 7 days", price: "5.00", priceCurrency: "EUR", sku: "demo-japon-1go-7j" }` :
le prix JSON-LD reste le prix de base EUR pendant que le prix visible est converti — écart
explicite par `priceCurrency`, et limite assumée au §5.

### Tests (dans `tests/seo-contenu.test.js`)

Le JSON-LD est parsé (JSON.parse sur le bloc extrait du HTML) et comparé **strictement**
aux données servies lues en base de test via les mêmes services que le handler
(`getDestinationBySlug`, `listPackagesForDestination`) : nom, description, catégorie,
nombre d'offres, et pour chaque offre nom visible, SKU, prix `sale_price_cents` et devise.
Absence de `aggregateRating`/`Review` vérifiée. Breadcrumb comparé au fil visible, FAQ
comparée clé par clé aux traductions FR et EN. Cas limites testés : zéro offre (pas de
clé `offers`), `baseUrl` vide (aucun script), résumé hostile
(`</script><script>alert(1)</script>`) incapable de fermer le bloc.

## 2. B-08 — Descriptions propres par intention, FR + EN

### Avant

Descriptions fixes ou issues d'un template unique, en FR même en session EN :

- accueil : « TrekSIM : forfaits eSIM data pour vos voyages… » (`app.js`, FR en dur) ;
- `/destinations` : même texte pour la page, les 9 régions, les tris et les recherches ;
- `/esim/:slug` : « {summary_fr} Comparez les forfaits data, la validité et les prix en
  euros… » (FR en dur, `summary_fr` parfois d'une ligne, title construit sur `name_fr`
  même en session EN) ;
- pages sans description : fallback FR en dur dans `layout.js`.

### Après

Nouvelles clés FR **et** EN dans `app/src/lib/i18n.js` (`meta_*`, `title_*`), utilisées par
les handlers via `ctx.ui.t()` + `fill()` — les titres/descriptions passés par les handlers
suivent donc la langue choisie pour l'accueil, la liste (base/région/recherche) et les
fiches destination. Le fallback du layout lit désormais `t('meta_fallback')`
(texte FR inchangé). Aucun placeholder ne peut subsister : les tests vérifient
`/\{[a-z_]+\}/` absent de chaque title/meta rendu, FR et EN.

Contenu factuel, dérivé des données servies à la requête :

- **accueil** : nombre total de destinations actives (somme des régions servies) ;
- **liste** : total de destinations ; variante région = compteur filtré + nom de région ;
  variante recherche = compteur filtré + requête (page déjà en `noindex,follow`) ;
- **fiche destination** : nom localisé (FR ou EN selon la session), nombre d'offres
  actives, prix de départ formaté dans la devise d'affichage (`formatMoneyFromEur` avec
  `ctx.ui`), plage de validité réelle (min–max des `validity_days`, ou validité unique,
  ou « selon le forfait choisi ») ; fiche sans offre : formulation dédiée sans prix.

### Preuves (rendu local réel)

| Page | Title rendu | Meta description rendue |
|---|---|---|
| `GET /` FR | `eSIM de voyage et forfaits data internationaux — TrekSIM` | « Forfaits eSIM data pour voyager : 196 destinations, choisissez un forfait, payez en ligne et recevez votre QR code d’installation. » |
| `GET /destinations` FR | `Destinations eSIM — TrekSIM` | « 196 destinations eSIM : comparez les forfaits data par pays et par région, puis choisissez votre forfait de voyage. » |
| `GET /destinations?region=Europe` FR | `Destinations eSIM — Europe — TrekSIM` | « 50 destinations eSIM en Europe : comparez les forfaits data disponibles pour cette région. » |
| `GET /esim/portugal` FR | `eSIM Portugal — forfaits data — TrekSIM` (inchangé en FR) | « Forfaits data eSIM Portugal : 4 offre(s) dès 4,90 €, validité De 7 à 30 jours. Comparez les forfaits pour votre voyage. » |
| `GET /` EN | `Travel eSIMs & international data plans — TrekSIM` | « Travel eSIM data plans: 196 destinations — choose a plan, pay online and receive your installation QR code. » |
| `GET /esim/japon` EN (devise USD) | `eSIM Japan — data plans — TrekSIM` | « eSIM data plans for Japan: 4 plan(s) from $5.40, validity From 7 to 30 days. Compare plans for your trip. » |

(196 destinations et 50 en Europe = catalogue de démonstration local ; en production, les
compteurs viennent de la base active au moment de la requête.)

**Hors périmètre de ce lot, assumé** : les résumés éditoriaux en base (`summary_fr/en` des
342 destinations) ne sont pas réécrits ici — la meta ne dépend plus d'eux, mais leur
relecture/les titres EN des bundles restent un lot contenu ultérieur, notamment au mandat
fusion B-07. La meta région distincte ci-dessus ne change **pas** l'avis B-03 du rôle
mots-clés (facette sans contenu éditorial propre → `noindex,follow` + canonical base) :
l'implémentation de cet avis reste un mandat technique séparé, non fait ici.

## 3. B-02 (partie contenu) — Hébergeur corrigé dans les brouillons légaux

Trois occurrences corrigées, uniquement le fait vérifiable périmé (hébergement du site
principal : Cloudflare, cf. `app/wrangler.jsonc` et le lot technique déployé ; le relais
Vercel, déjà nommé, est conservé à son vrai rôle — `ECHOROAM_BASE_URL` pointe un relais
hébergé chez Vercel). Aucune identité, adresse, e-mail ou engagement inventé ; l'ancienne
adresse Vercel (fausse pour ce site) est supprimée sans en inventer une pour Cloudflare.

| Fichier | Avant | Après |
|---|---|---|
| `app/legal/mentions-legales.md:17` | « Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. » | « Le site principal est hébergé par Cloudflare, Inc., États-Unis. Le relais technique du fournisseur eSIM est hébergé par Vercel, États-Unis. » |
| `app/legal/confidentialite.md:33` | « Hébergement : Vercel Inc., États-Unis. » | « Hébergement : Cloudflare, Inc., États-Unis (site principal) ; relais technique du fournisseur eSIM hébergé par Vercel, États-Unis. » |
| `app/legal/dpa.md:37` | idem | idem |

`app/src/generated.js` régénéré avec `npm run build:content` (3 occurrences Cloudflare,
0 occurrence de l'ancienne adresse ; diff limité aux 3 lignes légales).

**Inchangé, volontairement** : les 55 placeholders `[[À CONFIRMER…]]` d'identité
(mentions-legales 11, cgv 11, confidentialité 12, cookies 1, remboursement 5,
usage-acceptable 2, dpa 13 — comptes identiques à l'état initial), le bandeau
« Version de travail », et le `noindex,nofollow` posé par le lot technique.
B-02 n'est donc **pas clos**.

**Bloquant restant — propriétaire / juriste** (à compléter avant toute indexation ou
publication) : nom et forme juridique de l'éditeur, capital, immatriculation, adresse du
siège, pays d'établissement, TVA, e-mails de contact, directeur de la publication, droit
applicable, médiateur de la consommation, juridictions compétentes ; côté confidentialité/
DPA : prestataire de paiement activé, fournisseur eSIM et localisation, service d'e-mail,
garanties de transfert, durées de conservation, autorité de contrôle, seuils d'usage
raisonnable, délais de notification DPA. Signalé au passage, **non corrigé ici** car il
relève de la même décision d'identité de sous-traitant : la confidentialité mentionne
encore « Stripe en production » alors que la production déclarée est MePAYE
(`wrangler.jsonc:39`, `PAYMENT_PROVIDER=mepaye`) — le placeholder
`[[À CONFIRMER : prestataire de paiement activé]]` qui suit déjà signale le point au juriste.

## 4. Validation contenu de B-07 — les pages jumelles sont-elles substantiellement identiques ?

Méthode : (a) relecture du gabarit unique `destinationPage` (un seul template pour les
342 slugs : seuls nom, résumé, région, drapeau et liste d'offres sont interpolés ;
installation, spécifications et FAQ sont des constantes du template) ; (b) GET anonymes
frais en production le 2026-12-19 sur 3 paires témoins (avant déploiement de ce lot, donc
metas encore à l'ancien template) ; (c) registre B-07 du rôle mots-clés (§1.3, §2.1–2.2)
pour la population complète.

| Paire | Title / H1 prod | Meta prod (ancienne) | Radios d'offre | Installation + FAQ extraites |
|---|---|---|---|---|
| `afghanistan` / `afghanistan-region` (A) | identiques (« eSIM Afghanistan — forfaits data ») | primaire : résumé rédigé ; secondaire : générique « Forfaits data eSIM Afghanistan… » | 46 / 31 | **texte identique** (379 car. strippés) |
| `france` / `france-region` (A) | identiques | idem | 30 / 3 | **texte identique** |
| `japon` / `japan` (B) | ne diffèrent que par l'exonyme (« eSIM Japon » / « eSIM Japan ») | idem (2ᵉ générique) | 144 / 35 | **texte identique** |

**Avis contenu : substantiellement identiques au sens éditorial et d'intention, pour A
comme pour B.** Pour A, même nom affiché, même title, même H1 ; pour B, seule la langue du
nom de pays change — et ce n'est pas une version EN (la session EN sur l'URL codée sert
déjà l'EN ; les deux URLs ont une canonical auto-référente et sont au sitemap). La seule
différenciation éditoriale actuelle est le résumé : rédigé d'une ligne côté primaire,
générique côté secondaire. Les pages ne sont **pas** identiques côté inventaire : les jeux
d'offres diffèrent réellement (comptes ci-dessus, prix « dès » différents au registre
mots-clés) — ce sont des ensembles produit distincts sous un texte identique.

Conséquence pour le mandat fusion (inchangée, toujours différée) : **confirme** la décision
B-07 — fusion des offres vers la primaire puis 301, jamais de suppression sèche (des offres
achetées vivent sur les deux slugs) ; le résumé fusionné devra reprendre les différentiels
réels absorbés. La B-08 livrée ici rendra les metas jumelles factuellement distinctes
(compteur, prix de départ, validités propres à chaque jeu d'offres) : amélioration de
signal, mais elle ne crée ni contenu éditorial distinct ni intention distincte, et ne
remet donc pas en cause l'avis. Les fusions/301 restent différées (validation technique +
domaine). Aucun slug modifié dans ce lot.

## 5. Tests, fichiers, limites

- **Avant** : `npm test` = 40/40 verts (31 + 6 seo-fondations + 3).
- **Après** : `npm test` = **47/47 verts** (40 existants + 7 nouveaux dans
  `app/tests/seo-contenu.test.js` : metas FR distinctes/factuelles, titres+metas EN,
  égalité JSON-LD ↔ données servies FR, JSON-LD EN/USD restant en EUR de base,
  cas zéro-offre/base absente, échappement hostile, hébergeur légal + placeholders +
  noindex). `npm run build:content` exécuté après les éditions `legal/*.md`.
- **Fichiers touchés** : `app/src/lib/i18n.js` (clés `meta_*`/`title_*` FR+EN),
  `app/src/web/views/layout.js` (fallback via dictionnaire),
  `app/src/web/views/destination.js` (JSON-LD), `app/src/app.js` (handlers accueil/liste/
  destination : titres, metas, `baseUrl`), `app/legal/{mentions-legales,confidentialite,dpa}.md`,
  `app/src/generated.js` (régénéré), `app/tests/seo-contenu.test.js` (nouveau).
  Aucune dépendance ajoutée ; admin, API, webhooks et paiement inchangés.
- **Limites** : (1) éligibilité aux résultats enrichis (Product, FAQ) non garantie — seul
  Google tranche, aucune promesse faite ; le balisage est dans le HTML source et parsé
  syntaxiquement par les tests, pas validé par un outil tiers. (2) En session devise ≠ EUR,
  le prix visible/meta est converti alors que le JSON-LD déclare le prix de base EUR
  (mandat explicite) : comparaison moteur à surveiller post-domaine. (3) Les URL absolues
  suivent `config.appUrl` : sur l'hôte temporaire elles pointeront vers workers.dev tant
  que `APP_URL` n'aura pas basculé (mécanisme prêt, valeurs différées au domaine) ;
  l'opt-out `X-Robots-Tag` du lot technique reste en place sur cet hôte. (4) Résumés en
  base des 342 destinations non relus dans ce lot (voir §2). (5) Aucune mesure de trafic/
  position : pas de Search Console avant le domaine.

## 6. Exécuté vs différé

**Exécuté en local (non déployé, non commité)** : B-09 (JSON-LD fidèle, tests d'égalité),
B-08 (metas/titres distincts FR+EN pour accueil, liste et fiches), B-02 partie contenu
(hébergeur Cloudflare corrigé, placeholders et noindex intacts), validation contenu B-07
(§4 ci-dessus).

**Différé** : déploiement après relecture de l'orchestrateur ; valeurs définitives au
choix du domaine (bascule `APP_URL`, migration workers.dev, GSC) ; fusions/301 B-07 et
règle anti-doublon de sync (mandat technique + contenu) ; implémentation de l'avis B-03
(`region=` en noindex) par le technique ; finalisation juridique complète des 7 pages
légales (identité, contacts, médiateur, sous-traitants dont la mention « Stripe ») par le
propriétaire/juriste ; relecture éditoriale des résumés et retraduction des titres bundles.
