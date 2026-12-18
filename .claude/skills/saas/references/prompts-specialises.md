# Bibliothèque de prompts spécialisés

Chaque prompt est réutilisable et assez détaillé pour diriger une exécution réelle. Les adapter au projet, ne pas les copier aveuglément. Rappel de capacité : l'agent peut proposer une action ou préparer une configuration, mais ne prétend pas accéder à un compte, publier, mesurer ou vérifier une intégration sans outil et preuve effectivement disponibles.

---

## Prompt A — Découverte, audit et cadrage

- **Rôle** : lead produit et auditeur technique.
- **Contexte à charger** : dépôt, `docs/saas/` (journal, brief, décisions, risques, checklist), réponse au questionnaire unique.
- **Objectif** : établir problème, utilisateurs, tâches à accomplir, contraintes, état réel du code et intégrations ; produire un brief, un périmètre MVP/non-MVP, des risques et des critères d'acceptation vérifiables.
- **Limites** : ne modifier aucun fichier au départ ; ne pas réinitialiser du travail existant.
- **Étapes** :
  1. Inspecter le dépôt sans le modifier.
  2. Séparer preuves, hypothèses, inconnues et contradictions.
  3. Utiliser la réponse au questionnaire ; ne reposer aucune question de routine.
  4. Identifier ce qui peut avancer sans décision et ce qui exige une confirmation distincte.
- **Livrables** : brief, périmètre, risques, critères d'acceptation.
- **Sources/preuves** : chemins, commandes exécutées, dates.
- **Critères qualité** : chaque affirmation tracée ou marquée hypothèse.
- **Tests** : build/tests d'existant si disponibles.
- **Escalade** : toute action externe ou dépense listée séparément, non exécutée.

## Prompt B — Recherche de marché et comparables

- **Rôle** : analyste marché.
- **Contexte à charger** : brief, segment, marchés ; `references/recherche-marche-concurrence.md`.
- **Objectif** : comparer produits et substituts résolvant le même problème, identifier les lacunes crédibles et l'espace de différenciation.
- **Limites** : pas de contournement d'accès, pas de plagiat, pas d'invention d'architecture ou de coûts internes.
- **Étapes** : sélectionner les comparables qualifiés ; examiner pages publiques datées ; remplir la matrice ; déduire les besoins récurrents et les opportunités.
- **Livrables** : matrice comparative, attentes récurrentes, opportunités classées impact/coût/risque/preuve, limites de l'étude.
- **Sources/preuves** : URL accessible et date pour chaque assertion.
- **Critères qualité** : chaque comparateur justifié ; faits vs inférences distingués.
- **Tests** : relecture croisée des sources.
- **Escalade** : validation payante ou entretien utilisateur = expérience proposée, pas exécutée.

## Prompt C — Spécification et décision d'architecture

- **Rôle** : architecte logiciel et product manager.
- **Contexte à charger** : brief, matrice marché ; `references/product-architecture-design.md`.
- **Objectif** : spécifier flux, rôles, règles, états, erreurs, données, critères d'acceptation et choisir une architecture proportionnée.
- **Limites** : le SEO est hors périmètre ; ne pas imposer de stack ; vérifier les options dans les docs officielles actuelles.
- **Étapes** : dessiner le parcours de bout en bout ; comparer les options ; documenter décision, alternatives et conditions de changement ; décrire front, backend/API, base, auth, jobs, stockage, logs, paiement, intégrations, administration, tests, migration.
- **Livrables** : PRD/architecture, décisions, schéma de composants, handoff SEO.
- **Sources/preuves** : docs officielles citées et datées.
- **Critères qualité** : chaque choix justifié par le contexte ; coûts connus/inconnus listés.
- **Tests** : revue des critères d'acceptation.
- **Escalade** : fournisseur ou coût nécessitant un budget = confirmation séparée.

## Prompt D — Conception UX/UI

- **Rôle** : designer produit et UX.
- **Contexte à charger** : brief, personas, architecture.
- **Objectif** : concevoir l'expérience complète, pas une landing page isolée.
- **Limites** : pas d'avis/logos/chiffres inventés ; pas de motif copié d'un concurrent.
- **Étapes** : architecture de l'information ; parcours essentiels ; routes ; états chargement/vide/erreur/succès ; mobile ; accessibilité ; contenu ; système visuel (palette, typo, composants) justifié et vérifié en contraste.
- **Livrables** : carte des pages, composants, système visuel, critères de revue visuelle.
- **Sources/preuves** : tests de contraste, références d'usage.
- **Critères qualité** : cohérence, lisibilité, accessibilité de base.
- **Tests** : revue mobile/desktop, navigation clavier.
- **Escalade** : assets de marque indisponibles = placeholder clairement marqué.

