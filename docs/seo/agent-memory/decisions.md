# Décisions SEO

| Date | Agent | Fait confirmé | Preuve / source | Confiance | Portée | Décision / résultat | Révision |
|---|---|---|---|---|---|---|---|
| 2026-12-19 | coordinateur-seo | Périmètre actif sans domaine : site sur l'URL temporaire `https://treksim.treksim.workers.dev`, domaine définitif non choisi | `app/wrangler.jsonc:34,38` ; mesures réelles 2026-12-19 dans `docs/seo/audit/2026-12-19-etat-initial.md` §2–3 | élevée | Ce projet | Hors périmètre actif : canonical définitive, redirections www/https, propriété Search Console, soumission de sitemap, campagnes off-page — listés en différé-domaine (état initial §5), non exécutés | Au choix du domaine définitif |
| 2026-12-19 | coordinateur-seo | Mode lecture → action par agent, séquentiel : chaque spécialiste audite puis agit dans son domaine après revue technique pour l'indexabilité/URL/rendu | Instruction complémentaire du propriétaire du 2026-12-19 ; `.claude/skills/seo/SKILL.md` (commencer en lecture seule) | élevée | Ce projet (règle de mission) | Ordre : technique → analyste (mesure) → mots-clés → contenu → maillage → autorité (préparation) → local (non applicable en l'état) → consolidation coordinateur ; backlog `docs/seo/audit/2026-12-19-backlog.md` (B-00 à B-15) | À chaque clôture d'agent |
| 2026-12-19 | coordinateur-seo | Protection d'indexation de l'hôte temporaire et sort des pages légales brouillon : décisions P0 en attente du propriétaire (mécanismes proposés, rien exécuté) | État initial constats SEO-COORD-01 (hôte indexable) et SEO-COORD-02 (7 pages légales brouillon indexables, placeholders visibles) | élevée sur les faits ; décision non prise | Ce projet | À trancher avant toute ouverture à l'indexation : opt-out temporaire sur workers.dev et noindex/retrait des pages légales en l'état ; validation `seo-technique-fondations` requise | Avant le premier lot d'exécution ; au plus tard au choix du domaine |
| 2026-12-19 | seo-technique-fondations | Opt-out de l'hôte temporaire par le **Host de la requête** : `X-Robots-Tag: noindex, nofollow` sur les réponses HTML quand le Host se termine par `.workers.dev` ; jamais conditionné au domaine définitif, disparaît automatiquement sur un domaine personnalisé | Implémentation locale `app/src/app.js` (helpers `_internals`) ; tests dans `app/tests/seo-fondations.test.js` ; rapport `docs/seo/audit/2026-12-19-technique-fondations.md` §2 (B-01) | élevée (mécanisme testé en local) ; effet de production non prouvé avant déploiement | Ce projet | À valider après déploiement ; réviser au choix du domaine |
| 2026-12-19 | seo-technique-fondations | Indexabilité/canonicals : `/legal/*` en méta `noindex` tant que brouillons (textes intacts) ; `/destinations?q=` en `noindex,follow` + canonical vers `/destinations` ; `region=` en canonical auto-référente **provisoire** (avis mots-clés à venir) ; aucune canonical sur le privé déjà `noindex` | Tests par gabarit dans `app/tests/seo-fondations.test.js` ; rapport §2 (B-02/B-03/B-04) | élevée pour `q`/légal ; provisoire pour `region` | Ce projet | Après avis `seo-strategie-mots-cles` sur `region=` ; après finalisation juridique pour `/legal/*` |
| 2026-12-19 | seo-technique-fondations | Normalisation : HEAD = GET sans corps ; slash final et doubles slashes → **308** vers la forme canonique, limité GET/HEAD et hors `/api/*` ; `Cache-Control` inchangé dans ce lot (B-10 : proposition documentée seule, risque session/privé) | Tests HEAD/308/API dans `app/tests/seo-fondations.test.js` ; rapport §2 (B-06/B-10) | élevée | Ce projet | Lot cache ultérieur sur les seules réponses anonymes |

## Format détaillé (si nécessaire)

### [[AAAA-MM-JJ]] — [[Titre]]

- **Agent** :
- **Contexte** :
- **Fait confirmé** :
- **Preuve / source** :
- **Confiance** :
- **Portée** :
- **Décision / résultat** :
- **Échéance de révision** :
