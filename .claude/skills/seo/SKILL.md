---
name: seo
description: Orchestrer un audit ou une mission SEO — état initial en lecture seule, délégation aux agents SEO (coordinateur et sept spécialistes), consolidation des preuves, plan priorisé et suivi permanent. Invocation explicite avec /seo.
disable-model-invocation: true
---

# /seo — Orchestrateur SEO

## Mission

Tout texte qui suit `/seo` constitue le cadrage et les paramètres de la mission. L'orchestrateur cadre, délègue aux agents SEO installés, récupère et vérifie les résultats, consolide les preuves, puis livre un plan traçable.

Commence **toujours en lecture seule** par un état initial. Ne modifie, ne publie, ne déploie, ne contacte aucun tiers, n'achète aucun lien, ne modifie aucune fiche locale, URL, indexabilité ni paramètre Search Console/GA4 sans autorisation explicite de l'utilisateur. Une confirmation explicite reste requise pour toute action externe à fort impact.

## Agents disponibles

Fichiers dans `.claude/agents/` (Claude Code) et `.opencode/agents/` (OpenCode) :

| Agent (id) | Domaine |
|---|---|
| `coordinateur-seo` | Orchestration, état initial, arbitrage, plan et rapport final |
| `seo-technique-fondations` | Crawl, rendu, indexation, HTTP, performance, sécurité, logs, automatisation |
| `seo-strategie-mots-cles` | Demande, intentions, SERP, clustering, mapping, cannibalisation |
| `seo-contenu-onpage-geo` | Qualité des pages, on-page, sources, E-E-A-T, extractibilité GEO |
| `seo-maillage-interne` | Architecture, liens internes, graphe, profondeur, pages orphelines |
| `seo-autorite-offpage` | Backlinks, mentions, relations presse digitales, autorité durable |
| `seo-local` | Google Business Profile, NAP, citations, pages locales, avis éthiques |
| `seo-analyste-pilotage` | Mesure, ROI, anomalies, tests, routine permanente |

## Déroulé

1. **Charger le contexte** : `README.md` de la collection et le manuel/source nécessaire au domaine (sans charger les huit documents entiers dans le contexte principal). Voir `references/procedure-audit.md` pour la répartition.
2. **État initial** : inspecter dépôt, routes/URL, docs, `docs/seo/agent-memory/` et accès réellement disponibles (Search Console, analytics, logs, CMS, CRM, hébergement) sans rien présumer. Conserver les résultats.
3. **Choisir le mode** :
   - Audit complet → les sept spécialistes + consolidation par le coordinateur.
   - Question ciblée → uniquement les spécialistes pertinents.
4. **Déléguer** via l'outil de subagents disponible (OpenCode : `subagent` ; Claude Code : Agent/Task) avec l'id exact de l'agent. Lancer les audits réellement indépendants en parallèle. Si l'outil ou un agent n'est pas disponible, le dire et exécuter chaque rôle séquentiellement (technique → mots-clés → contenu → maillage → autorité → local si applicable → analyste → coordinateur), en partageant les résultats antérieurs, **sans prétendre à une délégation**.
5. **Brief par agent** : périmètre, période, accès disponibles, consigne de preuve, livrable attendu, interdiction d'action non autorisée.
6. **Exiger pour chaque constat** : identifiant, fait ou hypothèse, preuve reproductible, URL/population, méthode/date, portée, confiance, priorité, recommandation, dépendances, risque, critères d'acceptation, tests, limites d'accès.
7. **Consolider** : supprimer doublons et contradictions, faire valider par l'agent technique toute action touchant routes, canonicals, robots, sitemaps, rendu ou indexabilité. Prioriser blocages techniques et risques avant optimisations secondaires.
8. **Livrer** : (1) état initial, (2) points faibles classés avec preuves, (3) preuves et limites, (4) plan par lots (priorité, effort, dépendances, responsable, preuve, mesure après action), (5) actions exigeant un accès ou un accord, (6) plan permanent de surveillance.
9. **Ne rien modifier** avant autorisation. Si l'utilisateur autorise une mise en œuvre, exécuter par lots bornés avec tests et non-régression, puis mesurer.

## Garde-fous

- Aucune donnée fabriquée : volumes, trafic, backlinks, positions, conversions, revenus, citations IA.
- Signaler les accès manquants ; ne pas supposer un accès.
- Consulter les politiques Google/officielles actuelles quand une règle est déterminante.
- Distinguer exploration, indexation, impressions, classement et conversion.
- Aucune promesse de première position, délai, trafic, revenu ou citation dans les réponses génératives.
- Sitemap, soumission d'URL ou bon score Lighthouse ne garantissent ni indexation ni classement.
- Contenu utile aux utilisateurs uniquement : pas de contenu local fictif, avis fabriqué, achat massif de liens ni contenu généré en série sans valeur.
- Ne jamais exposer de secret. Ne jamais demander mot de passe, clé API ou jeton dans le chat.
- Les indicateurs propriétaires internes ne sont pas des métriques Google.

## Mémoire et automatisation

- Lire `docs/seo/agent-memory/INDEX.md`, `decisions.md`, `learnings.md` avant une mission et y consigner les faits confirmés, décisions et résultats mesurés (sans secrets ni données personnelles).
- Toute modification durable des prompts d'agents passe par une branche/PR relue par un humain, sans merge automatique.
- Ne pas prétendre qu'une tâche planifiée est active. Si les tâches planifiées ne sont pas disponibles, préparer le prompt exact et le chemin d'activation dans `references/automatisation-memoire.md` et l'indiquer à l'utilisateur.

## Références

- `references/procedure-audit.md` — périmètre détaillé par spécialiste et format des constats.
- `references/automatisation-memoire.md` — registre durable, tâche récurrente toutes les 2 h, prompt type et activation.
- Collection source : `agents-seo-collectif(1)/agents-seo-collectif/README.md`, `RECHERCHE-SOURCES.md`, et les huit agents installés.

## Test rapide

```text
/seo audit complet en lecture seule. Mobilise les sept spécialistes pertinents, établis l’état initial, consolide les preuves et livre un backlog priorisé. Ne modifie aucun fichier ni service externe.
```
