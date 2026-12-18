# Collection d’agents SEO — installation et utilisation

Cette collection réunit un coordinateur et sept spécialistes. Chaque spécialiste analyse son domaine, vérifie les faiblesses à partir de preuves et remet des corrections ou tickets priorisés. L’agent de pilotage organise la mesure et le SEO permanent.

## Fichiers de la collection

| Fichier | Rôle |
|---|---|
| `00-coordinateur-seo.md` | Chef d’orchestre : audit coordonné, arbitrage, priorités, plan et rapport final. |
| `01-seo-technique-fondations.md` | Crawl, indexation, HTTP, rendu, performance, sécurité, logs et automation technique. |
| `02-strategie-mots-cles.md` | Demande, intentions, SERP, clustering, mapping et cannibalisation. |
| `03-contenu-onpage-geo.md` | Qualité des pages, on-page, sources, E-E-A-T et extractibilité GEO. |
| `04-maillage-interne.md` | Architecture, liens internes, graphe, profondeur et pages orphelines. |
| `05-autorite-offpage.md` | Backlinks, mentions, relations presse digitales et croissance d’autorité. |
| `06-seo-local.md` | Google Business Profile, NAP, citations, pages locales et avis éthiques. |
| `07-analyste-pilotage-continu.md` | Mesure, ROI, anomalies, tests et routine permanente d’amélioration. |
| `.claude/agents/*.md` | Copies au format agent de Claude Code, prêtes à installer dans un dépôt. |

## Installation dans Claude Code

1. Place le dossier `agents-seo-collectif` à proximité du dépôt à auditer.
2. Copie son sous-dossier `.claude/agents/` à la racine du dépôt cible. Le résultat attendu est :

```text
projet/
└── .claude/
    └── agents/
        ├── coordinateur-seo.md
        ├── seo-technique-fondations.md
        ├── seo-strategie-mots-cles.md
        ├── seo-contenu-onpage-geo.md
        ├── seo-maillage-interne.md
        ├── seo-autorite-offpage.md
        ├── seo-local.md
        └── seo-analyste-pilotage.md
```

3. Ouvre Claude Code à la racine du projet et vérifie que l’installation de ta version de Claude Code prend en charge les subagents personnalisés. Le format Markdown comporte un frontmatter `name`, `description` et `model`; adapte-le si ton environnement exige une variante.
4. Transmets le prompt de lancement ci-dessous. Commence par un audit en lecture seule. Donne ensuite l’autorisation explicite pour les modifications que tu veux faire réaliser.

Les agents ne constituent pas à eux seuls une automatisation externe : ils travaillent quand Claude Code les invoque. La cadence, les accès et les alertes du SEO permanent doivent être configurés dans les outils du projet, avec autorisation du propriétaire.

## Prompt de lancement à envoyer à Claude

```text
Lis d’abord les fichiers d’agents présents dans .claude/agents/ et le README de la collection. Vérifie que les subagents sont disponibles dans cette session. Si certains ne sont pas installés ou ne peuvent pas être invoqués, signale-le et exécute leurs rôles séparément plutôt que de prétendre les avoir lancés.

Tu es le coordinateur SEO du projet. Commence en lecture seule. Explore le dépôt, les URL et les documents existants. Découvre la stack et les accès réellement disponibles. Ne suppose pas que Search Console, analytics, logs, CMS, CRM ou hébergement sont accessibles.

Établis un état initial et conserve les résultats avant tout changement. Délègue des audits indépendants aux spécialistes pertinents : technique, demande/mots-clés, contenu/on-page/GEO, maillage, autorité off-page, SEO local si applicable, et analyste de mesure/pilotage continu. Chaque agent doit rapporter faits, preuves, hypothèses, limites, priorités, risques, recommandations et critères d’acceptation.

Ne laisse aucun agent modifier, publier, déployer, contacter un tiers, créer des backlinks, toucher à une fiche locale, changer des URLs/indexabilité ou engager une dépense sans mandat explicite. N’expose aucun secret. Ne fabrique ni volumes, ni backlinks, ni trafic, ni position, ni revenu. Sépare faits et hypothèses.

Consolide les constats en supprimant doublons et contradictions. Fais valider toute action affectant routes, canonicals, robots, sitemaps, rendu ou indexabilité par l’agent technique. Priorise les blocages techniques et les risques avant les optimisations secondaires. Construis un plan par lots avec priorité, effort, dépendances, responsable, preuves et mesure après action.

À cette étape, ne modifie rien. Livre : (1) état initial, (2) principaux points faibles classés, (3) preuves et limites, (4) plan d’amélioration, (5) actions qui exigent mon accès ou mon accord, (6) plan permanent de surveillance. Attends mon autorisation avant toute action externe ou changement de production.
```

## Routine permanente suggérée

La cadence est à fixer selon le volume du site et les accès. Elle ne doit pas produire du bruit ni des rapports sans action.

- **À chaque release :** contrôler les URLs touchées, statuts, canonicals, robots, sitemap, rendu et tests automatisés.
- **À chaque cycle de performance :** analyser les évolutions organiques et conversions, confirmer la qualité des données, puis isoler les causes possibles.
- **À intervalles définis par le propriétaire :** crawler le site, relever les erreurs nouvelles, pages orphelines, changements de sitemaps et régressions de performance.
- **À intervalles plus longs :** revoir mapping des requêtes, content decay, concurrence, liens entrants, présence locale et objectifs business.
- **Après incident ou chute :** créer une chronologie, vérifier technique/tracking/saisonnalité/SERP, tester les causes et documenter la prévention.

