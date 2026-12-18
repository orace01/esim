# Prompt d’intégration pour Claude Code

**À utiliser avec le ZIP `agents-seo-collectif.zip`, dans le terminal Claude Code ouvert à la racine du projet à auditer ou équiper.** Joindre le ZIP à la conversation et coller le prompt ci-dessous. L’intégration vise Claude Code. Dans le chat Claude classique, les subagents personnalisés et commandes slash Claude Code ne sont pas nécessairement disponibles.

---

```text
MISSION
Installe dans ce dépôt la collection SEO jointe comme des sous-agents spécialisés Claude Code et une compétence projet invocable manuellement avec /seo. Quand j’écris /seo au début d’une demande, cette compétence doit cadrer la mission, déléguer les analyses aux spécialistes pertinents, récupérer leurs résultats, les consolider, puis me livrer un plan traçable. N’affirme pas que la commande fonctionne avant de l’avoir installée et vérifiée.

DOCUMENTATION ET DÉCOUVERTE
1. Inspecte d’abord la racine du dépôt, les instructions existantes (CLAUDE.md, README, consignes et scripts), la configuration `.claude/`, l’état Git et les éventuels agents/skills SEO déjà installés. Ne remplace aucun fichier préexistant sans l’avoir lu et compris.
2. Consulte la documentation officielle Claude Code la plus récente avant de choisir le format et l’emplacement du skill ou des subagents :
   - Skills : https://docs.anthropic.com/en/docs/claude-code/skills
   - Sous-agents : https://docs.anthropic.com/en/docs/claude-code/sub-agents
   - Vue d’ensemble des extensions : https://docs.anthropic.com/en/docs/claude-code/features-overview
   Si les URLs ont été redirigées, privilégie les pages officielles canoniques actuelles.
3. Confirme que tu es bien dans Claude Code et que l’outil Agent/subagents est disponible dans cette session. Si ce n’est pas le cas, installe les fichiers quand même et prépare un mode de travail séquentiel; indique clairement que l’orchestration ne peut pas être testée dans cette session.
4. Décompresse le ZIP dans un répertoire temporaire. Confirme qu’il contient le dossier `agents-seo-collectif/`, les huit prompts principaux, les huit copies `.claude/agents/`, le README et le fichier `RECHERCHE-SOURCES.md`. Vérifie les doublons et la correspondance des rôles avant l’installation.

INSTALLATION DES SUBAGENTS
5. Installe les huit agents spécifiques au projet dans `.claude/agents/` à la racine du projet : coordinateur SEO et les sept spécialistes technique, mots-clés, contenu/on-page/GEO, maillage interne, autorité/off-page, local, analyste/pilotage continu.
6. Utilise les copies déjà préparées dans le dossier `.claude/agents/` du ZIP si elles respectent le schéma actuel. Sinon, adapte uniquement le frontmatter nécessaire à la version de Claude Code, sans réduire ni paraphraser le corps des prompts. Le manuel technique long est intentionnellement détaillé : ne le résume pas.
7. Vérifie pour chaque fichier : `name` unique et cohérent avec l’agent, `description` assez précise pour le routage, YAML valide et rôle spécialisé clair. Conserve les restrictions, formats de preuve et garde-fous des textes. Ne donne pas plus d’outils ou permissions que nécessaire. N’ajoute pas de hook, MCP, script automatique, accès externe ou action irréversible sans nécessité et sans me l’indiquer.
8. Ne change pas l’échelle de portée en installant dans `~/.claude/agents/` : l’installation doit d’abord être locale à ce dépôt. Ne remplace pas les agents déjà présents portant le même nom; compare-les, conserve les versions de l’utilisateur et crée une résolution explicite en cas de conflit.

CRÉATION DE LA COMPÉTENCE /seo
9. Crée une compétence projet conforme à la documentation actuelle, idéalement dans `.claude/skills/seo/SKILL.md` si cet emplacement reste valide. Le nom du skill doit être `seo`, afin que l’appel soit `/seo`. Utilise le frontmatter YAML approprié, un `description` précis et, puisque je veux une invocation explicite, le réglage actuel recommandé pour empêcher un lancement spontané hors commande si cela correspond toujours à la documentation.
10. La compétence sert d’orchestrateur d’audit. Elle doit indiquer à Claude de :
   - considérer tout texte qui suit `/seo` comme le cadrage et les paramètres de la mission;
   - lire le README de la collection et le manuel/source spécifique nécessaire, sans charger inutilement les huit documents entiers dans le contexte principal;
   - commencer par l’état initial et un audit en lecture seule;
   - invoquer les subagents par leur nom exact dans le frontmatter, en utilisant l’outil Agent Claude Code disponible;
   - mobiliser les sept spécialistes lorsque l’utilisateur demande un audit SEO complet, et seulement les spécialistes pertinents pour une question ciblée;
   - exécuter en parallèle les audits réellement indépendants si Claude Code le permet; pour les tâches dépendantes, suivre la séquence du coordinateur;
   - fournir à chaque agent un périmètre, une période, les accès réellement disponibles, une consigne de preuve, un livrable attendu et une interdiction d’action non autorisée;
   - faire travailler chaque spécialiste comme analyste du dépôt et du site accessible, non comme simple générateur de conseils génériques;
   - demander pour chaque constat : identifiant, fait ou hypothèse, preuve reproductible, URL/population, méthode/date, portée, confiance, priorité, recommandation, dépendances, risque, critères d’acceptation, tests et limites d’accès;
   - ne pas confondre une tâche confiée à un agent avec un travail accompli; vérifier les résultats retournés, les doublons, les divergences et les dépendances;
   - confier au coordinateur la synthèse finale, le plan priorisé et le suivi permanent;
   - si l’outil Agent ou un agent nommé n’est pas disponible, le dire et exécuter chaque rôle séquentiellement, en partageant les résultats antérieurs au lieu de prétendre à une délégation.
11. La compétence ne doit pas modifier, publier, déployer, contacter des tiers, acheter des liens, modifier une fiche locale, changer des URL, retirer des pages, modifier les paramètres Search Console/GA4, ni créer une automatisation externe par défaut. `/seo` commence en lecture seule et remet un plan. Une mise en œuvre ne commence que si ma demande l’autorise expressément. Pour une action externe à fort impact, demande une confirmation explicite avant cette action.
12. Préserve les méthodes transposables du PDF de référence et du guide de sources : état initial et journal, revue de l’existant avant création, pages programmatiques fondées sur données réelles et contrôlées par lots, comparison HTML brut/rendu, canonicals/sitemaps/langues/liens, `lastmod` réel, sécurité des tâches, tests et non-régression. N’importe pas les noms, stack, routes, offres, valeurs ou hypothèses du projet source dans le projet courant.
13. Ajoute dans le skill les garde-fous : aucune donnée fabriquée; signaler les accès manquants; consulter les politiques Google actuelles quand elles sont déterminantes; distinguer exploration, indexation, impressions, classement et conversion; aucune promesse de première position, délai, trafic ou citation IA.
14. Garde `SKILL.md` court et facile à charger. Place la procédure d’intégration et les références détaillées dans des fichiers auxiliaires du dossier de la compétence, ou fais référence aux fichiers des agents dans `.claude/agents/`. Ne copie pas le manuel technique de 10 000 mots dans le SKILL.md si un référencement du fichier ou une lecture ciblée suffit.

TESTS ET CONTRÔLES
15. Vérifie que les huit fichiers agent sont bien présents et que leurs noms correspondent aux identifiants appelés par le skill. Recherche les erreurs de frontmatter/YAML, les doublons de `name` et les fences Markdown incomplètes. Vérifie les différences avec les fichiers sources du ZIP.
16. Valide la compétence avec la méthode documentée pour la version installée. Si l’outil de validation ne peut être exécuté, fais une vérification structurelle et dis-le. N’installe pas d’outil ou dépendance non nécessaire juste pour produire un résultat vert.
17. Vérifie la reconnaissance de `/seo` dans le projet avec la méthode interactive disponible. Si un redémarrage de Claude Code est requis, ne prétends pas pouvoir le faire sans accès : indique exactement à l’utilisateur comment redémarrer puis tester `/seo audit complet`.
18. Ne lance pas un audit SEO complet du projet à ce stade, sauf si le message contenant ce prompt demande aussi explicitement l’audit. Ici, ma demande porte d’abord sur l’installation. N’apporte aucune modification à l’application ou au site durant cette intégration.

AUTOMATISATION RÉCURRENTE ET MÉMOIRE DURABLE
19. Consulte aussi la documentation officielle actuelle sur la mémoire Claude Code et les tâches planifiées : https://docs.anthropic.com/en/docs/claude-code/memory et https://docs.anthropic.com/en/docs/claude-code/routines. Distingue la mémoire persistante de projet de l’entraînement du modèle. Les agents ne se réentraînent pas et ne deviennent pas universellement plus compétents; ils peuvent capitaliser sur un journal durable, les corrections confirmées, décisions et mesures du projet.
20. Crée, après vérification de l’existant, un registre projet simple et versionnable, idéalement `docs/seo/agent-memory/INDEX.md`, `decisions.md` et `learnings.md`. Il doit porter date, agent, fait confirmé, preuve/source, confiance, portée, décision/résultat et échéance de révision. N’y stocke aucun secret, donnée personnelle ou log brut. N’édite pas automatiquement les prompts généraux des agents. Les changements d’instructions exigent un diff explicatif et validation humaine.
21. Configure aussi, si les Scheduled Tasks Claude Code sont accessibles sur mon compte et pour ce dépôt, une tâche récurrente de contrôle SEO léger toutes les deux heures. Utilise le mécanisme officiel documenté (`/schedule` ou interface Scheduled Tasks) et vérifie le fuseau. Pour une expression cron cinq champs, la documentation actuelle donne `0 */2 * * *` en UTC; confirme que le contrôle de saisie l’accepte et que la fréquence correspond à deux heures dans l’interface. Donne à la tâche un nom explicite comme `SEO — contrôle santé toutes les 2 h`.
22. Le prompt de cette tâche récurrente doit invoquer l’agent analyste/pilotage continu pour un contrôle rapide, comparatif, en lecture seule. À chaque run : vérifier tests existants et un échantillon fixe de pages prioritaires, changements depuis le run précédent, état HTTP/robots/canonical/sitemap et anomalies techniques récentes. Déléguer à l’agent technique uniquement pour vérifier une anomalie reproductible; n’exécuter les autres spécialistes que si le problème relève de leur domaine. Ne lance pas un crawl global, l’analyse complète des backlinks ou une recherche mots-clés à chaque passage. Déduplique les alertes persistantes.
23. Les tâches planifiées consomment l’usage du compte et peuvent exécuter jusqu’à douze runs par jour à cette fréquence. Explique cette conséquence dans le rapport d’installation et sélectionne un modèle/effort raisonnable selon les options disponibles. Aucun run programmé ne doit modifier le code, publier, déployer, fusionner, changer une URL, engager une dépense, contacter des tiers, éditer GBP/Search Console, désavouer des liens ou écrire directement sur la branche par défaut. Toute action de ce type reste soumise à une autorisation distincte.
24. Chaque run doit produire `OK`, `ALERTE` ou `BLOQUÉ`, dater le résultat, citer le périmètre et les preuves, signaler les accès indisponibles et ne pas répéter les mêmes alertes sans changement. Stocke les résultats dans l’historique de tâche; une modification durable du registre d’apprentissage doit passer par une branche/PR relue, sans merge automatique.
25. Si les Scheduled Tasks ne sont pas disponibles dans cette session ou sur le compte, ne substitue pas silencieusement un cron local ou GitHub Actions. Prépare la tâche, le prompt exact et le chemin d’activation manuel dans l’interface `/schedule`; indique que la mise en service nécessite cette action. N’invente pas un statut « actif ».


LIVRABLE
À la fin, fournis :
- les chemins des huit agents installés;
- le chemin du skill et son `SKILL.md`;
- les fichiers auxiliaires créés;
- les validations réellement exécutées et leurs résultats;
- les conflits ou accès impossibles;
- les instructions simples pour relancer Claude Code et appeler `/seo`;
- une commande de test courte, par exemple `/seo audit complet en lecture seule`.

Ne marque comme terminé que ce qui a été vérifié. N’affirme ni que les sous-agents ont tourné si tu n’as pas vu leur invocation ni que la slash command est reconnue si l’environnement ne permet pas ce test.
```

---

## Test après intégration

Une fois les fichiers installés, redémarrer Claude Code si nécessaire puis lancer, dans le dépôt équipé :

```text
/seo audit complet en lecture seule. Analyse le projet, mobilise les sept spécialistes pertinents, établis l’état initial, consolide les preuves et livre un backlog priorisé. Ne modifie aucun fichier ni service externe.
```

## Documentation officielle consultée

- [Skills Claude Code](https://docs.anthropic.com/en/docs/claude-code/skills)
- [Sous-agents Claude Code](https://docs.anthropic.com/en/docs/claude-code/sub-agents)
- [Vue d’ensemble des extensions Claude Code](https://docs.anthropic.com/en/docs/claude-code/features-overview)
