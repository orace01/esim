# Audit SEO — État initial (lecture seule)

- **Date des mesures** : 2026-12-19, ~19:01–19:03 UTC
- **Rôle exécuté** : « coordinateur-seo » via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/coordinateur-seo.md` (exécution séquentielle
  du rôle, **sans prétendre être un subagent natif** de cet id) ; cadrage
  `/home/orace/saas/esim/.claude/skills/seo/SKILL.md` et `procedure-audit.md` §1–3 ;
  mémoire lue : `docs/seo/agent-memory/INDEX.md`, `decisions.md`, `learnings.md`, et
  `docs/seo/handoff-produit.md` (2026-12-18, partiellement daté — faits revérifiés).
- **Mode** : lecture seule. Aucun code, aucune configuration, aucun service externe
  modifié, rien publié/soumis, aucune commande passée, aucun secret consigné.
  Seuls écrits : ce rapport et la section « État » de `docs/seo/agent-memory/INDEX.md`.
- **Environnement mesuré** : site réel `https://treksim.treksim.workers.dev`
  (Cloudflare Workers + Durable Object, `app/wrangler.jsonc:34,38` `workers_dev: true`,
  `APP_URL` = l'URL workers.dev). Nom/domaine définitifs **non choisis** : périmètre
  temporaire. Requêtes locales via
  `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248` (IPv6 seule depuis
  cette machine), réponses HTTP/2, edge Cloudflare `LIS`/`MAD` selon les requêtes.
- **Hors périmètre actif (décision du propriétaire)** : tout ce qui dépend du domaine
  définitif — voir §5 « Différé — dépend du domaine ». Non exécuté ici.

## 1. Conclusion principale

Le site est **servi en réel et techniquement lisible par un crawler** (SSR HTML,
statuts corrects, pages privées en `noindex`, en-têtes de sécurité présents), avec un
catalogue réel découvert via le HTML (342 destinations liées depuis `/destinations`).
Mais avant toute ouverture à l'indexation, deux blocages dominent :

1. **l'URL temporaire workers.dev est indexable telle quelle** (aucun `noindex` global,
   `robots.txt` autorise la racine), alors que le domaine définitif n'est pas choisi ;
2. **les 7 pages légales publiques sont des brouillons** (« Version de travail »,
   placeholders `[[À CONFIRMER : …]]` visibles, dont un hébergeur indiqué faux).

Viennent ensuite, en P1 : pas de sitemap, pas de canonical (mécanisme à préparer,
valeur définitive différée au domaine), URLs de recherche/facettes indexables,
doublons d'entités du catalogue sync (26 groupes de noms identiques mesurés), et
**aucune source de mesure** (ni Search Console, ni analytics, logs non consultés).

Aucune métrique de trafic, position, indexation réelle ou conversion n'est affirmée :
aucune source ne permettait de la mesurer le 2026-12-19.

## 2. Périmètre et accès constatés

### 2.1 Ce qui a réellement été inspecté

| Source | Accès effectif le 2026-12-19 | Méthode |
|---|---|---|
| Code dépôt (`app/src/`) | Oui, lecture des fichiers | `app.js`, vues `layout.js`/`public.js`/`destination.js`/`order.js`/`admin.js`, `config.js`, `services/orders.js`, `services/sync-echoroam.js`, `generated.js` |
| Site public en réel | Oui, GET anonymes uniquement | `curl` (resolve IPv4 ci-dessus) sur ~35 URL : statuts, en-têtes, HTML brut, titles/descriptions, comptages de liens |
| Population destinations | Via HTML public | Parse de `/destinations` : 342 liens `/esim/:slug` uniques |
| Pages privées authentifiées | Non connecté (aucun compte utilisé) | Vérifié par code + réponses anonymes (303). Leurs rendus authentifiés relèvent de l'agent technique |
| Back-office `/admin/*` | Non connecté | Idem : 303 anonyme + code des vues |

### 2.2 Accès absents — constatés, non présumés

| Accès | État constaté | Preuve |
|---|---|---|
| Google Search Console | **Aucun** : pas de domaine définitif ni de propriété connue ; aucune consultation effectuée | `docs/seo/handoff-produit.md:58` (« non ») ; `APP_URL` temporaire (`wrangler.jsonc:38`) |
| Analytics (GA4 ou autre) | **Aucun traceur** dans le code ni dans le HTML réel échantillonné | `app/src/web/views/layout.js:7-19` (seuls `/static/styles.css` et `/static/app.js`) ; regex `gtag|googletagmanager|plausible|matomo|umami|cloudflareinsights|beacon` = 0 sur `/`, `/destinations`, `/esim/*`, `/contact`, pages d'auth |
| Logs serveur / Cloudflare | **Non consultés** dans cette mission (pas de session `wrangler tail`/dashboard utilisée) | Le dépôt décrit `wrangler tail` sans rétention (`docs/saas/deploiement-cloudflare.md:103`) ; le logger applicatif existe (`app/src/app.js:10`) mais n'a pas été lu en production |
| CMS / CRM | Aucun constaté (contenu en DB Durable Object + vues du code) | Handoff `:61`, structure `app/src/` |
| Hébergeur (dashboard Cloudflare) | Non consulté | Aucune action externe autorisée/exécutée |

