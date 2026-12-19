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

- **Dernière revue** : 2026-12-19 — **consolidation finale B-15 par le rôle coordinateur-seo (exécuté via le fichier de définition, séquentiel), passe close** : rapport `docs/seo/audit/2026-12-19-consolidation-finale.md` (recette HTTP en ligne ~19:26 UTC + `npm test` 55/55 relancé). Revue précédente : état initial en lecture seule (agent 1/8) puis backlog B-00→B-15.
- **Audit SEO lancé ?** : oui — **passe terminée le 2026-12-19** (agents 1→8a + consolidation B-15). Registre final : LIVRÉ 10 (B-00b, B-01, B-03, B-04, B-05, B-06, B-08, B-09, B-12, B-15), DOCUMENTÉ-PROPOSÉ 3 (B-00a, B-10, B-11), DIFFÉRÉ-DOMAINE 2 (B-07, B-13), BLOQUÉ-PROPRIÉTAIRE 1 (B-02), NON APPLICABLE 1 (B-14), en local en attente 0. Prochaine étape : décisions propriétaire (domaine → bascule/GSC, finalisation juridique B-02, recharge wallet + commande test) — voir lots A→G du rapport de consolidation.
- **Cadrage consigné** : périmètre sans domaine, mode lecture→action séquentiel (technique d'abord), décisions P0 en attente du propriétaire — voir `decisions.md` (2026-12-19) ; pièges catalogue/routeur — voir `learnings.md` (2026-12-19).
- **Technique fondations (agent 2/8)** : exécuté **en local, non déployé, non commité** le 2026-12-19 — inventaire B-00b, opt-out Host workers.dev (B-01), noindex légal (B-02 technique), canonicals/`q` (B-03/B-04), sitemap (B-05), HEAD/308 (B-06), ligne Sitemap robots.txt (B-11 partiel) ; `npm test` 37/37. Rapport : `docs/seo/audit/2026-12-19-technique-fondations.md`. Prochain agent : `seo-analyste-pilotage`.
- **Analyste pilotage (agent 3/8, B-00a)** : plan de mesure livré le 2026-12-19 (documents seuls) — `docs/seo/audit/2026-12-19-analyste-pilotage.md`. Aucun outil installé ; activation GSC/analytics + instrumentation différées au domaine et à un mandat explicite. Prochain agent : `seo-strategie-mots-cles`.
- **Stratégie mots-clés (agent 4/8, B-07 + avis B-03)** : registre doublons livré le 2026-12-19 (documents seuls, aucun code) — `docs/seo/audit/2026-12-19-strategie-mots-cles.md`. Comptes réels sitemap/HTML : 342 slugs (8 597 offres aux cartes) = A 26 groupes noms identiques (52), B 69 paires FR/EN (138), C 47 bundles en 7 grappes, D 105 singletons codés. Décisions : fusions différées A/B vers slug codé FR avec ingestion des offres ; C conservé par grappe sous condition de couvertures vérifiées ; facettes `region=` → `noindex,follow` + canonical `/destinations` (avis B-03 tranchant la provisoire technique). Prochain agent : `seo-contenu-onpage-geo`.
- **Contenu/on-page/GEO (agent 5/8, B-09+B-08+B-02 contenu+validation B-07)** : exécuté **en local, non déployé, non commité** le 2026-12-19 — JSON-LD `@graph` fidèle sur les fiches destination (Product/Offer EUR de base, BreadcrumbList, FAQPage = Q/R affichées, URL absolues via `config.appUrl`, zéro avis inventé), metas/titres distincts FR+EN fondés sur les données servies, hébergeur Cloudflare corrigé dans 3 textes légaux brouillons (55 placeholders + noindex intacts, B-02 non clos) ; validation B-07 : paires A/B confirmées substantiellement identiques éditorialement mais jeux d'offres distincts — fusions toujours différées. `npm test` 47/47. Rapport : `docs/seo/audit/2026-12-19-contenu-onpage-geo.md`. Prochain agent : `seo-maillage-interne`.
- **Maillage interne (agent 6/8, B-12)** : exécuté **en local, non déployé, non commité** le 2026-12-19 — graphe réel crawlé (342 fiches à profondeur ≤ 2, aucune orpheline hors `/legal/dpa` maintenue volontaire en brouillon `noindex` B-02), sélection curatoriale déterministe des « populaires » de l'accueil (`CURATED_DESTINATION_SLUGS` : japon, etats-unis, france, espagne, italie, thailande, maroc, canada, turquie, royaume-uni, portugal, europe-30-areas — primaires B-07 vérifiées au sitemap, repli `is_popular/name_fr`), ancres bornées FR+EN corrigées via le dictionnaire ; `npm test` 55/55. Rapport : `docs/seo/audit/2026-12-19-maillage-interne.md`. Prochain agent : `seo-autorite-offpage` (préparation différée domaine).
- **Autorité off-page (agent 7/8, B-13)** : préparation livrée le 2026-12-19 (documents seuls, lecture web uniquement) — `docs/seo/audit/2026-12-19-autorite-offpage.md`, registre explicitement « en attente de domaine ». État vérifié : workers.dev en `X-Robots-Tag: noindex`, aucun outil de liens accessible (profil non mesuré), aucune action consignée. Actifs futurs = 12 curatoriales B-12 puis primaires après fusions B-07 ; 19 cibles FR qualifiées (8 médias, 5 agrégateurs, 3 blogs, 3 communautés) sans métrique ni contact ; 5 formats « à créer après domaine + validation contenu » ; garde-fous et procédure en 7 portes. Aucun outreach/achat/compte/soumission. Prochain agent : `seo-local` (B-14, non applicable en l'état).
- **SEO local (agent 8a, B-14)** : constat de non-applicabilité livré le 2026-12-19 (documents seuls) — `docs/seo/audit/2026-12-19-local.md`. Vente eSIM dématérialisée B2C en ligne, pays d'établissement non confirmé (H-001), aucun établissement/zone/adresse publique constaté, aucune fiche GBP ni page locale ni avis inventorié ; les pages `/esim/:slug` sont des pages destination produit, pas des présences locales. Aucune création. Réactivation conditionnée à un établissement réel confirmé par le propriétaire + domaine définitif + éligibilité revérifiée. Prochain agent : consolidation du coordinateur (B-15).
- **Consolidation finale (B-15, coordinateur)** : passe close le 2026-12-19 — `docs/seo/audit/2026-12-19-consolidation-finale.md`. Arbitrage majeur : les mentions « non déployé, non commité » des rapports de lot technique/contenu/maillage sont **périmées** — l'orchestrateur a déployé entre les lots (commits `a110c81`, `742af6e`) et la recette de consolidation revérifie en ligne `x-robots-tag` workers.dev, canonicals, sitemap 345 `<loc>`, JSON-LD, sélection curatoriale, metas FR/EN, 308/HEAD. B-03 `region=` est implémenté (`app.js:712`) malgré la phrase contraire du lot contenu. Reste bloqué/différé : domaine + bascule/GSC/analytics (lots A/C), juridique B-02 (lot B), fusions B-07 après lecture base DO (lot D), recharge wallet + commande test (lot E). Aucune métrique de trafic/position/conversion affirmée (aucune source pendant la passe).
- **Tâche récurrente 2 h** : non activée — prompt et procédure prêts dans `.claude/skills/seo/references/automatisation-memoire.md`.

## Règles de modification

- Toute modification des prompts d'agents passe par une branche/PR relue par un humain.
- Aucun run automatique ne fusionne ni n'écrit sur la branche par défaut.
