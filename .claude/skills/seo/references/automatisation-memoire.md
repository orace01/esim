# Mémoire durable et tâche récurrente SEO

## 1. Registre de mémoire

Emplacement : `docs/seo/agent-memory/` (créé à l'installation).

- `INDEX.md` : vue d'ensemble, conventions, dernière revue.
- `decisions.md` : décisions SEO (date, agent, fait confirmé, preuve/source, confiance, portée, décision/résultat, échéance de révision).
- `learnings.md` : apprentissages confirmés du projet.

Règles :
- Aucun secret, donnée personnelle ni log brut.
- Les agents ne s'entraînent pas et ne deviennent pas universellement plus compétents ; ils capitalisent sur ce registre.
- Toute modification permanente d'un prompt d'agent exige un diff explicatif et une validation humaine (branche/PR, sans merge automatique).
- Les résultats de tâches planifiées ne modifient pas directement le registre sans revue.

## 2. Tâche récurrente proposée (toutes les 2 heures)

**Nom** : `SEO — contrôle santé toutes les 2 h`
**Cadence** : `0 */2 * * *` (UTC) — jusqu'à 12 exécutions par jour ; consomme l'usage du compte.

**Prompt du run** :

```text
Contrôle santé SEO léger, en lecture seule, avec l'agent seo-analyste-pilotage comme invocateur.
Vérifie : tests existants (si présents), échantillon fixe de pages prioritaires, changements depuis le run précédent,
état HTTP/robots/canonical/sitemap et anomalies techniques récentes.
Délègue à seo-technique-fondations uniquement pour vérifier une anomalie reproductible.
N'exécute pas de crawl global, d'analyse complète de backlinks ni de recherche mots-clés.
Déduplique les alertes persistantes.
Ne modifie rien : aucune écriture de code, publication, fusion, changement d'URL, dépense, contact externe, édition GBP/Search Console,
ni désaveu de liens. Toute action de ce type exige une autorisation distincte.
Rends un résultat daté : OK / ALERTE / BLOQUÉ, périmètre, preuves, accès indisponibles, actions recommandées.
```

**Stockage des résultats** : historique de la tâche planifiée ; toute modification durable du registre passe par une branche/PR relue.

**Modèle** : choisir un modèle/effort raisonnable selon les options disponibles.

## 3. Activation

- Sous Claude Code : utiliser `/schedule` ou l'interface Scheduled Tasks officielle du compte. Vérifier le fuseau et que l'expression `0 */2 * * *` est acceptée (fuseau UTC) et correspond bien à 2 h dans l'interface.
- Sous OpenCode : vérifier la disponibilité de l'outil `automation` / tâches planifiées. S'il n'est pas disponible ou si les accès manquent, **ne pas substituer silencieusement** un cron local ou GitHub Actions.
- **Ne jamais affirmer que la tâche est active** sans preuve. Si l'activation exige une action du propriétaire, préparer le prompt ci-dessus, indiquer le chemin exact d'activation et marquer le statut `en attente d'activation`.
- Aucun run planifié ne doit écrire sur la branche par défaut ni effectuer d'action externe.