### 2.3 Faits du contexte revérifiés / datés

- **Confirmé en réel** : site déployé et répondant en 200 sur les routes publiques ;
  catalogue réel : la page `/destinations` affiche « 342 destinations » et lie 342
  slugs uniques (les « 8 597 offres » du contexte ne sont pas recountées ici — 342
  pages `/esim/*` à parcourir = périmètre de l'agent technique, voir §6).
- **Daté dans le handoff du 2026-12-18** : « MVP local uniquement, aucune page
  publique en ligne » (`handoff-produit.md:12`), « paiement réel non configuré »
  (`:12,48`), « catalogue de démonstration » (`:40,49`) — **invalide au 2026-12-19**
  pour l'hébergement/paiement/catalogue selon le contexte confirmé par le
  propriétaire et corroboré par `docs/saas/deploiement-cloudflare.md:3` (déployé,
  MePAYE production, fournisseur EchoRoam réel) et le HTML réel (prix EUR, offres
  réelles). Le wallet EchoRoam à 0 USD et l'absence de commande réelle n'ont pas été
  vérifiés (aucune écriture effectuée ; hors mesures GET de cette mission).
- **Toujours vrai** : documents juridiques brouillons avec placeholders
  (`handoff-produit.md:41,50` ; vérifié en réel, constat SEO-COORD-02) ; nom TrekSIM
  « nom de travail, non validé » (`:8`) — visible dans tous les `<title>`
  (`layout.js:14`).

## 3. Inventaire des routes (code × réel, 2026-12-19)

Code de routage : `app/src/app.js` (handler unique, SSR). Gabarits :
`app/src/web/views/{layout,public,destination,order,admin,error}.js`.

| Route | Rôle | Réel (anonyme) | `noindex` meta | `robots.txt` |
|---|---|---|---|---|
| `GET /` | Accueil (`app.js:554`) | 200, 108 977 o (gzip ≈ 11 667 o) | non | autorisé |
| `GET /destinations` (+`?q`,`?region`,`?tri`) | Liste/recherche (`app.js:564`) | 200, 271 480 o ; variantes paramétrées 200 | **non, même pour les variantes** | autorisé |
| `GET /esim/:slug` | Destination + offres (`app.js:587`) | 200 (échantillons §4) ; slug inconnu → 404 | non | autorisé |
| `GET /contact` (`?ref`,`?commande`) | Support (`app.js:781`) | 200 | non | autorisé |
| `GET /legal/:slug` ×7 | Juridique (`app.js:829`) | 200 ×7 | **non** (constat 02) | autorisé |
| `GET /commande?offre=` | Checkout (`app.js:610`) | sans offre → 404 ; offre réelle → 200 | oui (`app.js:626`) | `Disallow: /commande` |
| `GET /order/:token` | Suivi commande (`app.js:750`) | jeton invalide → 404 | oui si valide (`app.js:774`) | `Disallow: /order` |
| `GET /demo-paiement/:ref` | Démo (`app.js:688`) | 404 en production (`app.js:689`) | oui (rendu erreur) | `Disallow: /demo-paiement` |
| `GET /inscription`, `/connexion` | Auth (`app.js:848,883`) | 200 | oui (`app.js:850,886`) | non listés (meta suffit) |
| `GET /compte`, `/compte/commandes/:id` | Espace client (`app.js:921,931`) | 303 → `/connexion?next=…` | oui si connecté (`app.js:926,953`) | `Disallow: /compte` |
| `GET /admin/*` | Back-office (`app.js:960`) | 303 → `/connexion?next=…` | oui sur tous les rendus (`app.js:977…1157`) | `Disallow: /admin` |
| `GET /robots.txt` | Directives (`app.js:339`) | 200, `text/plain`, `Cache-Control: public, max-age=300` | — | — |
| `GET /sitemap.xml`, `/sitemap_index.xml` | — | **404** (page erreur HTML noindex) | — | absent |
| `GET /favicon.ico` | — | **204 vide** (`app.js:323`) ; `/favicon.svg` → 404 ; aucun `<link rel="icon">` (`layout.js:11-18`) | — | — |
| `GET /healthz` | Santé (`app.js:328`) | 200 `{"ok":true,"service":"treksim"}` | aucun `X-Robots-Tag` | non listé |
| Statiques `/static/styles.css|app.js` | Assets versionnés `?v=` (`layout.js:17-18`) | 200, `cf-cache-status: HIT` | — | — |
| `HEAD /` | — | **404** (routes `GET` uniquement, constat 08) | — | — |
| Inconnues `/inexistant`, `/esim/inconnu`, `/legal/inconnu`, `/destinations/` | — | 404 + `noindex, nofollow` | oui (`app.js:255`) | — |
| `/api/*` (webhooks, statut) | Machine (`app.js:373…551`) | 404 JSON sur jeton invalide | — | `Disallow: /api/` |

Contenu exact de `robots.txt` servi (127 o) :

```text
User-agent: *
Disallow: /admin
Disallow: /compte
Disallow: /order
Disallow: /commande
Disallow: /demo-paiement
Disallow: /api/
```

(Vérifié identique en réel, 2026-12-19 ; source `app.js:340`.)

## 4. Constats classés

Format : identifiant, fait/hypothèse, preuve reproductible, méthode/date, portée,
confiance, priorité, recommandation, dépendances, limites d'accès. Agent principal
entre parenthèses quand il diffère du coordinateur. Priorités P0–P3 au sens de la
définition du coordinateur (`coordinateur-seo.md:82`).

---

### SEO-COORD-01 — URL temporaire workers.dev pleinement indexable avant le choix du domaine

- **Type** : fait vérifié (exposition) ; le risque d'indexation effective est une hypothèse (aucune Search Console pour l'observer).
- **Preuve** : `curl --resolve treksim.treksim.workers.dev:443:172.67.223.248 https://treksim.treksim.workers.dev/` et `/destinations`, `/esim/japon` → `200`, aucune `<meta name="robots">`, aucun en-tête `X-Robots-Tag` observé ; `robots.txt` n'interdit que les zones privées (§3). Code : `noindex` uniquement opt-in par page (`layout.js:16`, `app.js:250`).
- **Méthode/date** : GET anonymes + inspection des en-têtes, 2026-12-19 ~19:01 UTC.
- **Portée** : tout le site public sur l'hôte temporaire (342 destinations + accueil + légal).
- **Confiance** : élevée sur l'exposition ; non mesurée sur une éventuelle indexation déjà faite.
- **Priorité** : **P0** (bloquant avant ouverture à l'indexation).
- **Recommandation** (décision propriétaire, à faire valider par `seo-technique-fondations`) : tant que le domaine définitif n'est pas en place, rendre l'hôte workers.dev non indexable (au choix du technique : `X-Robots-Tag: noindex` sur cet hôte, ou `Disallow: /` temporaire) — **non exécuté dans cette mission**. À défaut, assumer que les URL temporaires seront indexées puis à migrer en 301.
- **Dépendances** : décision domaine (§5) ; validation technique (touche indexabilité).
- **Limites** : impossible de savoir si Google a déjà crawlé/indexé workers.dev (pas de Search Console).

### SEO-COORD-02 — Pages légales publiques indexables, brouillons visibles, hébergeur faux

- **Type** : fait vérifié.
- **Preuve** : en réel le 2026-12-19, les 7 pages `/legal/*` répondent 200 **sans** `noindex`, affichent « Version de travail — à valider par un professionnel du droit » (`public.js:309`) et des descriptions « … (version de travail) » (`app.js:840`). Comptage `À CONFIRMER` dans le HTML servi : mentions-legales 11, cgv 11, confidentialite 12, cookies 1, remboursement 5, usage-acceptable 2, dpa 13 (rendu `markdown.js:8` en `<mark class="placeholder">` ; source `generated.js:9-15`). Les mentions légales indiquent « hébergé par Vercel Inc. » (`generated.js:9`) alors que le déploiement actuel est Cloudflare (`docs/saas/deploiement-cloudflare.md:3`, `wrangler.jsonc`). Footer : seuls 4 des 7 documents sont liés (`layout.js:74-77` : pas cookies / usage-acceptable / dpa).
- **Méthode/date** : GET des 7 URL + comptage regex, 2026-12-19.
- **Portée** : 7 URL publiques liées depuis le footer / la FAQ / le checkout.
- **Confiance** : élevée.
- **Priorité** : **P0** pour l'exposition publique/indexable en l'état (confiance utilisateur et contenu non publiable au sens du handoff `:41,50` ; pas un avis juridique).
- **Recommandation** : ne pas laisser indexer ces brouillons — soit `noindex` temporaire, soit retrait tant que la finalisation juridique (identité, hébergeur réel, contacts, médiateur…) n'est pas faite par le propriétaire/professionnel compétent. Corriger la mention d'hébergeur. Décision contenu/juridique à l'agent `seo-contenu-onpage-geo` + propriétaire ; validation technique pour l'indexabilité.
- **Dépendances** : informations légales du propriétaire (absentes) ; choix noindex vs retrait.
- **Limites** : cette mission ne juge pas la conformité juridique, seulement l'exposition SEO/confiance.

### SEO-COORD-03 — Aucun sitemap.xml

- **Type** : fait vérifié.
- **Preuve** : `GET /sitemap.xml` → 404, `GET /sitemap_index.xml` → 404 (2026-12-19) ; aucun handler dans `app.js` (recherche `sitemap` = 0 dans `app/src/`) ; `robots.txt` ne déclare aucune directive `Sitemap:`.
- **Portée** : 342 pages destinations + accueil/liste/contact/légal (inventaire réel par liens HTML, §3).
- **Confiance** : élevée. **Priorité** : **P1**.
- **Recommandation** : générer un sitemap (probablement découpé) listant uniquement les URL canoniques finales — **après** arbitrage des doublons (constat 06) et paramétrage sur l'URL de base (domaine différé, §5). Les 342 URL restent découvrables par les liens de `/destinations`, donc ce n'est pas un blocage de crawl, mais un signal majeur manquant.
- **Dépendances** : constats 01/04/05/06 ; domaine pour la soumission.
- **Limites** : état d'indexation réel inconnu (pas de Search Console).

### SEO-COORD-04 — Aucune canonical, aucun Open Graph ; hreflang absent mais non requis en l'état

- **Type** : fait vérifié (absence) ; conformité partielle pour hreflang.
- **Preuve** : `<link rel="canonical">`, `og:*`, `twitter:*` = absents sur tous les échantillons réels (`/`, `/destinations` et variantes, `/esim/afghanistan|japon|etats-unis…`, `/contact`, `/legal/*`, auth) ; `layout.js:11-18` ne contient que charset/viewport/title/description/robots optionnel/CSS/JS. Grep `canonical|hreflang|og:` = 0 dans `app/src/`. `lang="fr"` présent (`layout.js:10`), site monolangue FR → pas d'exigence hreflang actuelle.
- **Portée** : 100 % des pages HTML (gabarit unique).
- **Confiance** : élevée. **Priorité** : **P1** pour canonical (surtout avec le constat 05) ; **P3** pour OG (partage), sauf valeur définitive différée au domaine.
- **Recommandation** : mécanisme canonical paramétré sur `APP_URL` (déjà en config, `config.js:38`, mais non transmis au layout) avec règle par gabarit (voir constat 05) ; valider par l'agent technique avant tout déploiement. Ne pas figer l'hôte workers.dev dans les canonicals (§5).
- **Dépendances** : domaine définitif pour les valeurs absolues ; constats 05/06.
- **Limites** : aucun outil GSC pour observer les canonicals choisies par Google.

### SEO-COORD-05 — URLs de recherche et de filtres indexables et dupliquées

- **Type** : fait vérifié.
- **Preuve** : `GET /destinations?q=Japon`, `?region=Asie`, `?tri=prix`, `?q=zzzzzz` → tous 200 sans `noindex` ni canonical (2026-12-19) ; même `<meta description>` pour toutes (`app.js:582`) ; `?tri=prix` partage même title que `/destinations` (`app.js:581` ne varie que pour `q`/`region`) ; une recherche sans résultat sert une page 200 quasi vide (5 930 o). Paramètres non bornés (`q` tronqué à 80 car. `app.js:565`) = espace d'URL potentiellement illimité.
- **Portée** : toutes combinaisons `q`/`region`/`tri` de `/destinations`.
- **Confiance** : élevée. **Priorité** : **P1**.
- **Recommandation** (agent technique) : trancher par gabarit — canonical de `/destinations` pour les variantes de tri/filtre, et/ou `noindex,follow` sur les recherches `?q=…` — puis tester le HTML servi. Ne pas bloquer aveuglément dans robots.txt (empêcherait de voir le noindex).
- **Dépendances** : constat 04 ; validation technique obligatoire.
- **Limites** : pages de région (`?region=`) possiblement utiles en intention — arbitrage mots-clés/contenu requis, pas de suppression décidée ici.

### SEO-COORD-06 — Doublons d'entités dans le catalogue de 342 destinations

- **Type** : fait vérifié (comptage) + hypothèse (cannibalisation à démontrer par mots-clés).
- **Preuve** : parse du HTML réel de `/destinations` le 2026-12-19 : 342 liens `/esim/:slug` uniques, **26 groupes de noms normalisés identiques** (ex. `afghanistan` + `afghanistan-region` → même title réel « eSIM Afghanistan — forfaits data » et même H1 ; idem `france`/`france-region`, `canada`/`canada-region`, `ukraine`/`ukraine-region`…), **25 slugs suffixés `-region`**, et des paires FR/EN sémantiques (`albanie`/`albania`, `andorre`/`andorra` vérifiés en réel avec titles distincts FR vs EN), plus 34 noms de bundles régionaux en anglais au heuristique simple (`Europe (30+ areas)`, `AUKUS(3 countries)`…). Les chips région comptent : Europe 53, Asie 38, Afrique 46, Moyen-Orient 12, Amérique du Nord 13, Amérique du Sud 14, Caraïbes 26, Océanie 9, **International 131**.
- **Méthode/date** : regex sur le HTML servi (342 cartes), 2026-12-19 ; normalisation sans accents/casse.
- **Portée** : au moins 26 paires exactes + paires FR/EN + bundles se recouvrant (ex. un bundle Europe vs pays européens).
- **Confiance** : élevée sur les doublons de noms/URLs ; **faible** sur l'ampleur du préjudice SEO tant que l'intention de recherche n'est pas cartographiée.
- **Priorité** : **P1**.
- **Recommandation** : ne rien fusionner/supprimer/rediriger avant mapping (agent `seo-strategie-mots-cles`) : pour chaque groupe, déterminer si pays, `-region` et bundle EN répondent à des intentions distinctes (SERP) ou sont des doublons à consolider (canonical/301/retrait). Source technique : la sync EchoRoam insère chaque entrée fournisseur sans déduplication sémantique visible (`sync-echoroam.js:301-315`).
- **Dépendances** : agents mots-clés puis contenu ; domaine pour d'éventuelles redirections définitives.
- **Limites** : inventaire par noms/titles uniquement ; les offres sous-jacentes (8 597 annoncées) n'ont pas été confrontées page par page.

### SEO-COORD-07 — Aucune instrumentation de mesure (Search Console, analytics, logs)

- **Type** : fait vérifié (absence dans le code et le HTML).
- **Preuve** : §2.2 — `layout.js:11-18` sans aucun traceur ; échantillons réels sans `gtag`/beacon ; `confidentialite` générée affirme elle-même « Aucun outil d'analyse d'audience » (`generated.js:11`) ; pas de propriété Search Console (handoff `:58`) ; logs Cloudflare non consultés (§2.2).
- **Portée** : tout le site ; conversions organiques (achat eSIM) non attribuables au canal SEO.
- **Confiance** : élevée sur l'absence de traceur côté site ; moyenne sur l'absence totale d'outil externe (un dashboard tiers ne laisserait pas de trace dans le HTML — à confirmer par le propriétaire).
- **Priorité** : **P1** (lot 0 : baseline impossible sans sources).
- **Recommandation** : l'agent `seo-analyste-pilotage` définit le plan de mesure minimal (événements : vue destination, clic offre, début/fin paiement, achat), le choix d'outil respectueux de la vie privée et la dépendance au domaine pour Search Console (§5). Aucun outil à installer dans cette mission.
- **Dépendances** : décision propriétaire (outil, consentement) ; domaine pour GSC.
- **Limites** : aucune donnée de trafic/position/conversion ne peut être produite aujourd'hui.

### SEO-COORD-08 — Normalisation d'URL incomplète : HEAD 404, slash final 404, double slash = accueil 200

- **Type** : fait vérifié.
- **Preuve** : `curl -X HEAD /` → 404 (`app.js` ne traite que `method === 'GET'`, ex. `:554`) ; `/destinations/` et `/esim/japon/` → 404 noindex sans redirection ; `curl --path-as-is //destinations` → 200 accueil (le `new URL(req.url, 'http://internal.local')` d'`app.js:308` interprète `//destinations` comme un hôte, chemin `/`). Vérifié 2026-12-19.
- **Portée** : requêtes de contrôle (HEAD) et URL malformées ; les liens internes générés n'ont pas de slash final (échantillons conformes).
- **Confiance** : élevée. **Priorité** : **P2** (HEAD : interopérabilité outils/crawlers ; double slash : contenu dupliqué sans redirect).
- **Recommandation** (agent technique) : gérer HEAD comme GET sans corps, rediriger ou normaliser les variantes (slash final, `//`) en 301/308 vers l'URL canonique — après la règle canonical (constat 04).
- **Dépendances** : constat 04 ; validation technique.
- **Limites** : impact réel sur le crawl Google non mesurable sans Search Console/logs (Google utilise GET).

### SEO-COORD-09 — HTML public en `Cache-Control: no-store` et page liste monolithique de 271 Ko

- **Type** : fait vérifié (réponses) ; impact Core Web Vitals = hypothèse non mesurée au terrain.
- **Preuve** : toutes les réponses HTML échantillonnées : `cache-control: no-store` (helper `app.js:238-241` appliqué partout, y compris les pages publiques) ; `/destinations` = 271 480 o brut (12 739 o gzip, Cloudflare compresse) rendant les 342 cartes en une seule page sans pagination (`public.js:206`) ; `/esim/japon` = 144 784 o ; `/` = 108 977 o. Temps curl single-shot depuis cette machine : 0,45–1,6 s (indicatifs, non des CWV). Points conformes : CSS/JS versionnés et en `cf-cache-status: HIT`, JS en `defer` (`layout.js:17-18`), quasiment aucune image (SVG inline/emoji) sur les pages publiques.
- **Portée** : pages publiques à fort volume (`/`, `/destinations`, `/esim/*` à nombreuses offres).
- **Confiance** : élevée sur les octets/en-têtes ; faible sur l'impact CWV sans mesure terrain/lab.
- **Priorité** : **P2**.
- **Recommandation** (agent technique) : distinguer le cache des pages publiques anonymes (TTL court / `public` + ETag — les réponses varient selon session/vue, à isoler) de celui des pages privées ; envisager pagination ou chargement partiel de la liste ; mesurer (lab + terrain quand l'audience existera).
- **Dépendances** : accès logs/perf ; attention à ne jamais mettre en cache une page privée/session.
- **Limites** : aucune mesure CWV (LCP/INP/CLS) effectuée dans cette mission.

### SEO-COORD-10 — Métadonnées génériques ou dupliquées sur plusieurs gabarits

- **Type** : fait vérifié.
- **Preuve** : description `/destinations` identique pour la page, les régions, les tris et les recherches (`app.js:582` ; réel 2026-12-19) ; pages sans description fournie → fallback générique unique du layout (`layout.js:15`), observé sur `/connexion` et `/inscription` (certes `noindex`, donc faible enjeu) ; descriptions `/esim/:slug` = template « {summary} Comparez les forfaits data, la validité et les prix en euros pour votre voyage. » (`app.js:602`), avec des `summary_fr` parfois d'une ligne (échantillons : Afghanistan, Africa (25+ areas)) ; descriptions légales = « {titre} — TrekSIM (version de travail) » (`app.js:840`). Title unique par page observé sur les échantillons (1 `<h1>`/page), pattern « {titre} — TrekSIM » (`layout.js:14`) — conforme en structure.
- **Portée** : gabarits liste, destination, légal, auth.
- **Confiance** : élevée. **Priorité** : **P2** (agent `seo-contenu-onpage-geo` pour la valeur éditoriale ; le technique pour le mécanisme).
- **Recommandation** : descriptions propres par intention (liste par région vs recherche, destination avec prix/volume représentatifs réels issus des offres), sans promesse inventée.
- **Dépendances** : mapping mots-clés ; données offres réelles.
- **Limites** : qualité éditoriale complète (unicité des summaries sur 342 pages) = audit contenu ultérieur.

### SEO-COORD-11 — « Destinations populaires » de l'accueil = ordre alphabétique déguisé

- **Type** : fait vérifié (mécanisme) ; l'absence de toute destination « populaire » réelle est une inférence forte du code.
- **Preuve** : accueil = `destinations.slice(0, 12)` « populaires » et `slice(0, 5)` en raccourcis (`public.js:43-44,70-73`) sur la liste ordonnée `is_popular DESC, name_fr ASC` (`orders.js:25`) ; or la sync EchoRoam insère systématiquement `is_popular = 0` (`sync-echoroam.js:311`) — aucun autre code d'écriture de ce champ trouvé dans `app/src/`. Résultat réel : les 12 premières slugs liées sont alphabétiques (`afghanistan`, `afghanistan-region`, `africa-25-areas`, `aland-islands`, `albania`, `albanie`…), y compris des doublons côte à côte.
- **Portée** : vitrine accueil (maillage entrant principal vers `/esim/*`).
- **Confiance** : élevée sur le mécanisme ; moyenne sur « aucun is_popular≠0 en base » (DB non interrogée — un admin aurait pu en activer).
- **Priorité** : **P2** (agents contenu + maillage interne).
- **Recommandation** : définir une vraie sélection éditoriale (demande + valeur) ou renommer la section ; éviter de propager les doublons du constat 06 en tête de liste.
- **Dépendances** : constats 06/07 (demande mesurée indisponible → critères qualitatifs assumés).
- **Limites** : base Durable Object non lue directement.

### SEO-COORD-12 — Aucune donnée structurée ni métadonnées sociales sur les gabarits à valeur

- **Type** : fait vérifié (absence) ; opportunité = recommandation.
- **Preuve** : `application/ld+json` absent de tous les échantillons réels et du code (grep = 0) ; la page destination expose pourtant prix EUR, validité, offres et fil d'Ariane visible (`destination.js:136,180-185`) sans `Product/Offer`, `BreadcrumbList` ; la FAQ existe en `<details>` (accueil `public.js:135-150`, destination `destination.js:249-265`) sans `FAQPage`. OG/Twitter absents (constat 04).
- **Portée** : `/esim/*` (342), `/`, `/destinations`.
- **Confiance** : élevée. **Priorité** : **P2** (opportunité ; à valider par contenu + technique).
- **Recommandation** : après les arbitrages 05/06, émettre des JSON-LD fidèles aux seules données servies (offre/prix/devise/disponibilité/breadcrumb), jamais de notes/avis inventés (aucune preuve sociale au catalogue, handoff `:52` des décisions produit).
- **Dépendances** : constats 04/06 ; domaine pour les URL absolues (§5).
- **Limites** : éligibilité aux résultats enrichis non garantie (seul Google tranche).

### SEO-COORD-13 — robots.txt correct sur le privé, mais sans déclaration de sitemap et avec angles morts mineurs

- **Type** : fait vérifié.
- **Preuve** : contenu §3 (`app.js:340`). Points : (a) `Disallow` ≠ `noindex` — la protection réelle repose sur les meta `noindex` des pages privées (constat conforme §4.14) ; (b) `/inscription` et `/connexion` non listés — acceptable **car** `noindex` en meta (le crawler doit pouvoir les lire pour appliquer le noindex) ; (c) `/healthz` non listé, JSON 200 sans `X-Robots-Tag` — exposition théorique négligeable ; (d) aucune directive `Sitemap:` (aucun sitemap, constat 03) ; (e) `/legal/dpa` orphelin (200, non liée dans le footer `layout.js:74-77`) — page trouvable seulement par URL directe.
- **Priorité** : **P3**. **Confiance** : élevée.
- **Recommandation** : conserver le principe (noindex meta + Disallow sur le sensible) ; ajouter la ligne `Sitemap:` quand le sitemap existera ; décider du sort de `/legal/dpa` avec le constat 02.
- **Dépendances** : constats 02/03/05.
- **Limites** : comportement d'un crawler tiers non observé (pas de logs).

### SEO-COORD-14 — En-têtes de sécurité présents ; HSTS et favicon absents

- **Type** : fait vérifié.
- **Preuve** : réponses réelles 2026-12-19 : `Content-Security-Policy` stricte (`default-src 'self'`, `frame-ancestors 'none'`…), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy` restrictive — source `app.js:44-51`. Absents des réponses : `Strict-Transport-Security`, `X-Robots-Tag` (voir constat 01). `/favicon.ico` = 204 vide (`app.js:323-326`), pas de `<link rel="icon">` (`layout.js:11-18`).
- **Priorité** : **P3** (HSTS : à évaluer sur le domaine définitif, §5 ; favicon : identité).
- **Recommandation** : vérifier si la plateforme force HSTS sur workers.dev/domaine ; fournir un vrai favicon quand l'identité sera validée.
- **Dépendances** : domaine/identité.
- **Limites** : audit de sécurité complet hors périmètre SEO de cette mission.

### 4.14 Points déjà conformes (contrôles effectués, preuves à l'appui)

- **Rendu serveur lisible sans JS** : le HTML brut curl contient titres, prix et offres des échantillons (`/esim/afghanistan` : 46 radios d'offre ; `/esim/japon` : offre réelle). SSR assumé (`app.js` rend `layout()` côté serveur).
- **Statuts corrects** : 200 pages publiques, 404 pages inconnues/slug inconnu, 303 anonyme → connexion sur `/compte` et `/admin/*` avec `next` sanitisé (`app.js:117-121,285-299`), 404 JSON sur API.
- **Pages privées en `noindex, nofollow`** : vérifiées en réel sur `/connexion`, `/inscription`, `/commande` (offre réelle et sans offre), erreurs 404 ; par code sur `/compte*`, `/order/:token`, `/demo-paiement/*`, tous les rendus `/admin/*` et le handler d'erreurs (`app.js:626,713,774,850,886,926,953,977-1212`).
- **`lang="fr"`, charset UTF-8, viewport, 1 `<h1>` par page échantillonnée**, titres uniques par gabarit (hors doublons d'entités, constat 06).
- **Compression** : réponses gzip servies par Cloudflare (accueil 108 977 o → ≈ 11 667 o avec `Accept-Encoding: gzip`).
- **Liens internes sains sur les gabarits** : cartes destination → `/esim/:slug` (2 liens/carte), filtres région, fil d'Ariane sur `/esim/*`, destinations liées ×6 en « Autres destinations » (`app.js:597-599`, `destination.js:270-278`) — graphe complet laissé à l'agent maillage.

## 5. Différé — dépend du domaine définitif (non exécuté, hors périmètre actif)

À traiter **uniquement** lorsque le propriétaire aura choisi/réservé le domaine :

1. **Canonicals absolues définitives** sur le nouvel hôte (mécanisme du constat 04 paramétré sur `APP_URL`).
2. **Migration workers.dev → domaine** : correspondance 301 de chaque URL indexée éventuellement (constat 01 : inventaire avant bascule), et décision www/non-www + http→https (redirections au niveau Cloudflare/domaine, HSTS du constat 14).
3. **Propriété Search Console + Bing Webmaster** sur le domaine, soumission du sitemap (constat 03), demandes d'exploration ciblées.
4. **Sitemap publié sur le domaine** avec `<loc>` absolues définitives (+ ligne `Sitemap:` dans robots.txt, constat 13) et `lastmod` réels.
5. **OG/Twitter avec URL/image absolues** du domaine ; favicon définitif.
6. **Toute campagne off-page** (backlinks, relations presse, mentions) : ne pointer que sur les URL définitives stables (définition du coordinateur, matrice de dépendances).
7. **Analytics adossé au domaine** si l'outil choisi l'exige (constat 07) et propriété de mesure sur le domaine final.

Ce qui peut être **préparé sans le domaine** (lots ultérieurs, sous mandat) : le
mécanisme (pas les valeurs) de canonical/sitemap/JSON-LD, la règle des facettes
(05), l'arbitrage des doublons (06), le plan d'événements de mesure (07).

## 6. Ordre recommandé pour les agents suivants (séquentiel, technique d'abord)

Conformément à la procédure (`procedure-audit.md` §2, ordre imposé par le
coordinateur) :

1. **`seo-technique-fondations`** — valider/infirmer les constats 01, 03, 04, 05, 08,
   09, 13, 14 sur le code + crawl réel complet des 342 destinations (inventaire,
   statuts, temps, HTML brut vs rendu) ; constater les accès logs/Cloudflare
   réellement disponibles ; proposer le design canonical/facettes/cache (aucune
   implémentation sans mandat). *Seul habilité à valider toute touche à
   l'indexabilité/aux URLs.* **Prochain agent recommandé.**
2. **`seo-analyste-pilotage`** — lot 0 mesure : plan d'instrumentation (événements,
   outil, consentement), baseline possible sans GSC (comptages techniques du point 1),
   procédure de vérification de l'indexation quand l'accès existera (§5).
3. **`seo-strategie-mots-cles`** — demande/intentions FR pour les familles
   (`eSIM {pays}`, bundles régionaux, génériques) ; trancher pays vs `-region` vs
   bundles EN (constat 06) et la valeur SEO des pages `?region=` (constat 05) ;
   sans données GSC : sources qualitatives/SERP datées, aucune métrique inventée.
4. **`seo-contenu-onpage-geo`** — qualité des gabarits (summaries templatisés,
   constat 10), traitement éditorial des pages légales brouillon (constat 02, avec
   le propriétaire), FAQ/données structurées (constat 12), E-E-A-T (identité
   d'éditeur absente des mentions légales).
5. **`seo-maillage-interne`** — graphe réel (profondeur, orphelines dont `/legal/dpa`,
   ancres), sélection « populaires » de l'accueil (constat 11), liens depuis les
   pages à fort volume vers les intentions prioritaires issues du point 3.
6. **`seo-autorite-offpage`** — **différé domaine** (§5.6) : préparer seulement le
   registre de cibles/actifs linkables ; aucun outreach avant domaine définitif.
7. **`seo-local`** — **non applicable en l'état** : vente eSIM en ligne B2C
   francophone, aucun établissement/zone de service constaté (pays d'établissement
   « à confirmer », H-001 du handoff `:10`). Réévaluer uniquement si une présence
   locale réelle est établie par le propriétaire — aucune fiche ni page locale fictive.
8. **`coordinateur-seo`** — consolidation finale : déduplication via ce rapport,
   arbitrage des conflits (notamment création/fusion de pages du constat 06 :
   mots-clés + contenu + technique + analyste), plan par lots P0→P3 avec
   critères d'acceptation et mesure avant/après.

## 7. Limites générales de cet état initial

- Mesures **ponctuelles** (2026-12-19, une machine, un edge Cloudflare) : les temps
  de réponse ne sont ni des Core Web Vitals lab ni terrain ; aucune tendance.
- **Aucune donnée de moteur** : indexation, impressions, positions, liens entrants
  et trafic organique sont inconnus (pas de Search Console, pas de logs consultés,
  pas d'outil tiers interrogé) — rien n'est affirmé sur ces sujets.
- Pages **authentifiées** (compte, admin, commande réelle) vérifiées par le code et
  les réponses anonymes seulement ; aucun compte créé/utilisé, aucun POST, aucune
  commande, aucun paiement.
- Le comptage « 8 597 offres » du contexte propriétaire n'a pas été recounté
  (inventaire des offres par page = agent technique).
- L'IP de contournement (`--resolve`) ne change ni l'hôte ni le Host : les réponses
  sont celles d'un visiteur HTTPS ordinaire de l'URL publique.
