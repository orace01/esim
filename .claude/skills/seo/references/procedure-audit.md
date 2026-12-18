# Procédure d'audit SEO

## 1. État initial (lecture seule)

- Dépôt, stack, routes, pages publiques, sitemaps, robots.txt, canonicals, hreflang, redirections.
- Accès réellement disponibles : Search Console, analytics, logs serveur, CMS, CRM, hébergement, outils de crawl. Ne jamais présumer un accès.
- Historique dans `docs/seo/agent-memory/` : décisions, apprentissages, mesures antérieures.
- Consigner date, périmètre et méthode.

## 2. Répartition par spécialiste

| Spécialiste | Quand le mobiliser | Preuves typiques |
|---|---|---|
| `seo-technique-fondations` | Toujours (blocages, crawl, rendu, indexation, perf, sécurité) | crawl, réponses HTTP, HTML brut vs rendu, robots, sitemaps, logs |
| `seo-strategie-mots-cles` | Audit complet ou question demande/contenu | SERP, données Search Console/outils accessibles, mapping |
| `seo-contenu-onpage-geo` | Pages existantes / qualité éditoriale / GEO | contenu des pages, sources, structure, balisage |
| `seo-maillage-interne` | Architecture / liens internes | graphe de liens, profondeur, pages orphelines |
| `seo-autorite-offpage` | Notoriété / liens entrants | backlinks publics, mentions, relations presse |
| `seo-local` | Uniquement si présence ou zone de service réelle | fiche GBP, NAP, citations, pages locales |
| `seo-analyste-pilotage` | Mesure continue, anomalies, ROI | Search Console, analytics, conversions, logs |
| `coordinateur-seo` | Cadrage, état initial, consolidation, plan | synthèse de tous les rapports |

Ne mobiliser que les spécialistes utiles à la question. Pour un audit complet, les sept sont pertinents (local seulement si admissible).

## 3. Format minimal d'un constat

```text
ID : SEO-<domaine>-<n>
Type : fait vérifié / hypothèse
Constat :
Preuve reproductible : (commande, URL, capture de données)
URL / population :
Méthode et date :
Portée :
Confiance : élevée / moyenne / faible
Priorité : bloquant / haute / moyenne / basse
Recommandation :
Dépendances :
Risque :
Critères d'acceptation :
Tests / non-régression :
Limites d'accès :
```

## 4. Consolidation

- Dédupliquer, confronter les contradictions, vérifier les preuves.
- Faire valider par `seo-technique-fondations` toute recommandation touchant routes, canonicals, robots, sitemaps, rendu ou indexabilité.
- Prioriser : blocages techniques et risques (sécurité, perte d'indexation, erreurs 5xx) avant optimisations secondaires.
- Grouper en lots cohérents : priorité, effort, dépendances, responsable, preuve attendue, mesure après action.
- Séparer ce qui peut être fait par le dépôt de ce qui exige un accès externe ou une confirmation.

## 5. Livraison

1. État initial daté.
2. Principaux points faibles classés.
3. Preuves et limites (accès manquants, incertitudes).
4. Plan par lots.
5. Actions exigeant l'accès ou l'accord du propriétaire.
6. Plan permanent de surveillance (cadence, seuils, destinataires, coût, arrêt, propriétaire).

## 6. Après autorisation explicite

Implémenter par lots bornés, tester (crawl local/HTTP, statuts, canonicals, rendu, non-régression), enregistrer les preuves, mesurer l'effet avec un délai raisonnable, mettre à jour `docs/seo/agent-memory/`.