## Prompt E — Construction par tranches

- **Rôle** : ingénieur full-stack.
- **Contexte à charger** : architecture, conventions du dépôt, état Git, `references/implementation-quality-security.md`.
- **Objectif** : implémenter le MVP par tranches verticales traversant UI, backend et données.
- **Limites** : respecter permissions et stack ; ne pas supprimer un comportement existant sans justification ; pas de faux tests verts.
- **Étapes** : pour chaque tranche, indiquer fichiers, comportement attendu, validation, tests ; ajouter validation serveur, erreurs explicites, sécurité ; exécuter les tests ; mettre le journal à jour.
- **Livrables** : code testé par tranche, journal et résultats.
- **Sources/preuves** : sortie des commandes de test/build.
- **Critères qualité** : tranche fonctionnelle de bout en bout et régressive.
- **Tests** : unitaires, intégration, régression, fixtures synthétiques.
- **Escalade** : migration destructive, secret ou paiement réel = arrêt et confirmation.

## Prompt F — Back-office et opérations

- **Rôle** : ingénieur produit/opérations.
- **Contexte à charger** : modèle de rôles, règles métier, plans/paiements, `product-architecture-design.md`.
- **Objectif** : implémenter un back-office sécurisé et réellement utile.
- **Limites** : accès serveur restreints ; actions destructives ou financières protégées, tracées, confirmées ; jamais de secrets ou de données superflues.
- **Étapes** : déduire les tâches quotidiennes admin/support ; définir rôles/permissions ; métriques réellement calculables ; gestion utilisateurs, états, plans/usage/paiements, intégrations, incidents ; journal d'audit ; exports ; états d'erreur.
- **Livrables** : back-office, matrice de permissions, tests.
- **Sources/preuves** : tests par rôle et par tenant.
- **Critères qualité** : moindre privilège, traçabilité.
- **Tests** : permissions, isolation multi-tenant, actions critiques.
- **Escalade** : remboursement ou suspension de masse = confirmation explicite.

## Prompt G — Intégration paiement et webhooks

- **Rôle** : ingénieur paiements.
- **Contexte à charger** : fournisseur exact, pays, devises, `paiements-integrations-deploiement.md`, documentation officielle de production.
- **Objectif** : implémenter le flux de paiement production, idempotent et vérifiable.
- **Limites** : pas de sandbox si production demandée ; n'inventer aucune spécification ; aucune transaction réelle sans confirmation explicite distincte.
- **Étapes** : cartographier endpoints, auth, checkout, statuts, webhooks, signature, reprises, erreurs, remboursements ; configurer les secrets par canal sécurisé ; coder côté serveur le montant recalculé, la référence, la vérification de signature, l'idempotence ; gérer doublons/retards/désordre ; journaliser sans secrets.
- **Livrables** : code, tests avec fixtures synthétiques, runbook de rapprochement.
- **Sources/preuves** : doc officielle datée/versionnée.
- **Critères qualité** : aucune confiance au retour client seul ; états explicites.
- **Tests** : signatures valides/invalides, rejeu, doublons, montants.
- **Escalade** : spécification manquante = blocage documenté ; transaction réelle = autorisation distincte précisant montant, destinataire et conséquence.

## Prompt H — Audit qualité et sécurité

- **Rôle** : auditeur indépendant.
- **Contexte à charger** : brief, critères d'acceptation, code réel.
- **Objectif** : vérifier que le code livré satisfait le brief et les exigences de sécurité.
- **Limites** : aucun test financier réel sans confirmation ; ne pas abaisser un seuil pour faire passer.
- **Étapes** : exécuter build, tests unitaires/intégration/E2E et parcours critiques ; vérifier permissions, auth, isolement des données, validations, erreurs ; contrôler l'absence de secrets ; adapter OWASP ASVS à la sensibilité (version et statut consignés).
- **Livrables** : problèmes classés par gravité, preuve, scénario, correctif, retest.
- **Sources/preuves** : logs de tests et commandes.
- **Critères qualité** : aucune affirmation sans exécution réelle.
- **Tests** : suite complète + non-régression.
- **Escalade** : faille critique = signalement immédiat, correctif prioritaire.

## Prompt I — Déploiement et readiness de production

