# SEO technique — Fondations (agent 2/8, exécution locale)

- **Date** : 2026-12-19 (~19:04 UTC pour l'inventaire en ligne ; preuves locales après).
- **Rôle exécuté** : `seo-technique-fondations` via le fichier de définition
  `/home/orace/saas/esim/.opencode/agents/seo-technique-fondations.md` (exécution
  séquentielle du rôle, **pas un subagent natif de cet id**).
- **Cadrage** : lecture puis action dans le périmètre indépendant du domaine définitif ;
  exécution **en local uniquement** (code + tests, base mémoire). **Aucun déploiement,
  aucun commit, aucune soumission externe, aucun contact tiers, aucun secret consigné.**
  Le site en ligne `https://treksim.treksim.workers.dev` est **inchangé** par ce lot :
  toutes les preuves « après » ci-dessous proviennent de l'application de test locale
  (`tests/helpers.js`, `startTestApp()`), pas de la production.
- **Sources lues** : `docs/seo/audit/2026-12-19-etat-initial.md`,
  `docs/seo/audit/2026-12-19-backlog.md` (B-00b, B-01, B-03, B-04, B-05, B-06, B-11),
  `docs/seo/agent-memory/` (INDEX, decisions, learnings), code `app/src/app.js`,
  `app/src/web/views/layout.js`, `app/src/config.js`, `app/src/services/orders.js`,
  tests existants (31 tests verts avant modification).

## 1. B-00b — Inventaire technique reproductible (site déployé, avant tout changement)

### Méthode / commandes

Depuis cette machine, `workers.dev` n'est joignable qu'en IPv4 via `--resolve`
(résolution DNS IPv6 uniquement) ; l'IP ne change ni l'hôte ni le `Host` :

```bash
curl --resolve treksim.treksim.workers.dev:443:172.67.223.248 \
  -sS -D - -o /dev/null -w '%{http_code} %{size_download} %{time_total}\n' \
  https://treksim.treksim.workers.dev/
# variantes : -X HEAD, --path-as-is pour //destinations, -H 'Accept-Encoding: gzip'
```

### Mesures (2026-12-19 ~19:04 UTC, GET anonymes, HTTP/2, edge Cloudflare `LIS`)

| URL | Statut | Taille brute | Gzip | Temps curl* | `X-Robots-Tag` | Méta robots | Canonical | Cache-Control |
|---|---|---|---|---|---|---|---|---|
| `/` | 200 | 108 977 o | 11 667 o | 0,69–1,13 s | absent | absente | absente | `no-store` |
| `/destinations` | 200 | 271 480 o | 12 739 o | 0,79–1,22 s | absent | absente | absente | `no-store` |
| `/destinations?q=Japon` | 200 | 6 531 o | — | 0,53 s | absent | absente | absente | `no-store` |
| `/destinations?region=Asie` | 200 | 34 974 o | — | 1,01 s | absent | absente | absente | `no-store` |
| `/esim/japon` | 200 | 146 680 o | 7 965 o | 0,72–0,74 s | absent | absente | absente | `no-store` |
| `/contact` | 200 | 5 047 o | — | 0,47 s | absent | absente | absente | `no-store` |
| `/legal/cgv` | 200 | 11 108 o | — | 0,46–0,50 s | absent | absente | absente | `no-store` |
| `/robots.txt` | 200 | 127 o | — | 0,54 s | absent | — | — | `public, max-age=300` |
| `/sitemap.xml` | **404** | 3 311 o (page erreur) | — | 0,50 s | absent | `noindex,nofollow` (erreur) | absente | `no-store` |
| `/favicon.ico` | **204** | 0 o | — | 0,50 s | absent | — | — | — |
| `/destinations/` | **404** | 3 311 o | — | 0,44 s | absent | erreur | absente | `no-store` |
| `HEAD /` | **404** | 0 o | — | 0,66 s | absent | erreur | absente | `no-store` |
| `//destinations` (`--path-as-is`) | **200 = accueil** | 108 977 o | — | — | absent | absente | absente | `no-store` |

\* Temps single-shot depuis cette machine, **ni lab ni terrain** (pas de CWV mesurés).

En-têtes de `/` observés : `Content-Security-Policy` stricte, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`,
`Permissions-Policy` restrictive, `Cross-Origin-Opener-Policy: same-origin`,
cookie CSRF `HttpOnly; Secure; SameSite=Lax` à chaque réponse HTML.
**Absents** : `Strict-Transport-Security`, `X-Robots-Tag`, `ETag`, `Last-Modified`.
`robots.txt` réel = exactement les 6 `Disallow` de l'état initial, **sans ligne `Sitemap:`**.
Population : `/destinations` lie **342 slugs uniques** `/esim/:slug` (comptage regex
sur le HTML servi, identique à l'état initial). `/legal/cgv` contient toujours
11 occurrences de `À CONFIRMER`.

### Écarts vs l'état initial (2026-12-19-etat-initial.md)

- **Aucun écart de fond** : tous les constats SEO-COORD-01…05, 08, 09, 13, 14 revérifiés
  sur l'échantillon sont confirmés tels quels (aucune canonical, aucun `X-Robots-Tag`,
  sitemap 404, HEAD 404, `//destinations` → accueil 200, HTML en `no-store`,
  favicon 204, HSTS absent).