Ne transforme pas cette cadence en cron sans définir source, accès, seuils, destinataires, coût, sécurité et propriétaire des alertes. Le coordinateur doit marquer chaque tâche comme exécutée ou non; il ne doit jamais supposer qu’une automatisation fonctionne.

## Règles de qualité communes

- Toute conclusion importante a une preuve, ou porte clairement la mention « hypothèse ».
- Un chiffre de volume, trafic, conversion, backlink ou position indique la source, la période et la méthode.
- Chaque recommandation comprend le problème, le périmètre, la priorité, la correction, les critères d’acceptation et la mesure de résultat.
- Les indicateurs propriétaires de priorité sont des outils internes, pas des métriques Google.
- Un sitemap, une soumission d’URL ou une bonne note Lighthouse ne garantit ni indexation ni classement.
- Les pages doivent aider de vrais utilisateurs. Aucun contenu local fictif, avis fabriqué, lien acheté en masse ou contenu généré en série sans valeur.
- La qualité se juge sur la progression vérifiable et la santé durable du site, pas sur la promesse d’un classement garanti.


## Compléments de référence et limites des garanties

Le dossier `RECHERCHE-SOURCES.md` rassemble les pages officielles consultées, leurs enseignements utiles et les méthodes SEO transférées du PDF NumeroVirtuelSMS. Les chemins, fournisseurs, données, offres, chiffres et choix techniques du PDF ne sont pas des valeurs par défaut. Les pages officielles doivent être reconsultées lorsqu’une décision dépend d’une règle ou d’une fonctionnalité qui peut évoluer.

Le manuel technique du fichier `01-seo-technique-fondations.md` est conservé dans sa version longue (environ 10 000 mots); les autres spécialistes ont été approfondis avec procédures propres, formats de preuve, prompts d’audit et d’action, garde-fous et sources. Les mêmes huit fichiers se trouvent dans `.claude/agents/`, prêts à copier. Le README et le fichier de sources restent à la racine de la collection comme documentation de soutien.

### Invocation séquentielle si les sous-agents ne sont pas disponibles

Si l’environnement Claude Code ne permet pas l’orchestration, invoque les sept spécialistes l’un après l’autre avec une mission bornée. Commence par technique, puis recherche/mapping, contenu, maillage, autorité et SEO local si admissible; termine par l’analyste. Fournis à chaque agent les rapports précédents et demande-lui d’identifier les dépendances sans refaire les audits déjà prouvés. Le coordinateur déduplique et arbitre ensuite. Ne prétends pas que les agents ont travaillé en parallèle s’ils ont été exécutés séquentiellement.

### Routine sans planificateur

Les fichiers décrivent une méthode et des prompts; ils ne déclenchent pas eux-mêmes de tâches périodiques. En l’absence d’un planificateur autorisé, crée un rappel dans le système de travail du propriétaire ou lance manuellement une revue hebdomadaire courte, une revue mensuelle par segments et une revue trimestrielle de l’architecture. Une automatisation doit préciser source, permissions, seuils, destinataire, sécurité, coût, arrêt et propriétaire.

Aucune méthode SEO ne garantit la première position, une date de classement, un volume de trafic ou une citation dans les fonctions génératives. L’objectif est de supprimer les obstacles prouvés, d’améliorer la pertinence et la qualité, de créer une architecture cohérente et d’apprendre des résultats mesurés.


## Mémoire et exécutions programmées

Les agents ne s’entraînent pas eux-mêmes et n’acquièrent pas de poids ou de compétences générales par conversation. Ils peuvent s’améliorer dans la continuité d’un projet en lisant un registre durable de décisions, corrections confirmées et résultats mesurés. Le protocole commun est intégré aux huit fichiers. Demande à Claude Code de créer `docs/seo/agent-memory/` (ou de réutiliser l’équivalent existant) lors de l’installation. Toute modification permanente de prompt doit être revue par un humain.

Une exécution automatique toutes les deux heures nécessite un ordonnanceur distinct. Claude Code documente les Scheduled Tasks via `/schedule`; un intervalle cron comme `0 */2 * * *` représente jusqu’à douze exécutions par jour, selon le fuseau et la disponibilité du service. Ces exécutions consomment l’usage Claude Code et requièrent un dépôt, un environnement et des autorisations valides. Demande à l’intégrateur de configurer cette tâche seulement si la fonctionnalité est disponible, de la laisser en lecture seule et de vérifier son premier run. À défaut, il doit expliquer la configuration restante, et ne pas prétendre que l’automatisation tourne.

La cadence bimensuelle est limitée à un contrôle technique léger, des pages prioritaires, alertes nouvelles et tests connus. La stratégie éditoriale, recherche mots-clés, analyse de backlinks et audit complet suivent une cadence plus basse. Les exécutions ne modifient ni le code ni la production; une mémoire nouvelle peut être proposée via branche/PR, jamais fusionnée automatiquement. Voir [documentation Scheduled Tasks](https://docs.anthropic.com/en/docs/claude-code/routines), [mémoire Claude Code](https://docs.anthropic.com/en/docs/claude-code/memory) et [exécution programmatique](https://docs.anthropic.com/en/docs/claude-code/headless).