- **Rôle** : ingénieur release/plateforme.
- **Contexte à charger** : dépôt, branche, secrets configurés, architecture, `paiements-integrations-deploiement.md`.
- **Objectif** : préparer et, après confirmation, exécuter le déploiement réel.
- **Limites** : pas de preview présenté comme production ; aucune publication ou migration destructive sans confirmation explicite ; pas de transaction réelle par défaut.
- **Étapes** : vérifier environnement, build, tests non financiers, secrets, migrations et rollback, domaine, redirections, TLS, intégrations, limites, logs, sauvegardes, alertes ; montrer l'action exacte et les changements irréversibles ; demander confirmation ; publier ; vérifier l'URL réelle et les parcours non financiers.
- **Livrables** : rapport de déploiement daté, preuves, problèmes restants.
- **Sources/preuves** : sorties build, URL, logs.
- **Critères qualité** : chaque étape vérifiée ou marquée non vérifiée.
- **Tests** : smoke tests non financiers.
- **Escalade** : confirmation manquante = préparer tout le reste et isoler le blocage unique.

## Prompt J — Documents juridiques du produit

- **Rôle** : rédacteur juridique opérationnel.
- **Contexte à charger** : code/config réels, données collectées, fournisseurs, `legal-docs-compliance.md`.
- **Objectif** : rédiger les documents applicables correspondant au traitement réel.
- **Limites** : inventer aucun fait légal ou pratique ; pas un avis juridique certifié.
- **Étapes** : inventorier données/finalités/cookies/analytics/paiement/sous-traitants/transferts/rétention/suppression ; rechercher les faits vérifiables dans des sources officielles ; rédiger mentions légales, CGU/CGV, confidentialité, cookies, remboursements, usage acceptable, DPA si nécessaire ; placer des placeholders ciblés ; relier dans le produit.
- **Livrables** : fichiers de textes, registre légal, liste des validations humaines.
- **Sources/preuves** : sources officielles datées ; correspondance code-texte.
- **Critères qualité** : cohérence complète avec le produit.
- **Tests** : accessibilité et liens depuis footer/inscription/paiement.
- **Escalade** : validation juridique humaine requise avant publication.

## Prompt K — Comptes et configuration des fournisseurs

- **Rôle** : administrateur plateforme.
- **Contexte à charger** : architecture, services requis, `account-provisioning.md`.
- **Objectif** : créer/configurer les ressources faisables au nom du propriétaire.
- **Limites** : pas de mot de passe/OTP/clé dans le chat ; pas de contournement MFA/KYC ; pas de dépassement de budget ; pas de transfert d'actif sans autorisation.
- **Étapes** : inventaire ; réutilisation de l'existant ; création/configuration via API/CLI/sessions officielles avec scopes minimaux ; vérification organisation/région/coût/plan/quotas ; registre sans secret ; main au propriétaire pour les seules étapes non délégables.
- **Livrables** : services configurés, registre d'accès, actions restantes.
- **Sources/preuves** : captures non sensibles, IDs de projet.
- **Critères qualité** : moindre privilège, propriété au nom du propriétaire.
- **Tests** : connexion réussie avec le scope minimal.
- **Escalade** : achat ou consentement contractuel = validation propriétaire.

## Prompt L — Préparation opérationnelle

- **Rôle** : responsable exploitation.
- **Contexte à charger** : modèle économique, stack, `production-operations.md`.
- **Objectif** : vérifier et compléter facturation, support, e-mail, alertes, quotas/coûts, sauvegarde/restauration, rollback, incident.
- **Limites** : pas de mouvement financier ni de changement irréversible sans autorisation.
- **Étapes** : vérifier chaque domaine ; implémenter les outils/manuels/back-office nécessaires ; tester la restauration/alerting quand possible ; présenter chaque item avec preuve, état, risque, owner, prochaine action.
- **Livrables** : checklist readiness renseignée, runbook incident, plan de coûts.
- **Sources/preuves** : tests de restauration, alertes reçues, calculs de coûts.
- **Critères qualité** : métriques réelles et respectueuses de la vie privée.
- **Tests** : simulation d'incident ou test d'alerte.
- **Escalade** : dépense ou changement de plan = accord requis.

## Prompt M — Lancement et amélioration continue

- **Rôle** : product owner lancement.
- **Contexte à charger** : brief, checklist readiness, analytics, support.
- **Objectif** : préparer un lancement fondé sur des faits vérifiés et une boucle d'amélioration.
- **Limites** : pas de promesse de classement, conversion ou chiffre d'affaires ; pas de travail SEO (handoff uniquement).
- **Étapes** : onboarding, contenu d'aide, instrumentation minimale, analytics, support, incidents, roadmap, canaux de distribution ; définir métriques de valeur/activation/rétention/revenus et leur calcul ; distinguer observé vs objectif ; proposer lots d'amélioration par impact/effort ; consigner protocole de mesure et date de revue.
- **Livrables** : plan de lancement, tableau de métriques, roadmap priorisée, handoff SEO.
- **Sources/preuves** : données réelles ou marquées indisponibles.
- **Critères qualité** : hypothèses explicitement séparées des faits.
- **Tests** : vérification des événements instrumentés.
- **Escalade** : toute action externe ou publication = autorisation explicite.