- Écarts purement quantitatifs : `/esim/japon` = 146 680 o contre 144 784 o dans
  l'état initial (variation du catalogue/offres entre deux passages, sans signification
  technique) ; temps curl du même ordre de grandeur.
- Accès logs/Cloudflare/Search Console : **toujours aucun** (pas de session
  `wrangler tail`, pas de dashboard, pas de propriété GSC) — rien n'est affirmé sur
  l'indexation réelle, le trafic ou les CWV.

## 2. Changements techniques exécutés en local (non déployés, non commités)

Fichiers touchés : `app/src/app.js`, `app/src/web/views/layout.js`,
nouveau `app/tests/seo-fondations.test.js`. Aucune dépendance ajoutée, style ESM
existant conservé. Helpers purs exportés dans `_internals` :
`requestHost`, `isWorkersDevHost`, `xRobotsTagForHost`, `absoluteAppUrl`,
`escapeXml`, `normalizeUrlPath`, `sitemapLastmod`, `buildSitemapXml`.

### B-01 — Opt-out d'indexation de l'hôte temporaire (conditionnel au Host)

- Décision : `X-Robots-Tag: noindex, nofollow` ajouté aux **réponses HTML** quand le
  `Host` de la requête se termine par `.workers.dev` (insensible à la casse, port
  retiré ; `x-forwarded-host` seulement si `trustProxy`). Mécanisme **jamais**
  conditionné au domaine définitif : dès qu'un domaine personnalisé sera servi,
  le signal disparaît automatiquement, sans changement de code.
- Implémentation : helper `html()` de `baseResponseHelpers` + branche HTML du
  handler d'erreurs. Les réponses non-HTML (JSON, XML, texte, statiques) ne reçoivent
  pas l'en-tête. Les pages déjà en méta `noindex` conservent leur méta inchangée
  (l'en-tête est redondant sur ces pages seulement quand l'hôte est workers.dev).
- Preuve locale (requête brute avec `Host: treksim.treksim.workers.dev`) :
  `GET /` → 200, `x-robots-tag: noindex, nofollow` ; même requête sans ce Host →
  en-tête absent ; `GET /robots.txt` sur workers.dev → en-tête absent.

### B-02 (partie technique) — Pages légales en `noindex`

