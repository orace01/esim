# Mémoire des agents SEO — Index

> Registre durable et versionnable. Aucun secret, aucune donnée personnelle, aucun log brut.
> Les agents ne s'entraînent pas : ils capitalisent sur les faits confirmés, décisions et mesures consignés ici.

## Fichiers

- `decisions.md` — décisions SEO prises, preuves et révision.
- `learnings.md` — apprentissages confirmés du projet.

## Conventions

Chaque entrée contient : date, agent, fait confirmé, preuve/source, confiance, portée, décision/résultat, échéance de révision.

| Date | Agent | Sujet | Fichier | Statut |
|---|---|---|---|---|
| | | | | |

## État

- **Dernière revue** : 2026-12-19 — état initial en lecture seule par le rôle coordinateur-seo (exécuté via le fichier de définition, séquentiel), puis exécution de la partie coordinateur sur instruction du propriétaire : rapport `docs/seo/audit/2026-12-19-etat-initial.md`, backlog `docs/seo/audit/2026-12-19-backlog.md` (B-00→B-15), faits périmés corrigés dans `docs/seo/handoff-produit.md` (mise à jour datée 2026-12-19).
- **Audit SEO lancé ?** : oui — état initial livré le 2026-12-19 (agent 1/8) ; prochain agent recommandé : `seo-technique-fondations`. Aucune modification de code, du site en ligne ni d'aucun service externe n'a été faite ; seuls des fichiers `docs/seo/**` ont été créés/modifiés.
- **Cadrage consigné** : périmètre sans domaine, mode lecture→action séquentiel (technique d'abord), décisions P0 en attente du propriétaire — voir `decisions.md` (2026-12-19) ; pièges catalogue/routeur — voir `learnings.md` (2026-12-19).
- **Technique fondations (agent 2/8)** : exécuté **en local, non déployé, non commité** le 2026-12-19 — inventaire B-00b, opt-out Host workers.dev (B-01), noindex légal (B-02 technique), canonicals/`q` (B-03/B-04), sitemap (B-05), HEAD/308 (B-06), ligne Sitemap robots.txt (B-11 partiel) ; `npm test` 37/37. Rapport : `docs/seo/audit/2026-12-19-technique-fondations.md`. Prochain agent : `seo-analyste-pilotage`.
- **Analyste pilotage (agent 3/8, B-00a)** : plan de mesure livré le 2026-12-19 (documents seuls) — `docs/seo/audit/2026-12-19-analyste-pilotage.md`. Aucun outil installé ; activation GSC/analytics + instrumentation différées au domaine et à un mandat explicite. Prochain agent : `seo-strategie-mots-cles`.
- **Tâche récurrente 2 h** : non activée — prompt et procédure prêts dans `.claude/skills/seo/references/automatisation-memoire.md`.

## Règles de modification

- Toute modification des prompts d'agents passe par une branche/PR relue par un humain.
- Aucun run automatique ne fusionne ni n'écrit sur la branche par défaut.