- Les 7 pages `/legal/*` sont rendues avec `<meta name="robots" content="noindex, nofollow">`
  tant que les textes sont des brouillons (`h.render({ noindex: true })`).
  **Aucun texte légal modifié** (rôle de l'agent contenu, plus tard).
  Vérifié en test pour les 7 slugs, et aucune canonical sur ces pages.

### B-04 + B-03 — Canonical par gabarit paramétrée par `config.appUrl`

`layout()` accepte désormais `canonical` et `robots` (prioritaire sur le booléen
`noindex` historique, inchangé pour les appels existants). Toutes les URL absolues
sont construites depuis `config.appUrl` (slash final retiré) : changer `APP_URL`
au domaine définitif changera les valeurs sans toucher au code.

| Gabarit | Canonical émise | Méta robots |
|---|---|---|
| `/` | `<APP_URL>/` (auto-référente) | aucune |
| `/esim/<slug>` | `<APP_URL>/esim/<slug>` (slug de la fiche, encodé) | aucune |
| `/contact` (y compris `?ref=`/`?commande=`) | `<APP_URL>/contact` | aucune |
| `/destinations` sans `q` ni région valide (y compris `?tri=…`) | `<APP_URL>/destinations` | aucune |
| `/destinations?region=<région valide>` | `<APP_URL>/destinations?region=<région>` auto-référente (**provisoire**, avis mots-clés à venir — B-03 non tranché pour `region=`) | aucune |
| `/destinations?q=<non vide>` (avec ou sans région) | `<APP_URL>/destinations` (base, sans paramètre) | `noindex, follow` |

- Cas limite assumé : `?q=` vide/blancs après trim = pas de recherche → canonical
  habituelle, pas de `noindex`.
- Aucune canonical sur les pages privées déjà `noindex` (vérifié sur `/connexion`) ni
  sur les erreurs. Le sort définitif des pages `region=` reste à l'avis mots-clés.

### B-05 — `GET /sitemap.xml` généré depuis la base active

- Entrées : accueil, `/destinations`, `/contact`, une URL par destination
  `is_active = 1` (`SELECT slug, updated_at … ORDER BY slug`). Aucune URL légale,
  facette (`?q`/`?region`), privée ou en erreur.
- `<lastmod>` uniquement depuis `destinations.updated_at` réel, normalisé en ISO ;
  valeur absente/invalide → `<lastmod>` omis (jamais la date du jour).
- Échappement XML des `<loc>` (`escapeXml`) et slug encodé en URL ; réponses
  `200`, `Content-Type: application/xml; charset=utf-8`, `Cache-Control: public, max-age=300`
  (cohérent avec `/robots.txt`). HEAD pris en charge (voir B-06).
- Preuve locale : XML bien formé parsé par un parseur strict (199 `<url>` en base
  démo = 196 destinations actives + 3 fixes), `lastmod` du Portugal égal à son
  `updated_at` en base, destination désactivée exclue, slug hostile
  (`a&b<c>`) servi encodé `a%26b%3Cc%3E` sans XML brut. **Aucune soumission.**

### B-06 — Normalisation HEAD / slash final / doubles slashes

- **HEAD** : traité comme GET (route effective `GET`), corps supprimé dans
  `handler()` (enveloppe de `res.end`), en-têtes conservés. Preuve : `HEAD /` brut →
  200, 0 octet de corps ; idem `/destinations` et `/sitemap.xml`.
- **Slash final et doubles slashes** : le chemin brut (`req.url` avant `?`/`#`) est
  normalisé (`normalizeUrlPath` : `//+` → `/`, slash final retiré sauf racine) **avant**
  le parsing `new URL(...)` — ce qui corrige aussi le piège `//destinations` interprété
  comme un hôte. Si normalisé ≠ brut : **308** vers la forme canonique, query string
  préservée. Limité à GET/HEAD et **hors `/api/*`** (webhooks et API inchangés,
  aucune redirection existante touchée). Preuves :
  `GET /destinations/` → 308 `/destinations` ; `//destinations?region=Europe` →
  308 `/destinations?region=Europe` ; `/esim//portugal` → 308 `/esim/portugal` ;
  `GET /api/orders/<jeton>/status/` → 404 JSON (pas de 308).

### B-11 (partiel) — `robots.txt` ; favicon/HSTS constatés seulement

- `/robots.txt` gagne une ligne `Sitemap: <APP_URL>/sitemap.xml` (valeur lue depuis
  `config.appUrl`, donc prête pour le domaine définitif).
- **Non modifié, constaté** : `/favicon.ico` reste un 204 vide sans `<link rel="icon">`
  (identité non validée) ; **aucun `Strict-Transport-Security`** dans les réponses
  réelles (à évaluer sur le domaine définitif avant tout `includeSubDomains`/preload).

### B-10 (cache/perf) — Mesures + proposition, **aucun changement de Cache-Control**

Constat (inventaire §1) : tout le HTML public est en `no-store`, y compris les pages
anonymes ; `/destinations` = 271 Ko brut / 12,7 Ko gzip en une seule page ;
compression Cloudflare effective ; CSS/JS versionnés déjà en cache edge.

Proposition documentée pour un lot ultérieur (risque session/privé trop élevé pour
ce lot) : ne rendre cacheable que les réponses **anonymes** vérifiées sans cookie de
session, par gabarit (`/`, `/destinations` hors `q`, `/esim/*`), avec
`Cache-Control: public, max-age=60` (+ ETag), en supprimant l'émission du cookie CSRF
sur ces réponses anonymes cacheables ; conserver `no-store` dès qu'une session/cookie
est présent et sur tout le privé/transactionnel. Piège à éviter : une réponse mise en
cache ne doit jamais contenir le chip utilisateur ni un jeton CSRF lié à une session.
Mesure avant tout changement : poids/temps par gabarit (déjà au §1) puis lab/terrain
quand l'audience existera.

## 3. Tests

- Avant : `npm test` = **31/31 verts**.
- Après : **37/37 verts** (31 existants + 6 nouveaux dans
  `app/tests/seo-fondations.test.js`) : helpers purs (hôte workers.dev, échappement
  XML, normalisation, lastmod), canonical/robots par gabarit + privé sans canonical,
  sitemap (contenu, comptage = actives + 3, `lastmod` réel, exclusion inactive, slug
  échappé), `X-Robots-Tag` conditionnel au Host (requête HTTP brute), HEAD sans corps,
  308 slash/double-slash, API inchangée, ligne `Sitemap:` dans robots.txt.

## 4. Exécuté vs différé

**Exécuté en local (code + tests, non déployé, non commité)** : B-00b (inventaire),
B-01 (mécanisme), B-02 technique (noindex légal), B-03/B-04 (canonicals + règle
`q`), B-05 (génération sitemap), B-06 (HEAD + 308), B-11 partiel (ligne Sitemap).

**Volontairement non fait** : aucun déploiement ni commit ; aucune soumission
sitemap/Search Console ; aucun changement de `Cache-Control` (B-10 : proposition
seule) ; aucun favicon ni HSTS (B-11 : constat seul) ; aucun texte légal modifié ;
aucune décision sur `region=` au-delà de la canonical auto-référente provisoire ;
aucun domaine définitif supposé (toutes les valeurs absolues suivent `APP_URL`).

**Différé domaine** (inchangé) : valeurs canonical/sitemap définitives, migration
301 des URL workers.dev éventuellement indexées, propriété Search Console,
soumission du sitemap, HSTS final, favicon d'identité validée.

## 5. Risques résiduels

- Sur workers.dev, le sitemap liste des URL que le `X-Robots-Tag` rend non indexables :
  cohérent pour la découverte, mais le sitemap ne deviendra un signal utile que sur
  le domaine définitif (où l'en-tête disparaît).
- `APP_URL` de production vaut encore l'URL workers.dev : après déploiement de ce lot
  (décision propriétaire), les canonicals pointeraient temporairement vers workers.dev
  tout en étant `noindex` via l'en-tête — sans risque d'indexation, mais à basculer
  avec `APP_URL` au domaine.
- Hôte workers.dev détecté via l'en-tête `Host` (ou `x-forwarded-host` si `trustProxy`) :
  un proxy qui réécrirait le Host masquerait le signal ; comportement Cloudflare actuel
  conforme (vérifié en réel pour le Host, le mécanisme reste à prouver après déploiement).
- Redirection 308 limitée à GET/HEAD hors `/api/` : un POST vers `/contact/`
  reste un 404 comme avant (choix délibéré de moindre risque).
